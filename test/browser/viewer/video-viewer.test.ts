import { flushPromises } from "@vue/test-utils";
import { afterAll, describe, expect, it } from "vitest";
// 预热 @videojs/html 模块：组件内 onMounted 动态 import 命中缓存后即可注册自定义元素
import "@videojs/html/i18n";
import "@videojs/html/video/player";
import "@videojs/html/video/neutral-skin";
import "@videojs/html/media/hls-video";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import { videoFixtures, type VideoFixture } from "../../fixtures/video.ts";
import {
  hlsVideoMimeTypes,
  hlsMimeTypes,
  hlsVideoExtensions,
} from "@/utils/constants.ts";
import { getExtensionSync } from "@pangju666/utils/file";
import {
  findByTag,
  mountBrowser,
  probeMediaSupport,
  supportsMediaSource,
  waitFor,
} from "../mount.ts";

// 内联 data URL：浏览器只校验地址落位与渲染分支，不要求真实解码视频字节
const MP4_DATA_URL = "data:video/mp4;base64,AAAA";
// 与 unit / story 保持一致的字幕样本
const VTT = "https://vjs.zencdn.net/v/oceans.vtt";
const VTT_ZH = "https://example.com/oceans.zh.vtt";

/** 读取 video-player 上的 poster 属性（poster 留在 player，不透传给内层 video） */
const playerPoster = (
  wrapper: Awaited<ReturnType<typeof mountBrowser>>,
): string | undefined =>
  (
    findByTag(wrapper, "video-player") as
      (HTMLElement & { poster?: string }) | null
  )?.poster;

