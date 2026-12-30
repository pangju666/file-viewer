import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { NTree } from "naive-ui";
import XmlViewer from "@/components/viewer/XmlViewer.vue";
import { xmlFixtures } from "../../fixtures/xml.ts";
import { mountBrowser, waitFor } from "../mount.ts";

describe("XmlViewer（浏览器挂载）", () => {
  it("本地 XML 样本加载后渲染查看器并发出 ready", async () => {
    const sample = xmlFixtures[0].source as string;
    const wrapper = await mountBrowser(XmlViewer, {
      props: { source: { source: sample } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 5000 },
    );
    expect(wrapper.findComponent(NTree).exists()).toBe(true);
    await waitFor(() =>
      expect(wrapper.text()).toContain("Prairie Wind Farms"),
    );
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(XmlViewer, {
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
    const wrapper = await mountBrowser(XmlViewer, {
      props: { source: { source: "https://example.com/a.xml" }, contentLoader },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.emitted("error")).toHaveLength(1));
    expect(wrapper.emitted("ready")).toBeUndefined();
  });
});
