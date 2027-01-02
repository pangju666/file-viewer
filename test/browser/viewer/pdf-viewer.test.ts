import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import { pdfFixtures } from "../../fixtures/pdf.ts";
import {
  isOnlyOfficeServerEnabled,
  onlyOfficeServerUrl,
} from "../env.ts";
import { mountBrowser, waitFor, findByTag } from "../mount.ts";

describe("PdfViewer（浏览器挂载，pdfjs 模式）", () => {
  it.each(pdfFixtures)("$name 挂载 pdfjs 查看器自定义元素", async (sample) => {
    const wrapper = await mountBrowser(PdfViewer, {
      props: {
        source: { source: sample.source, mimeType: sample.mimeType },
      },
    });
    await flushPromises();

    await waitFor(
      () =>
        expect(findByTag(wrapper, "pdfjs-viewer-element")).not.toBeNull(),
      { timeout: 5000 },
    );
  });

  it("初始空地址发出 empty-source，不抛 error", async () => {
    const wrapper = await mountBrowser(PdfViewer, {
      props: { source: { source: "" } },
    });
    await flushPromises();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});

describe("PdfViewer（onlyOffice 错误分支）", () => {
  it("缺少服务地址时上报预览服务不可用，不渲染编辑器", async () => {
    const wrapper = await mountBrowser(PdfViewer, {
      props: {
        source: {
          source: pdfFixtures[0].source,
          mimeType: pdfFixtures[0].mimeType,
        },
        mode: "onlyOffice",
      },
    });
    await flushPromises();

    expect(wrapper.findComponent({ name: "DocumentEditor" }).exists()).toBe(false);

    const error = wrapper.emitted("error")?.[0]?.[0];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(
      "未配置文档预览服务地址，无法加载文档",
    );
  });
});

describe.skipIf(!isOnlyOfficeServerEnabled)(
  "PdfViewer（onlyOffice 真实服务模式）",
  () => {
    it("挂载 DocumentEditor 并落位服务地址与文档配置", async () => {
      const sample = pdfFixtures[0];

      const wrapper = await mountBrowser(PdfViewer, {
        props: {
          source: { source: sample.source, mimeType: sample.mimeType },
          mode: "onlyOffice",
          onlyOfficeOptions: { onlyOfficeServerUrl },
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
      expect(config.document.url).toContain(sample.source);
      expect(config.document.fileType).toBe("pdf");
    });
  },
);
