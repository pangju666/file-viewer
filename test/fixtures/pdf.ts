import type { FileItem } from "@/types/common.ts";
import SampleA4 from "../assets/pdf/sample-a4.pdf?url";
import SampleDocument60Pages from "../assets/pdf/sample-document-60-pages.pdf?url";
import SampleImagesFit from "../assets/pdf/sample-images-fit.pdf?url";
import SampleMultilingualText from "../assets/pdf/sample-multilingual-text.pdf?url";

/**
 * PDF 在线预览样本。
 *
 * pdf.js viewer 与 OnlyOffice 预览只接受可访问的 URL 字符串，
 * 不支持 Blob，因此这里把 `source` 收窄为 `string`。
 */
type PdfFixture = Omit<FileItem, "source"> & { source: string };

export const pdfFixtures: PdfFixture[] = [
  {
    name: "Sample A4 PDF",
    originalName: "sample-a4.pdf",
    mimeType: "application/pdf",
    source: SampleA4,
  },
  {
    name: "Sample PDF with fit size images",
    originalName: "sample-images-fit.pdf",
    mimeType: "application/pdf",
    source: SampleImagesFit,
  },
  {
    name: "Sample Multilingual Texts PDF",
    originalName: "sample-multilingual-text.pdf",
    mimeType: "application/pdf",
    source: SampleMultilingualText,
  },
  {
    name: "sample-document-60-pages",
    originalName: "sample-document-60-pages.pdf",
    mimeType: "application/pdf",
    source: SampleDocument60Pages,
    size: 670340,
  },
];
