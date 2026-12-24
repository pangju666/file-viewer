import { flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterAll, describe, expect, it } from "vitest";
import { NImagePreview } from "naive-ui";
// 预热 viewerjs：组件内 onMounted 动态 import 命中缓存后即可注册实例
import "viewerjs";
import "viewerjs/dist/viewer.css";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import { imageFixtures, type ImageFixture } from "../../fixtures/image.ts";
import {
  findByTag,
  mountBrowser,
  probeImageSupport,
  waitFor,
} from "../mount.ts";

// 1x1 内联 PNG，避免用例依赖远程图片；浏览器只校验地址落位与渲染分支，不要求真实解码成功
const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

// 全景样本：与 fixtures / 单测一致的官方演示全景图；容器挂载不依赖全景图解码完成
const SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg";

describe("ImageViewer（浏览器挂载）", () => {
  it("在真实浏览器 DOM 中渲染图片并把地址落到 img 元素", async () => {
    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: { url: PNG_DATA_URL, title: "示例图片" } },
    });

    // 首条用例冷启动：`onMounted` 内串行动态加载全景与 viewerjs 模块，
    // 模块 resolve 前模板三分支均不渲染，需放宽轮询超时等待模块就绪
    await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy(), {
      timeout: 6000,
    });

    const img = findByTag(wrapper, "img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(PNG_DATA_URL);
  });

  it("sphere=false 时按普通图片渲染到 img，不出现全景容器", async () => {
    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: { url: PNG_DATA_URL, sphere: false } },
    });

    await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy(), {
      timeout: 6000,
    });
    expect(wrapper.element.querySelector(".pangju-wh-100")).toBeNull();
  });

  it("关闭 enableSphere 时按普通图片渲染到 img", async () => {
    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: { url: PNG_DATA_URL }, enableSphere: false },
    });

    await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy(), {
      timeout: 6000,
    });
    expect(wrapper.element.querySelector(".pangju-wh-100")).toBeNull();
  });

  it("空地址不写入 source，并发出 empty-source", async () => {
    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: "   " },
    });

    await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy());

    const img = findByTag(wrapper, "img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBeNull();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("真实样本加载成功后图片自然解码完成，不抛出错误", async () => {
    const sample = imageFixtures[0].source as string;

    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: { url: sample, title: "示例图片" } },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy());
    const img = findByTag(wrapper, "img") as HTMLImageElement;

    await waitFor(
      () => expect(img.complete && img.naturalWidth > 0).toBe(true),
      { timeout: 6000 },
    );
    expect(wrapper.emitted("error")?.length ?? 0).toBe(0);
  });

  it("图片地址加载失败时向外抛出 undefined 错误负载", async () => {
    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: "https://example.invalid/missing.png" },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy());
    await waitFor(
      () => expect((wrapper.emitted("error")?.length ?? 0) > 0).toBe(true),
      { timeout: 6000 },
    );

    const payload = wrapper.emitted("error")?.[0]?.[0];
    expect(payload).toBeUndefined();
  });

  it("切换图片地址后更新 img 的 src", async () => {
    const first = imageFixtures[0].source as string;
    const second = imageFixtures[1].source as string;

    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: first },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy());
    expect(findByTag(wrapper, "img")!.getAttribute("src")).toBe(first);

    await wrapper.setProps({ source: second });
    await flushPromises();
    await nextTick();

    expect(findByTag(wrapper, "img")!.getAttribute("src")).toBe(second);
  });

  it("切换到空地址时销毁旧查看器并抛出空地址错误", async () => {
    const sample = imageFixtures[0].source as string;

    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: sample },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy());
    expect(findByTag(wrapper, "img")!.getAttribute("src")).toBe(sample);

    await wrapper.setProps({ source: "" });
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
    // 空地址不应再保留旧样本地址；`src` 属性被移除后 `getAttribute` 返回 `null`
    expect(findByTag(wrapper, "img")!.getAttribute("src")).toBeNull();
  });

  it("卸载时销毁查看器并清理图片节点", async () => {
    const sample = imageFixtures[0].source as string;

    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: sample },
      attachTo: document.body,
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy());

    wrapper.unmount();
    await flushPromises();
    await nextTick();

    // 卸载后文档内不应残留图片 / viewerjs 预览节点
    expect(document.body.querySelector("img")).toBeNull();
    expect(document.body.querySelector(".viewer-container")).toBeNull();
  });

  describe("全景图（@photo-sphere-viewer）", () => {
    it("sphere 标志启用时渲染全景容器，不渲染普通图片或兜底预览", async () => {
      const wrapper = await mountBrowser(ImageViewer, {
        props: { source: { url: SPHERE_URL, sphere: true, title: "全景封面" } },
      });
      await flushPromises();

      // 全景模块加载成功后渲染查看器容器；无头环境不强断言 WebGL 场景与 ready 事件
      await waitFor(
        () => expect(wrapper.find(".pangju-wh-100").exists()).toBe(true),
        { timeout: 6000 },
      );

      // 全景分支不应出现 viewerjs 隐藏 img 与 naive-ui 兜底预览；
      // 第三方全景库内部自带的 loader 图片（.psv-loader-image）不在此列
      expect(
        wrapper.element.querySelector('img[style*="display: none"]'),
      ).toBeNull();
      expect(wrapper.findComponent(NImagePreview).exists()).toBe(false);
    });
  });

  // 支持矩阵：真实加载本地样本，探测当前浏览器对各图片格式的原生解码能力。
  // 每条用例先校验组件渲染与地址落位，再用裸 `<img>` 独立探测原生能力，
  // 探测结果汇总到 `supportReport`，用例结束后通过 console.log 逐行打印支持矩阵。
  describe("真实样本：浏览器原生支持性探测", () => {
    const supportReport: Array<Record<string, unknown>> = [];

    it.each(imageFixtures)(
      "$originalName：渲染查看器并探测原生支持性",
      async ({
        source,
        mimeType,
        name,
        originalName,
        expectedSupport,
        sphere,
      }: ImageFixture) => {
        const wrapper = await mountBrowser(ImageViewer, {
          props: {
            source: {
              url: source as string,
              title: name,
              ...(sphere ? { sphere: true as const } : {}),
            },
          },
        });
        await flushPromises();

        // 全景样本走 @photo-sphere-viewer 容器分支，不参与普通图片解码探测
        if (sphere) {
          await waitFor(
            () => expect(wrapper.find(".pangju-wh-100").exists()).toBe(true),
            { timeout: 6000 },
          );
          expect(
            wrapper.element.querySelector('img[style*="display: none"]'),
          ).toBeNull();

          supportReport.push({
            originalName,
            mimeType,
            expectedSupport: expectedSupport ?? "-",
            state: "sphere",
            naturalWidth: "-",
            naturalHeight: "-",
            complete: "-",
          });
          return;
        }

        await waitFor(() => expect(findByTag(wrapper, "img")).toBeTruthy(), {
          timeout: 3000,
        });

        const img = findByTag(wrapper, "img") as HTMLImageElement;
        expect(img.getAttribute("src")).toBe(source);

        // 裸 `<img>` 独立探测浏览器原生解码能力
        const probe = await probeImageSupport(source as string);

        const report = {
          originalName,
          mimeType,
          expectedSupport: expectedSupport ?? "-",
          state: probe.state,
          naturalWidth: probe.naturalWidth,
          naturalHeight: probe.naturalHeight,
          complete: probe.complete,
        };

        // 探测超时未得出结论：样本挂起，不阻塞组件断言，仅记录，避免长等待撞测试超时
        if (probe.state === "timeout") {
          supportReport.push(report);
          return;
        }

        const errorEvents = () => wrapper.emitted("error");

        if (probe.state === "playable") {
          // 先等组件内图片自身解码完成，再确认未进入错误态
          await waitFor(
            () => expect(img.complete && img.naturalWidth > 0).toBe(true),
            { timeout: 6000 },
          );
          expect(errorEvents()?.length ?? 0).toBe(0);
        } else {
          // 解码失败：等组件内图片自身进入错误态（complete 或对外 error 派发）
          await waitFor(
            () =>
              expect(img.complete || (errorEvents()?.length ?? 0) > 0).toBe(
                true,
              ),
            { timeout: 6000 },
          );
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
      // console.table 在 Browser Mode 下不会转发到终端，这里用 console.log 逐行打印

      console.log("[image-support] 图片格式支持矩阵：");
      supportReport.forEach((row) => {
        console.log(
          `[image-support] ${String(row.mimeType).padEnd(20)} state=${String(row.state).padEnd(12)} naturalWidth=${String(row.naturalWidth).padEnd(6)} complete=${String(row.complete)}`,
        );
      });
    });
  });
});
