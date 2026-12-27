import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import { jsonFixtures } from "../../fixtures/json.ts";
import { mountBrowser, waitFor } from "../mount.ts";

describe("JsonViewer（浏览器挂载）", () => {
  it("本地 JSON 样本加载后渲染查看器并发出 ready", async () => {
    const sample = jsonFixtures[0].source as string;
    const wrapper = await mountBrowser(JsonViewer, {
      props: { source: { source: sample } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 5000 },
    );
    expect(wrapper.find(".json-viewer").exists()).toBe(true);
    await waitFor(() =>
      expect(wrapper.text()).toContain("Wireless Mouse"),
    );
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(JsonViewer, {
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
    const wrapper = await mountBrowser(JsonViewer, {
      props: { source: { source: "https://example.com/a.json" }, contentLoader },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("error")).toHaveLength(1),
    );
    expect(wrapper.emitted("ready")).toBeUndefined();
  });
});
