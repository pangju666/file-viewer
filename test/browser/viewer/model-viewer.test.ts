import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ModelViewer from "@/components/viewer/ModelViewer.vue";
import { modelFixtures } from "../../fixtures/model.ts";
import { findByTag, mountBrowser, waitFor } from "../mount.ts";

describe("ModelViewer（浏览器挂载）", () => {
  it("本地模型样本加载后挂载 babylon-viewer 元素", async () => {
    // 选用体积较小的 glb 样本
    const sample = modelFixtures.find((item) =>
      String(item.originalName).endsWith(".glb"),
    )!;

    const wrapper = await mountBrowser(ModelViewer, {
      props: {
        source: {
          url: sample.source as string,
          mimeType: sample.mimeType,
        },
      },
    });
    await flushPromises();

    // 模块加载成功后自定义元素挂载；source/extension 的真实模型加载落位由单测覆盖
    await waitFor(
      () => expect(findByTag(wrapper, "babylon-viewer")).toBeTruthy(),
      { timeout: 8000 },
    );
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(ModelViewer, {
      props: { source: { url: "" } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
