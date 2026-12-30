import type { FileItem } from "@/types/common.ts";

export const jsonFixtures: FileItem[] = [
  {
    name: "sample-data-small",
    originalName: "sample-data-small.json",
    mimeType: "application/json",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/json/sample-data-small.json",
  },
  {
    name: "sample-data-medium",
    originalName: "sample-data-medium.json",
    mimeType: "application/json",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/json/sample-data-medium.json",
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
