import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import { pdfFixtures } from "../../fixtures/pdf.ts";
import { mountBrowser, waitFor } from "../mount.ts";

describe("PdfViewer（浏览器挂载）", () => {
  it("本地 PDF 样本拼装 pdf.js iframe 并落位文件地址", async () => {
    const sample = pdfFixtures[0];

    const wrapper = await mountBrowser(PdfViewer, {
      props: { source: { url: sample.source as string } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.find("iframe").exists()).toBe(true),
      { timeout: 5000 },
    );
    const iframe = wrapper.find("iframe");
    const src = iframe.attributes("src") ?? "";
    expect(src).toContain("?file=");
    expect(src).toContain(encodeURIComponent(sample.source as string));
  });

  it("初始空地址不渲染 iframe 且不发事件", async () => {
    const wrapper = await mountBrowser(PdfViewer, {
      props: { source: { url: "" } },
    });
    await flushPromises();

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("empty-source")).toBeUndefined();
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
