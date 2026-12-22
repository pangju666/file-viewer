import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { NTree } from "naive-ui";
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";

// libarchive.js 动态 import 失败，进入 useLibArchive === false 的兜底分支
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
  it("发出 module-load-failed，不渲染文件树且不抛 error", async () => {
    const wrapper = await mountCompression();

    expect(wrapper.findComponent(NTree).exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("libarchive.js");
    expect(error).toBeInstanceOf(Error);
  });
});
