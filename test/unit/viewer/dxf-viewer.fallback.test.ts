import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// dxf-viewer 模块动态 import 失败，进入 hasDxfViewer === false 的兜底分支
vi.mock("three", () => ({
  Color: class Color {},
}));
vi.mock("dxf-viewer", () => Promise.reject(new Error("mock dxf-viewer fail")));

import DxfViewer from "@/components/viewer/DxfViewer.vue";

const mountDxf = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(DxfViewer, {
    props: { source: "https://example.com/a.dxf", ...props },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("DxfViewer 兜底分支（dxf-viewer 模块加载失败）", () => {
  it("不渲染查看器容器与侧栏，挂载不抛 error", async () => {
    const wrapper = await mountDxf();

    expect(wrapper.find(".layer-list-title").exists()).toBe(false);
    expect(wrapper.find(".progress-bar").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("dxf-viewer");
    expect(error).toBeInstanceOf(Error);
  });

  it("兜底分支下空地址也不触发 error", async () => {
    const wrapper = await mountDxf({ source: "" });

    expect(wrapper.find(".layer-list-title").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
