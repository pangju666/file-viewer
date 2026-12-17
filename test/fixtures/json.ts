import type { FileItem } from "@/types/common.ts";

export const jsonFixtures: FileItem[] = [
  {
    name: "Sample 1",
    originalName: "sample-1.json",
    mimeType: "application/json",
    source: "https://disk.sample.cat/samples/json/sample-1.json",
  },
  {
    name: "Sample 2",
    originalName: "sample-2.json",
    mimeType: "application/json",
    source: "https://disk.sample.cat/samples/json/sample-2.json",
  },
  {
    name: "sample-data-large",
    originalName: "sample-data-large.json",
    mimeType: "application/json",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/json/sample-data-large.json",
    size: 2735919,
  },
];
