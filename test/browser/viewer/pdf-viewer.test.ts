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
  it.each(pdfFixtures)(
    "$name 拼装 pdf.js iframe 并落位文件地址",
    async (sample) => {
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
    },
  );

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

describe("PdfViewer（onlyOffice 错误分支）", () => {
  it("缺少服务地址时上报预览服务不可用，不渲染编辑器", async () => {
    const wrapper = await mountBrowser(PdfViewer, {
      props: {
        source: { url: pdfFixtures[0].source as string, mimeType: pdfFixtures[0].mimeType },
        mode: "onlyOffice",
      },
    });
    await flushPromises();

    expect(wrapper.findComponent({ name: "DocumentEditor" }).exists()).toBe(false);
    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("error")).toEqual([
      ["未配置文档预览服务地址，无法加载文档"],
    ]);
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
