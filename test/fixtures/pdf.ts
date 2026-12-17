import type { FileItem } from "@/types/common.ts";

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
    source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
  },
  {
    name: "Sample PDF with fit size images",
    originalName: "sample-images-fit.pdf",
    mimeType: "application/pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-images-fit.pdf",
  },
  {
    name: "Sample Multilingual Texts PDF",
    originalName: "sample-multilingual-text.pdf",
    mimeType: "application/pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-multilingual-text.pdf",
  },
  {
    name: "sample-document-60-pages",
    originalName: "sample-document-60-pages.pdf",
    mimeType: "application/pdf",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/pdf/sample-document-60-pages.pdf",
    size: 670340,
  },
];
