import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// lite 包不可用，进入 core 链；core 可用、loaders 模块加载失败，应在 loaders 处中断并上报对应模块名。
vi.mock("@babylonjs/lite", () => Promise.reject(new Error("lite unavailable")));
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
  it("loaders 模块失败时上报 module-load-failed 且不渲染查看器", async () => {
    const wrapper = await mountModel();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@babylonjs/loaders");
    expect(error).toBeInstanceOf(Error);
    expect(wrapper.find("babylon-viewer").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
