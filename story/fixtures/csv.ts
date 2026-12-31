import type { FileItem } from "@/types/common.ts";

export const csvFixtures: FileItem[] = [
  {
    name: "sample-data-100-rows-no-header",
    originalName: "sample-data-100-rows-no-header.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-100-rows-no-header.csv",
  },
  {
    name: "sample-data-100-rows",
    originalName: "sample-data-100-rows.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-100-rows.csv",
  },
  {
    name: "sample-data-100-rows-quoted",
    originalName: "sample-data-100-rows-quoted.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-100-rows-quoted.csv",
  },
  {
    name: "sample-data-1000-rows",
    originalName: "sample-data-1000-rows.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-1000-rows.csv",
  },
  {
    name: "sample-data-10000-rows",
    originalName: "sample-data-10000-rows.csv",
    mimeType: "text/csv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/csv/sample-data-10000-rows.csv",
  },
];
