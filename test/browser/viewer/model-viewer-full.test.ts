import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it } from "vitest";
import { modelFixtures } from "../../fixtures/model.ts";
import { findByTag, waitFor } from "../mount.ts";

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
        babylonjsEngine: "full",
        source: { url: sample.source as string, mimeType: sample.mimeType },
      },
    });
    // full 引擎需要非零尺寸画布；测试桩默认脱离文档、容器尺寸为 0，这里给定固定视口
    wrapper.element.style.cssText = "display:block;width:800px;height:600px;";
    await flushPromises();
    await nextTick();

    await waitFor(
      () => expect(findByTag(wrapper, "babylon-viewer")).toBeTruthy(),
      { timeout: 15000 },
    );

    // 模型经 core/WebGL2 加载完成后抛出 ready，且期间不出现错误
    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 15000 },
    );
    expect(wrapper.emitted("error")).toBeUndefined();

    wrapper.unmount();
  });
});
