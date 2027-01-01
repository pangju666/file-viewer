import type { FileItem } from "@/types/common.ts";

export const textFixtures: FileItem[] = [
  {
    name: "sample-text-100kb",
    originalName: "sample-text-100kb.txt",
    mimeType: "text/plain",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/txt/sample-text-100kb.txt",
    size: 100212,
  },
  {
    name: "ample-text-10mb",
    originalName: "ample-text-10mb.txt",
    mimeType: "text/plain",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/txt/sample-text-10mb.txt",
    size: 10000000,
  },
  {
    name: "sample-database",
    originalName: "sample-database.sql",
    mimeType: "text/plain",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/sql/sample-database.sql",
    size: 62135,
    text: {
      language: "SQL",
    },
  },
];
