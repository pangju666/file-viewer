import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import CodeViewer from "@/components/viewer/CodeViewer.vue";
import { mountBrowser, waitFor } from "../mount.ts";

const CODE_SNIPPET = "const greeting = 'hello';\nconsole.log(greeting);";

describe("CodeViewer（浏览器挂载）", () => {
  it("contentLoader 返回代码片段后渲染代码视图并发出 ready", async () => {
    const contentLoader = vi.fn(() => CODE_SNIPPET);
    const wrapper = await mountBrowser(CodeViewer, {
      props: {
        source: { source: "https://example.com/a.txt", language: "typescript" },
        contentLoader,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 5000 },
    );
    expect(wrapper.find(".n-code").exists()).toBe(true);
    await waitFor(() => expect(wrapper.text()).toContain("greeting"));
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(CodeViewer, {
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
    const wrapper = await mountBrowser(CodeViewer, {
      props: {
        source: { source: "https://example.com/a.txt", language: "typescript" },
        contentLoader,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("error")).toHaveLength(1),
    );
    expect(wrapper.emitted("ready")).toBeUndefined();
  });
});
