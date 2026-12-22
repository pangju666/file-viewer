import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// core/loaders 加载失败，回退到 @babylonjs/lite，进入 lite 模式（isBabylonJsLite = true）
vi.mock("@babylonjs/core", () => Promise.reject(new Error("mock core fail")));
vi.mock("@babylonjs/loaders", () =>
  Promise.reject(new Error("mock loaders fail")),
);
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

describe("ModelViewer lite 模式（core/loaders 缺失，回退 lite）", () => {
  it("lite 模式下不写 engine 属性", async () => {
    const wrapper = await mountModel({
      viewerAttributes: { engine: "WebGL" },
    });

    expect(wrapper.find("babylon-viewer").attributes("engine")).toBeUndefined();
  });

  it("lite 模式下仍正常渲染查看器", async () => {
    const wrapper = await mountModel();

    expect(wrapper.find("babylon-viewer").exists()).toBe(true);
  });
});
