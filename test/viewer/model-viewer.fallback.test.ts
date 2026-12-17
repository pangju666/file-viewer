import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// 组件内 onMounted 会动态 import @babylonjs/viewer；这里 mock 成加载失败，
// 进入 hasBabylonJs === false 的兜底分支（不渲染 babylon-viewer）
vi.mock("@babylonjs/core", () => ({}));
vi.mock("@babylonjs/loaders", () => ({}));
vi.mock("@babylonjs/lite", () => ({}));
vi.mock("@babylonjs/viewer", () => Promise.reject(new Error("mock load fail")));

import ModelViewer from "@/components/viewer/ModelViewer.vue";

const GLB = "https://example.com/a.glb";

const mountModel = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ModelViewer, { props: { src: GLB, ...props } });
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

  it("兜底分支下空地址也不触发 error（watch 直接返回）", async () => {
    const wrapper = await mountModel({ src: "" });

    expect(wrapper.find("babylon-viewer").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
