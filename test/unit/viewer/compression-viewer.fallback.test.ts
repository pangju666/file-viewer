import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";

// libarchive.js 动态 import 失败，进入模块加载失败兜底分支
vi.mock("libarchive.js", () => Promise.reject(new Error("mock libarchive fail")));

const mountCompression = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(CompressionViewer, {
    props: { source: "https://example.com/a.zip", ...props },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("CompressionViewer 兜底分支（libarchive.js 模块加载失败）", () => {
  it("挂载不抛 error，并派发模块加载失败事件", async () => {
    const wrapper = await mountCompression();

    expect(wrapper.emitted("error")).toBeUndefined();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("libarchive.js");
    expect(error).toBeInstanceOf(Error);
  });
});
