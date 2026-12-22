import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// 组件内 onMounted 会依次尝试 lite 包与 core 链；这里让 lite 不可用、core/loaders 可用、
// 最终 viewer 模块加载失败，进入 hasBabylonJs === false 的兜底分支（不渲染 babylon-viewer）
vi.mock("@babylonjs/lite", () => Promise.reject(new Error("lite unavailable")));
vi.mock("@babylonjs/core", () => ({}));
vi.mock("@babylonjs/loaders", () => ({}));
vi.mock("@babylonjs/viewer", () => Promise.reject(new Error("mock viewer fail")));

import ModelViewer from "@/components/viewer/ModelViewer.vue";

const GLB = "https://example.com/a.glb";

const mountModel = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ModelViewer, { props: { source: GLB, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("ModelViewer 兜底分支（viewer 模块加载失败）", () => {
  it("不渲染 babylon-viewer，且挂载不抛 error", async () => {
    const wrapper = await mountModel();

    expect(wrapper.find("babylon-viewer").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("viewer 模块失败时上报 module-load-failed 并带上模块名", async () => {
    const wrapper = await mountModel();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@babylonjs/viewer");
    expect(error).toBeInstanceOf(Error);
  });

  it("兜底分支下空地址也不触发 error（watch 直接返回）", async () => {
    const wrapper = await mountModel({ source: "" });

    expect(wrapper.find("babylon-viewer").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
