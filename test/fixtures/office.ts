import type { FileItem } from "@/types/common.ts";
import doc from "../assets/office/sample5.doc?url";
import docx from "../assets/office/sample4.docx?url";
import xls from "../assets/office/sample1.xls?url";
import xlsx from "../assets/office/sample2.xlsx?url";
import ppt from "../assets/office/file_example_PPT_1MB.ppt?url";
import pptx from "../assets/office/sample2.pptx?url";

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
    source: doc,
  },
  {
    name: "Sample DOCX 4",
    originalName: "sample4.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    source: docx,
  },
  {
    name: "Sample XLS 1",
    originalName: "sample1.xls",
    mimeType: "application/vnd.ms-excel",
    source: xls,
  },
  {
    name: "Sample XLSX 2",
    originalName: "sample2.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    source: xlsx,
  },
  {
    name: "Sample PPT",
    originalName: "file_example_PPT_1MB.ppt",
    mimeType: "application/vnd.ms-powerpoint",
    source: ppt,
  },
  {
    name: "Sample PPTX 2 (with image)",
    originalName: "sample2.pptx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    source: pptx,
  },
];
