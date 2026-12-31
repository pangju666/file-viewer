import type { FileItem } from "@/types/common.ts";
import csv1 from "../assets/csv/sample-data-100-rows.csv?url";
import csv2 from "../assets/csv/sample-data-100-rows-no-header.csv?url";
import csv3 from "../assets/csv/sample-data-1000-rows.csv?url";
import tsv from "../assets/csv/sample-data-1000-rows.tsv?url";

export const csvFixtures: FileItem[] = [
  {
    name: "sample-data-100-rows",
    originalName: "sample-data-100-rows.csv",
    mimeType: "text/csv",
    source: csv1,
    csv: {
      hasHeader: true,
    },
  },
  {
    name: "sample-data-100-rows-no-header",
    originalName: "sample-data-100-rows-no-header.csv",
    mimeType: "text/csv",
    source: csv2,
  },
  {
    name: "sample-data-1000-rows",
    originalName: "sample-data-1000-rows.csv",
    mimeType: "text/csv",
    source: csv3,
    csv: {
      hasHeader: true,
    },
  },
  {
    name: "sample-data-1000-rows",
    originalName: "sample-data-1000-rows.tsv",
    mimeType: "text/tab-separated-values",
    source: tsv,
    csv: {
      hasHeader: true,
      separator: "\t",
    },
  },
];