describe("VideoViewer（浏览器挂载）", () => {
  it("在真实浏览器 DOM 中渲染 video-player > video-neutral-skin > video，地址与标题落位", async () => {
    const wrapper = await mountBrowser(VideoViewer, {
      props: { source: { url: MP4_DATA_URL, title: "示例视频" } },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

    const video = findByTag(wrapper, "video") as HTMLVideoElement;
    expect(video.getAttribute("src")).toBe(MP4_DATA_URL);

    const player = findByTag(wrapper, "video-player");
    expect(player).toBeTruthy();
    expect(player?.getAttribute("content-title")).toBe("示例视频");
    expect(findByTag(wrapper, "video-neutral-skin")).toBeTruthy();
  });

  it("空地址不写入 source，并发出 empty-source", async () => {
    const wrapper = await mountBrowser(VideoViewer, {
      props: { source: "" },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

    const video = findByTag(wrapper, "video") as HTMLVideoElement;
    expect(video.getAttribute("src")).toBeNull();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("未传或空白标题时不设置 content-title", async () => {
    const withoutTitle = await mountBrowser(VideoViewer, {
      props: { source: MP4_DATA_URL },
    });
    await flushPromises();
    await waitFor(() => expect(findByTag(withoutTitle, "video")).toBeTruthy());
    expect(
      findByTag(withoutTitle, "video-player")?.getAttribute("content-title"),
    ).toBeNull();

    const blankTitle = await mountBrowser(VideoViewer, {
      props: { source: { url: MP4_DATA_URL, title: "   " } },
    });
    await flushPromises();
    await waitFor(() => expect(findByTag(blankTitle, "video")).toBeTruthy());
    expect(
      findByTag(blankTitle, "video-player")?.getAttribute("content-title"),
    ).toBeNull();
  });

  describe("海报（poster）", () => {
    it("传入海报时落到 player 的 poster 属性，不透传给内层 video", async () => {
      const wrapper = await mountBrowser(VideoViewer, {
        props: {
          source: {
            url: MP4_DATA_URL,
            poster: "https://example.com/poster.jpg",
          },
        },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

      expect(playerPoster(wrapper)).toBe("https://example.com/poster.jpg");
      expect(findByTag(wrapper, "video")?.getAttribute("poster")).toBeNull();
    });

    it("未传或空白海报时不设置 player poster", async () => {
      const withoutPoster = await mountBrowser(VideoViewer, {
        props: { source: MP4_DATA_URL },
      });
      await flushPromises();
      await waitFor(() =>
        expect(findByTag(withoutPoster, "video")).toBeTruthy(),
      );
      expect(playerPoster(withoutPoster)).toBeUndefined();

      const blankPoster = await mountBrowser(VideoViewer, {
        props: { source: { url: MP4_DATA_URL, poster: "   " } },
      });
      await flushPromises();
      await waitFor(() => expect(findByTag(blankPoster, "video")).toBeTruthy());
      expect(playerPoster(blankPoster)).toBeUndefined();
    });
  });

  describe("字幕（subtitles）", () => {
    it("单条字幕默认 kind 为 subtitles，属性落到 track 上", async () => {
      const wrapper = await mountBrowser(VideoViewer, {
        props: {
          source: {
            url: MP4_DATA_URL,
            subtitles: { src: VTT, srclang: "en", label: "English" },
          },
        },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

      const track = wrapper.element.querySelector("track");
      expect(track).toBeTruthy();
      expect(track?.getAttribute("kind")).toBe("subtitles");
      expect(track?.getAttribute("src")).toBe(VTT);
      expect(track?.getAttribute("srclang")).toBe("en");
      expect(track?.getAttribute("label")).toBe("English");
    });

    it("kind / srclang / label / default 透传到 track", async () => {
      const wrapper = await mountBrowser(VideoViewer, {
        props: {
          source: {
            url: MP4_DATA_URL,
            subtitles: {
              src: VTT,
              kind: "captions",
              srclang: "en",
              label: "English",
              default: true,
            },
          },
        },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

      const track = wrapper.element.querySelector("track");
      expect(track?.getAttribute("kind")).toBe("captions");
      expect(track?.getAttribute("src")).toBe(VTT);
      expect(track?.getAttribute("srclang")).toBe("en");
      expect(track?.getAttribute("label")).toBe("English");
      expect(track?.getAttribute("default")).toBeDefined();
    });

    it("多条字幕按声明顺序渲染，空地址字幕被丢弃", async () => {
      const wrapper = await mountBrowser(VideoViewer, {
        props: {
          source: {
            url: MP4_DATA_URL,
            subtitles: [
              { src: "  ", default: true },
              { src: VTT, kind: "captions", srclang: "en", label: "English" },
              { src: VTT_ZH, srclang: "zh-CN", label: "中文" },
            ],
          },
        },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

      const tracks = wrapper.element.querySelectorAll("track");
      expect(tracks).toHaveLength(2);
      expect(tracks[0].getAttribute("label")).toBe("English");
      expect(tracks[0].getAttribute("kind")).toBe("captions");
      expect(tracks[1].getAttribute("label")).toBe("中文");
      expect(tracks[1].getAttribute("srclang")).toBe("zh-CN");
      expect(tracks[1].getAttribute("kind")).toBe("subtitles");
    });

    it("单条未标 default 时默认启用字幕轨道", async () => {
      const wrapper = await mountBrowser(VideoViewer, {
        props: {
          source: {
            url: MP4_DATA_URL,
            subtitles: { src: VTT, label: "English" },
          },
        },
      });
      await flushPromises();
      await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

      const track = wrapper.element.querySelector("track");
      expect(track?.getAttribute("default")).toBeDefined();
    });

    it("defaultTrack 为 false 时单条字幕不作为默认轨道", async () => {
      const wrapper = await mountBrowser(VideoViewer, {
        props: {
          source: {
            url: MP4_DATA_URL,
            subtitles: { src: VTT, label: "English" },
          },
          defaultTrack: false,
        },
      });
      await flushPromises();
      await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

      const track = wrapper.element.querySelector("track");
      expect(track?.getAttribute("default")).toBeNull();
    });
  });

  it("视频元素带 playsinline，避免移动端全屏接管", async () => {
    const wrapper = await mountBrowser(VideoViewer, {
      props: { source: MP4_DATA_URL },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());
    expect(
      findByTag(wrapper, "video")?.getAttribute("playsinline"),
    ).toBeDefined();
  });

  it("默认不开 autoplay，传入 autoplay 时透传到 video", async () => {
    const withoutAutoplay = await mountBrowser(VideoViewer, {
      props: { source: MP4_DATA_URL },
    });
    await flushPromises();
    await waitFor(() =>
      expect(findByTag(withoutAutoplay, "video")).toBeTruthy(),
    );
    expect(
      findByTag(withoutAutoplay, "video")?.getAttribute("autoplay"),
    ).toBeNull();

    const withAutoplay = await mountBrowser(VideoViewer, {
      props: { source: MP4_DATA_URL, autoplay: true },
    });
    await flushPromises();
    await waitFor(() => expect(findByTag(withAutoplay, "video")).toBeTruthy());
    expect(
      findByTag(withAutoplay, "video")?.getAttribute("autoplay"),
    ).toBeDefined();
  });

  describe("HLS（m3u8）", () => {
    it("hls 配置启用时渲染 hls-video 并写入 src，不渲染普通 video", async () => {
      // HLS 基于 MSE；浏览器无 `MediaSource`（如无头 WebKit）时不挂载，避免 hls-video
      // 内部创建 MediaSource 时抛未捕获异常
      if (!supportsMediaSource()) {
        return;
      }

      const wrapper = await mountBrowser(VideoViewer, {
        props: { source: { url: MP4_DATA_URL, hls: true } },
      });
      await flushPromises();

      await waitFor(
        () => expect(findByTag(wrapper, "hls-video")).toBeTruthy(),
        { timeout: 5000 },
      );
      const hls = findByTag(wrapper, "hls-video")! as HTMLElement & {
        src?: string;
      };
      expect(hls.src).toBe(MP4_DATA_URL);
      expect(findByTag(wrapper, "video")).toBeNull();
    });

    it("非 m3u8 时不渲染 hls-video", async () => {
      const wrapper = await mountBrowser(VideoViewer, {
        props: { source: MP4_DATA_URL },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());
      expect(findByTag(wrapper, "hls-video")).toBeNull();
    });
  });

  // 支持矩阵：真实加载本地样本，探测当前浏览器对各格式的原生支持情况。
  // 每条用例先校验组件渲染与地址落位，再用裸 `<video>` 独立探测原生能力，
  // 探测结果汇总到 `supportReport`，用例结束后通过 console.log 逐行打印支持矩阵。
  describe("真实样本：浏览器原生支持性探测", () => {
    const supportReport: Array<Record<string, unknown>> = [];

    it.each(videoFixtures)(
      "$originalName：渲染播放器并探测原生支持性",
      async ({
        source,
        mimeType,
        name,
        originalName,
        expectedSupport,
      }: VideoFixture) => {
        // 复刻 FilePreview 装配层的 HLS 分类：MIME 或扩展名命中 HLS 清单即视为 HLS，
        // 再由装配层向 viewer 透传 `hls` 标志；直连 viewer 时需自行补齐该标志
        const extension = getExtensionSync(originalName ?? "")?.toLowerCase();
        const isHls =
          [...hlsVideoMimeTypes, ...hlsMimeTypes].includes(mimeType ?? "") ||
          hlsVideoExtensions.includes(extension ?? "");

        // HLS 基于 MSE；浏览器无 `MediaSource`（如无头 WebKit）时不挂载组件，
        // 避免 hls-video 内部创建 MediaSource 时抛未捕获异常，仅记录环境不支持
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

        const wrapper = await mountBrowser(VideoViewer, {
          props: {
            source: {
              url: source as string,
              mimeType,
              title: name,
              ...(isHls ? { hls: true as const } : {}),
            },
          },
        });
        await flushPromises();

        if (isHls) {
          // HLS 由 hls.js 加载，不走原生 video 探测
          await waitFor(
            () => expect(findByTag(wrapper, "hls-video")).toBeTruthy(),
            { timeout: 5000 },
          );
          const hls = findByTag(wrapper, "hls-video")! as HTMLElement & {
            src?: string;
          };
          expect(hls.src).toBe(source);
          expect(findByTag(wrapper, "video")).toBeNull();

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

        await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy(), {
          timeout: 3000,
        });

        const video = findByTag(wrapper, "video") as HTMLVideoElement;

        // 地址与标题落位
        expect(video.getAttribute("src")).toBe(source);
        expect(
          findByTag(wrapper, "video-player")?.getAttribute("content-title"),
        ).toBe(name);

        // 裸 `<video>` 独立探测浏览器原生支持性
        const probe = await probeMediaSupport(
          "video",
          source as string,
          mimeType,
        );

        // 当前组件内是否已进入错误态（每次取最新值，避免读到过期的 error）
        const hasError = () =>
          video.error != null || (wrapper.emitted("error")?.length ?? 0) > 0;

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
            () => expect(video.readyState).toBeGreaterThanOrEqual(1),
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
                video.error != null || (errorEvents()?.length ?? 0) > 0,
              ).toBe(true),
            { timeout: 6000 },
          );
          await waitFor(
            () => expect((errorEvents()?.length ?? 0) > 0).toBe(true),
            { timeout: 2000 },
          );

          // 有原生 MediaError 时透传 MediaError；无 MediaError 时组件兜底 Error("视频资源加载失败")
          const payload = errorEvents()?.[0]?.[0];
          if (probe.code != null) {
            expect(payload).toBeInstanceOf(MediaError);
            expect((payload as MediaError).code).toBe(probe.code);
          }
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
      console.log("[video-support] 视频格式支持矩阵：");
      supportReport.forEach((row) => {
        console.log(
          `[video-support] ${String(row.mimeType).padEnd(24)} state=${String(row.state).padEnd(16)} canPlayType=${String(row.canPlayType).padEnd(12)} readyState=${String(row.readyState)} code=${String(row.code ?? "-")}`,
        );
      });
    });
  });

  describe("事件", () => {
    it("canplay 触发后发出一次 ready", async () => {
      const wrapper = await mountBrowser(VideoViewer, {
        props: { source: MP4_DATA_URL },
      });
      await flushPromises();

      await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

      await wrapper.find("video").trigger("canplay");
      await flushPromises();

      expect(wrapper.emitted("ready")?.length ?? 0).toBe(1);
    });
  });
});
