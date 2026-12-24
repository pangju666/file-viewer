import type { FileItem } from "@/types/common.ts";

/**
 * Office 在线预览样本。
 *
 * 在线预览（microsoft 在线服务 / OnlyOffice）只接受可访问的 URL 字符串，
 * 不支持 Blob，因此这里把 `source` 收窄为 `string`。
 */
type OfficeFixture = Omit<FileItem, "source"> & { source: string };

export const officeFixtures: OfficeFixture[] = [
  {
    name: "Sample DOC",
    originalName: "sample5.doc",
    mimeType: "application/msword",
    source: "https://disk.sample.cat/samples/docx/sample5.doc",
  },
  {
    name: "Sample DOCX 4",
    originalName: "sample4.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    source: "https://disk.sample.cat/samples/docx/sample4.docx",
  },
  {
    name: "Sample XLS 1",
    originalName: "sample1.xls",
    mimeType: "application/vnd.ms-excel",
    source: "https://disk.sample.cat/samples/xlsx/sample1.xls",
  },
  {
    name: "Sample XLSX 2",
    originalName: "sample2.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    source: "https://disk.sample.cat/samples/xlsx/sample2.xlsx",
  },
  {
    name: "Sample PPT",
    originalName: "file_example_PPT_1MB.ppt",
    mimeType: "application/vnd.ms-powerpoint",
    source: "https://disk.sample.cat/samples/pptx/file_example_PPT_1MB.ppt",
  },
  {
    name: "Sample PPTX 2 (with image)",
    originalName: "sample2.pptx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    source: "https://disk.sample.cat/samples/pptx/sample2.pptx",
  },
];
