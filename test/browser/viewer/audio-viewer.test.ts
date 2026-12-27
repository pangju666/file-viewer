import { flushPromises } from "@vue/test-utils";
import { afterAll, describe, expect, it } from "vitest";
// 预热 @videojs/html 模块：组件内 onMounted 动态 import 命中缓存后即可注册自定义元素
import "@videojs/html/i18n";
import "@videojs/html/audio/player";
import "@videojs/html/audio/skin";
import "@videojs/html/media/hls-audio";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import { audioFixtures, type AudioFixture } from "../../fixtures/audio.ts";
import { isPlainObject } from "es-toolkit/predicate";
import {
  findByTag,
  mountBrowser,
  probeMediaSupport,
  supportsMediaSource,
  waitFor,
} from "../mount.ts";

// 内联 data URL，浏览器只校验地址落位与渲染分支，不要求真实解码音频字节
const MP3_DATA_URL = "data:audio/mpeg;base64,SUQzBAAAAA";

describe("AudioViewer（浏览器挂载）", () => {
  it("在真实浏览器 DOM 中渲染音频元素并把地址落位", async () => {
    const wrapper = await mountBrowser(AudioViewer, {
      props: { source: { url: MP3_DATA_URL, title: "示例音频" } },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "audio")).toBeTruthy());

    const audio = findByTag(wrapper, "audio") as HTMLAudioElement;
    expect(audio.getAttribute("src")).toBe(MP3_DATA_URL);
    expect(wrapper.find(".title").text()).toBe("示例音频");
  });

  it("hls 配置启用时渲染 hls-audio 并写入 src，不渲染普通 audio", async () => {
    // HLS 基于 MSE；浏览器无 `MediaSource`（如无头 WebKit）时不挂载，避免内部创建 MediaSource 抛异常
    if (!supportsMediaSource()) {
      return;
    }

    const wrapper = await mountBrowser(AudioViewer, {
      props: { source: { url: MP3_DATA_URL, hls: true } },
    });
    await flushPromises();

    await waitFor(
      () => expect(findByTag(wrapper, "hls-audio")).toBeTruthy(),
      { timeout: 5000 },
    );
    const hls = findByTag(wrapper, "hls-audio")! as HTMLElement & {
      src?: string;
    };
    expect(hls.src).toBe(MP3_DATA_URL);
    expect(findByTag(wrapper, "audio")).toBeNull();
  });

  it("空地址不写入 source，并发出 empty-source", async () => {
    const wrapper = await mountBrowser(AudioViewer, {
      props: { source: "" },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "audio")).toBeTruthy());

    const audio = findByTag(wrapper, "audio") as HTMLAudioElement;
    expect(audio.getAttribute("src")).toBeNull();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  describe("封面占位与兜底", () => {
    const COVER_INVALID = "https://example.invalid/cover.png";
    const FALLBACK_SRC = "https://example.com/fallback.png";

    it("未传 cover 时渲染占位图标，不挂有效封面地址", async () => {
      const wrapper = await mountBrowser(AudioViewer, {
        props: { source: { url: MP3_DATA_URL, title: "示例音频" } },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "audio")).toBeTruthy());

      const cover = wrapper.element.querySelector(".n-image");
      expect(cover).toBeTruthy();
      expect(cover?.querySelector(".n-icon")).toBeTruthy();
      expect(cover?.querySelector("img")?.getAttribute("src") ?? "").toBe("");
    });

    it("cover 为空白字符串时同样走占位图标", async () => {
      const wrapper = await mountBrowser(AudioViewer, {
        props: { source: { url: MP3_DATA_URL, cover: "   " } },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "audio")).toBeTruthy());

      const cover = wrapper.element.querySelector(".n-image");
      expect(cover?.querySelector(".n-icon")).toBeTruthy();
      expect(cover?.querySelector("img")?.getAttribute("src") ?? "").toBe("");
    });

    it("封面加载失败且未配置兜底图时显示兜底图标", async () => {
      const wrapper = await mountBrowser(AudioViewer, {
        props: { source: { url: MP3_DATA_URL, cover: COVER_INVALID } },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "audio")).toBeTruthy());

      const cover = wrapper.element.querySelector(".n-image");
      const img = cover?.querySelector("img") as HTMLImageElement | null;
      // 触发图片加载失败，让 NImage 切换到 #error 插槽
      img?.dispatchEvent(new Event("error"));
      await flushPromises();

      // 无兜底图时 error 插槽渲染默认兜底图标
      expect(cover?.querySelector(".n-icon")).toBeTruthy();
    });

    it("封面加载失败时优先使用 coverFallbackSrc", async () => {
      const wrapper = await mountBrowser(AudioViewer, {
        props: {
          source: { url: MP3_DATA_URL, cover: COVER_INVALID },
          coverFallbackSrc: FALLBACK_SRC,
        },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "audio")).toBeTruthy());

      const cover = wrapper.element.querySelector(".n-image");
      const img = cover?.querySelector("img") as HTMLImageElement | null;
      img?.dispatchEvent(new Event("error"));
      await flushPromises();

      const fallback = cover?.querySelector(`img[src="${FALLBACK_SRC}"]`);
      expect(fallback).toBeTruthy();
    });
  });

  // 支持矩阵：真实加载本地样本，探测当前浏览器对各格式的原生支持情况。
  // 每条用例先校验组件渲染与地址落位，再用裸 `<audio>` 独立探测原生能力，
  // 探测结果汇总到 `supportReport`，用例结束后通过 console.log 逐行输出支持矩阵。
  describe("真实样本：浏览器原生支持性探测", () => {
    const supportReport: Array<Record<string, unknown>> = [];

    it.each(audioFixtures)(
      "$originalName：渲染播放器并探测原生支持性",
      async ({
        name,
        source,
        cover,
        mimeType,
        expectedSupport,
        originalName,
        media,
      }: AudioFixture) => {
        // HLS 仅由来源上的 `hls` 字段显式声明，组件不按 MIME 类型或扩展名自动推断
        const hls = media?.hls;
        const isHls = hls === true || isPlainObject(hls);

        // HLS 基于 MSE；浏览器无 `MediaSource`（如无头 WebKit）时不挂载组件，
        // 避免 hls-audio 内部创建 MediaSource 时抛未捕获异常，仅记录环境不支持
        if (isHls && !supportsMediaSource()) {
          supportReport.push({
            originalName,
            mimeType,
            expectedSupport: expectedSupport ?? "-",
            canPlayType: "-",
            state: "mse-unsupported",
            readyState: "-",
          });
          return;
        }

        const wrapper = await mountBrowser(AudioViewer, {
          props: {
            source: {
              url: source,
              mimeType,
              title: name,
              cover,
              ...(hls == null ? {} : { hls }),
            },
          },
        });
        await flushPromises();

        if (isHls) {
          // HLS 由 hls.js 加载，不走原生 audio 探测
          await waitFor(
            () => expect(findByTag(wrapper, "hls-audio")).toBeTruthy(),
            { timeout: 5000 },
          );
          const hlsElement = findByTag(wrapper, "hls-audio")! as HTMLElement & {
            src?: string;
          };
          expect(hlsElement.src).toBe(source);
          expect(findByTag(wrapper, "audio")).toBeNull();

          supportReport.push({
            originalName,
            mimeType,
            expectedSupport: expectedSupport ?? "-",
            canPlayType: "-",
            state: "hls",
            readyState: "-",
          });
          return;
        }

        await waitFor(() => expect(findByTag(wrapper, "audio")).toBeTruthy(), {
          timeout: 3000,
        });

        const audio = findByTag(wrapper, "audio") as HTMLAudioElement;

        // 地址、标题与封面落位
        expect(audio.getAttribute("src")).toBe(source);
        expect(wrapper.find(".title").text()).toBe(name);
        if (cover) {
          const coverImg = wrapper.element.querySelector(".n-image img");
          expect(coverImg?.getAttribute("src")).toBe(cover);
        }

        // 裸 `<audio>` 独立探测浏览器原生支持性
        const probe = await probeMediaSupport(
          "audio",
          source as string,
          mimeType,
        );

        // 当前组件内是否已进入错误态（每次取最新值，避免读到过期的 error）
        const hasError = () =>
          audio.error != null || (wrapper.emitted("error")?.length ?? 0) > 0;

        const report = {
          originalName,
          mimeType,
          expectedSupport: expectedSupport ?? "-",
          canPlayType: probe.canPlayType,
          state: probe.state,
          code: probe.code ?? "-",
          readyState: probe.readyState,
        };

        // 探测超时未得出结论：样本挂起，不阻塞组件断言，仅记录，避免长等待撞测试超时
        if (probe.state === "timeout") {
          supportReport.push(report);
          return;
        }

        const errorEvents = () => wrapper.emitted("error");
        const readyEvents = () => wrapper.emitted("ready");

        if (probe.state === "playable") {
          // 先等组件内元素自身取到可播放数据，再轮询等 canplay 派发并发出 ready
          await waitFor(
            () => expect(audio.readyState).toBeGreaterThanOrEqual(1),
            { timeout: 6000 },
          );
          await waitFor(
            () => expect((readyEvents()?.length ?? 0) > 0).toBe(true),
            { timeout: 2000 },
          );
          expect(hasError()).toBe(false);
          expect(readyEvents()?.length ?? 0).toBeGreaterThan(0);
        } else {
          // 先等组件内元素自身进入错误态，再轮询等对外 error 事件派发，
          // 避免内部 error 属性先就绪、事件晚一拍导致读到空负载
          await waitFor(
            () =>
              expect(
                audio.error != null || (errorEvents()?.length ?? 0) > 0,
              ).toBe(true),
            { timeout: 6000 },
          );
          await waitFor(
            () => expect((errorEvents()?.length ?? 0) > 0).toBe(true),
            { timeout: 2000 },
          );

          // 错误态应透传原生 MediaError，且错误码与裸探测一致
          const payload = errorEvents()?.[0]?.[0];
          expect(payload).toBeInstanceOf(MediaError);
          expect((payload as MediaError).code).toBe(probe.code);
        }

        // 按预期基线断言；缺省（跨浏览器不确定）只记录实测结果
        if (expectedSupport === "playable") {
          expect(probe.state).toBe("playable");
        } else if (expectedSupport === "unsupported") {
          expect(["unsupported", "error"]).toContain(probe.state);
        }

        supportReport.push(report);
      },
      20000,
    );

    afterAll(() => {
      console.log("[audio-support] 音频格式支持矩阵：");
      supportReport.forEach((row) => {
        console.log(
          `[audio-support] ${String(row.mimeType).padEnd(24)} state=${String(row.state).padEnd(16)} canPlayType=${String(row.canPlayType).padEnd(12)} readyState=${String(row.readyState)} code=${String(row.code ?? "-")}`,
        );
      });
    });
  });
});
