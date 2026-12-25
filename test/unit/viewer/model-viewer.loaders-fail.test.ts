import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// full 引擎；core 可用、loaders 模块加载失败仅软降级（除 .babylon 外类型无法渲染），
// 不阻断 viewer 初始化，也不上报 module-load-failed。
vi.mock("@babylonjs/core", () => ({}));
vi.mock("@babylonjs/loaders", () =>
  Promise.reject(new Error("mock loaders fail")),
);
vi.mock("@babylonjs/viewer", () => ({}));

import ModelViewer from "@/components/viewer/ModelViewer.vue";

const GLB = "https://example.com/a.glb";

const mountModel = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ModelViewer, { props: { source: GLB, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("ModelViewer 兜底分支（loaders 模块加载失败）", () => {
  it("loaders 模块失败时软降级，不阻断查看器渲染且不上报模块失败", async () => {
    const wrapper = await mountModel();

    expect(wrapper.emitted("module-load-failed")).toBeUndefined();
    expect(wrapper.emitted("error")).toBeUndefined();
    expect(wrapper.find("babylon-viewer").exists()).toBe(true);
  });
});
