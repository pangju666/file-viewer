import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import TextViewer from "@/components/viewer/TextViewer.vue";
import { mountBrowser, waitFor } from "../mount.ts";

describe("TextViewer（浏览器挂载）", () => {
  it("内联文本加载后逐行渲染并发出 ready", async () => {
    const wrapper = await mountBrowser(TextViewer, {
      props: {
        source: { content: "Pine & Birch — Sample Text File" },
        delayMs: 0,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 5000 },
    );
    expect(wrapper.find(".n-log").exists()).toBe(true);
    await waitFor(() => expect(wrapper.text()).toContain("Pine & Birch"));
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(TextViewer, {
      props: { source: { source: "" } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("行批处理器抛错时上报 error，不触发 ready", async () => {
    const linesProcessor = vi.fn(() => {
      throw new Error("processor failed");
    });
    const wrapper = await mountBrowser(TextViewer, {
      props: {
        source: { source: "https://example.com/a.txt" },
        linesProcessor,
      },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.emitted("error")).toHaveLength(1));
    expect(wrapper.emitted("ready")).toBeUndefined();
  });
});
