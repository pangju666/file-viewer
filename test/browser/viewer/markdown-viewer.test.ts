import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";
import { markdownFixtures } from "../../fixtures/markdown.ts";
import { mountBrowser, waitFor } from "../mount.ts";

describe("MarkdownViewer（浏览器挂载）", () => {
  it("本地 Markdown 样本加载后渲染预览并发出 ready", async () => {
    const sample = markdownFixtures[0].source as string;
    const wrapper = await mountBrowser(MarkdownViewer, {
      props: { source: { source: sample } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 6000 },
    );
    expect(wrapper.find(".md-editor").exists()).toBe(true);
    await waitFor(
      () =>
        expect(wrapper.find(".md-editor-preview").text()).toContain(
          "Sample Business Document",
        ),
      { timeout: 6000 },
    );
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(MarkdownViewer, {
      props: { source: { source: "" } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("contentLoader 抛错时上报 error，不触发 ready", async () => {
    const contentLoader = vi.fn(() => {
      throw new Error("loader failed");
    });
    const wrapper = await mountBrowser(MarkdownViewer, {
      props: { source: { source: "https://example.com/a.md" }, contentLoader },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.emitted("error")).toHaveLength(1));
    expect(wrapper.emitted("ready")).toBeUndefined();
  });
});
