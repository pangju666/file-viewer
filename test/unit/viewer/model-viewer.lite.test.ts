import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// 运行时兜底：@babylonjs/core 加载失败后回退到 @babylonjs/lite + @babylonjs/viewer/lite 链
vi.mock("@babylonjs/core", () => Promise.reject(new Error("mock core fail")));
vi.mock("@babylonjs/loaders", () => ({}));
vi.mock("@babylonjs/lite", () => ({}));
vi.mock("@babylonjs/viewer", () => ({}));
vi.mock("@babylonjs/viewer/lite", () => ({}));

import ModelViewer from "@/components/viewer/ModelViewer.vue";

const GLB = "https://example.com/a.glb";

const mountModel = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ModelViewer, { props: { source: GLB, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("ModelViewer lite 兜底链", () => {
  it("lite 模式下 engine 属性照常透传", async () => {
    const wrapper = await mountModel({
      viewerAttributes: { engine: "WebGL" },
    });

    expect(wrapper.find("babylon-viewer").attributes("engine")).toBe("WebGL");
  });

  it("lite 模式下仍正常渲染查看器", async () => {
    const wrapper = await mountModel();

    expect(wrapper.find("babylon-viewer").exists()).toBe(true);
  });
});
