import type { FileItem } from "@/types/common.ts";

export const codeFixtures: FileItem[] = [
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
  {
    name: "sample-100KB",
    originalName: "sample-100KB.sql",
    mimeType: "text/plain",
    source: "https://cdn.ai2done.com/sample-file/data/sample-100KB.sql",
    text: {
      language: "SQL",
    },
  },
  {
    name: "sample-100KB",
    originalName: "sample-100KB.yaml",
    mimeType: "text/plain",
    source: "https://cdn.ai2done.com/sample-file/data/sample-100KB.yaml",
    text: {
      language: "YAML",
    },
  },
];
