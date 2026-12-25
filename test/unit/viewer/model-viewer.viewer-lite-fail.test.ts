import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// 运行时兜底到 lite 链：@babylonjs/core 不可用、@babylonjs/lite 可用，但 lite 版 viewer 子模块加载失败，进入内层 catch 并上报对应模块名。
vi.mock("@babylonjs/core", () => Promise.reject(new Error("mock core fail")));
vi.mock("@babylonjs/lite", () => ({}));
vi.mock("@babylonjs/loaders", () => ({}));
vi.mock("@babylonjs/viewer", () => ({}));
vi.mock("@babylonjs/viewer/lite", () =>
  Promise.reject(new Error("mock viewer/lite fail")),
);

import ModelViewer from "@/components/viewer/ModelViewer.vue";

const GLB = "https://example.com/a.glb";

const mountModel = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ModelViewer, { props: { source: GLB, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("ModelViewer 兜底分支（lite 版 viewer 加载失败）", () => {
  it("viewer/lite 失败时上报 module-load-failed 且不渲染查看器", async () => {
    const wrapper = await mountModel();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@babylonjs/viewer/lite");
    expect(error).toBeInstanceOf(Error);
    expect(wrapper.find("babylon-viewer").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
