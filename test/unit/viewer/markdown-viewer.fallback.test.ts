import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";

// md-editor-v3 动态 import 失败，进入模块加载失败分支
vi.mock("md-editor-v3", () => Promise.reject(new Error("markdown fail")));

const mountMarkdown = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(MarkdownViewer, {
    props: { source: { source: "https://example.com/a.md" }, ...props },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("MarkdownViewer 兜底分支（md-editor-v3 模块加载失败）", () => {
  it("发出 module-load-failed，不渲染编辑器且不抛 error", async () => {
    const wrapper = await mountMarkdown();

    await vi.waitFor(() => {
      expect(wrapper.emitted("module-load-failed")).toHaveLength(1);
    });
    expect(wrapper.find(".md-editor").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("md-editor-v3");
    expect(error).toBeInstanceOf(Error);
  });
});
