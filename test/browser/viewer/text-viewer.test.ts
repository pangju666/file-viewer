import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import TextViewer from "@/components/viewer/TextViewer.vue";
import { textFixtures } from "../../fixtures/text.ts";
import { mountBrowser, waitFor } from "../mount.ts";

describe("TextViewer（浏览器挂载）", () => {
  it("本地文本样本加载后渲染内容并发出 ready", async () => {
    const sample = textFixtures[0].source as string;
    const wrapper = await mountBrowser(TextViewer, {
      props: { source: { source: sample } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 5000 },
    );
    expect(wrapper.find(".text-viewer").exists()).toBe(true);
    await waitFor(() =>
      expect(wrapper.find(".text-content").text()).toContain(
        "Pine & Birch",
      ),
    );
  });

  it("来源携带 title 时展示标题", async () => {
    const sample = textFixtures[0].source as string;
    const wrapper = await mountBrowser(TextViewer, {
      props: { source: { source: sample, title: "示例文本" } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 5000 },
    );
    expect(wrapper.find("h1").text()).toBe("示例文本");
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

  it("contentLoader 抛错时上报 error，不触发 ready", async () => {
    const contentLoader = vi.fn(() => {
      throw new Error("loader failed");
    });
    const wrapper = await mountBrowser(TextViewer, {
      props: { source: { source: "https://example.com/a.txt" }, contentLoader },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.emitted("error")).toHaveLength(1));
    expect(wrapper.emitted("ready")).toBeUndefined();
  });
});
