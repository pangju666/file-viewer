import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import { pdfFixtures } from "../../fixtures/pdf.ts";
import {
  isOnlyOfficeServerEnabled,
  onlyOfficeServerUrl,
} from "../env.ts";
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

  it("初始空地址不渲染 iframe 并发出 empty-source", async () => {
    const wrapper = await mountBrowser(PdfViewer, {
      props: { source: { url: "" } },
    });
    await flushPromises();

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});

describe.skipIf(!isOnlyOfficeServerEnabled)(
  "PdfViewer（onlyOffice 真实服务模式）",
  () => {
    it("挂载 DocumentEditor 并落位服务地址与文档配置", async () => {
      const sample = pdfFixtures[0];

      const wrapper = await mountBrowser(PdfViewer, {
        props: {
          source: { url: sample.source as string, mimeType: sample.mimeType },
          mode: "onlyOffice",
          onlyOfficeServerUrl,
        },
      });
      await flushPromises();

      await waitFor(
        () =>
          expect(
            wrapper.findComponent({ name: "DocumentEditor" }).exists(),
          ).toBe(true),
        { timeout: 6000 },
      );

      const editor = wrapper.findComponent({ name: "DocumentEditor" });
      expect(editor.props("documentServerUrl")).toBe(onlyOfficeServerUrl);
      const config = editor.props("config") as {
        document: { url: string; fileType: string };
      };
      expect(config.document.url).toContain(sample.source as string);
      expect(config.document.fileType).toBe("pdf");
    });
  },
);
