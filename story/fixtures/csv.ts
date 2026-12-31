import type { FileItem } from "@/types/common.ts";

export const csvFixtures: FileItem[] = [
  {
    name: "100 行 • 无表头行",
    originalName: "sample-data-100-rows-no-header.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-100-rows-no-header.csv",
  },
  {
    name: "100 行 • 10 列",
    originalName: "sample-data-100-rows.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-100-rows.csv",
    csv: {
      hasHeader: true,
    },
  },
  {
    name: "100 行 • 分号分隔（欧洲格式）",
    originalName: "sample-data-100-rows-semicolon.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-100-rows-semicolon.csv",
    csv: {
      hasHeader: true,
      separator: ";",
    },
  },
  {
    name: "100 行 • 带 BOM 的 UTF-8（Excel）",
    originalName: "sample-data-100-rows-utf8-bom.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-100-rows-utf8-bom.csv",
    csv: {
      hasHeader: true,
    },
  },
  {
    name: "100 行 • 所有字段加引号，内含换行和引号",
    originalName: "sample-data-100-rows-quoted.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-100-rows-quoted.csv",
    csv: {
      hasHeader: true,
    },
  },
  {
    name: "100,000 行 • 10 列",
    originalName: "sample-data-10000-rows.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-10000-rows.csv",
    csv: {
      hasHeader: true,
    },
  },
];
