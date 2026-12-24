import type { FileItem } from "@/types/common.ts";

export const markdownFixtures: FileItem[] = [
  {
    name: "sample-markdown",
    originalName: "sample-markdown.md",
    mimeType: "text/x-web-markdown",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/md/sample-markdown.md",
    size: 2716,
  },
  {
    name: "sample-1MB",
    originalName: "sample-1MB.md",
    mimeType: "text/x-web-markdown",
    source: "https://cdn.ai2done.com/sample-file/document/sample-1MB.md",
  },
];
