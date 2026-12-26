import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// dxf-viewer 模块动态 import 失败，进入模块加载失败兜底分支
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
  it("挂载不抛 error，并派发模块加载失败事件", async () => {
    const wrapper = await mountDxf();

    expect(wrapper.emitted("error")).toBeUndefined();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("dxf-viewer");
    expect(error).toBeInstanceOf(Error);
  });

  it("兜底分支下空地址也不触发 error", async () => {
    const wrapper = await mountDxf({ source: "" });

    expect(wrapper.emitted("error")).toBeUndefined();
    expect(wrapper.emitted("empty-source")).toBeUndefined();
  });
});
