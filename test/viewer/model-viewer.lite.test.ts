import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";

// core/loaders 加载失败，回退到 @babylonjs/lite，进入 lite 模式（isBabylonJsLite = true）
vi.mock("@babylonjs/core", () => Promise.reject(new Error("mock core fail")));
vi.mock("@babylonjs/loaders", () =>
  Promise.reject(new Error("mock loaders fail")),
);
vi.mock("@babylonjs/lite", () => ({}));
vi.mock("@babylonjs/viewer", () => ({}));

import ModelViewer from "@/components/viewer/ModelViewer.vue";

const GLB = "https://example.com/a.glb";
const OBJ = "https://example.com/a.obj";

const mountModel = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ModelViewer, { props: { src: GLB, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("ModelViewer lite 模式（core/loaders 缺失，回退 lite）", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lite 模式下 engine 强制为 WebGPU，覆盖 viewerAttributes.engine", async () => {
    const wrapper = await mountModel({
      viewerAttributes: { engine: "WebGL" },
    });

    expect(wrapper.find("babylon-viewer").attributes("engine")).toBe("WebGPU");
  });

  it("非 glb/gltf 模型在 lite 模式下输出缺少 core/loaders 的告警", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    await mountModel({ src: { url: OBJ, mimeType: "model/obj" } });

    expect(spy).toHaveBeenCalled();
  });

  it("glb/gltf 模型在 lite 模式下不输出缺少 core/loaders 的告警", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    await mountModel({
      src: { url: GLB, mimeType: "model/gltf-binary" },
    });

    expect(spy).not.toHaveBeenCalled();
  });
});
