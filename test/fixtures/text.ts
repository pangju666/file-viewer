import type { FileItem } from "@/types/common.ts";

export const textFixtures: FileItem[] = [
  {
    name: "sample-text-100mb",
    originalName: "sample-text-100mb.txt",
    mimeType: "text/plain",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/txt/sample-text-100mb.txt",
    size: 100000000,
  },
  {
    name: "ample-text-10mb",
    originalName: "ample-text-10mb.txt",
    mimeType: "text/plain",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/txt/sample-text-10mb.txt",
    size: 10000000,
  },
];
