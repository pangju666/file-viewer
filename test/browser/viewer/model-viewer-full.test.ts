import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { modelFixtures } from "../../fixtures/model.ts";
import { waitFor } from "../mount.ts";

/*
 * @babylonjs/lite 走 WebGPU 后端，无头浏览器通常拿不到 GPU adapter，
 * 设备创建会失败；这里让 lite 模块直接 reject，强制组件回退到
 * @babylonjs/core + @babylonjs/loaders + @babylonjs/viewer 的 full 分支
 * （WebGL2 后端），验证 full 链路真实加载样本后抛出 ready。
 */
vi.mock("@babylonjs/lite", () => {
  throw new Error("lite disabled in full-branch probe");
});

import ModelViewer from "@/components/viewer/ModelViewer.vue";

describe("ModelViewer full 分支（浏览器挂载）", () => {
  it("core/WebGL2 加载 glb 样本后抛出 ready", async () => {
    // 选用体积较小的 glb 样本，降低无头浏览器解析成本
    const sample = modelFixtures.find((item) =>
      String(item.originalName).endsWith(".glb"),
    )!;

    const wrapper = mount(ModelViewer, {
      attachTo: document.body,
      props: {
        source: { url: sample.source as string, mimeType: sample.mimeType },
      },
    });
    // full 引擎需要非零尺寸画布；测试桩默认脱离文档、容器尺寸为 0，这里给定固定视口
    wrapper.element.style.cssText = "display:block;width:800px;height:600px;";
    await flushPromises();
    await nextTick();

    await waitFor(
      () => expect(wrapper.find("babylon-viewer").exists()).toBeTruthy(),
      { timeout: 8000 },
    );

    // 模型经 core/WebGL2 加载完成后抛出 ready，且期间不出现错误
    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.emitted("error")).toBeUndefined();

    wrapper.unmount();
  });
});
