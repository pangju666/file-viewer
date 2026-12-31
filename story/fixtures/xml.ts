import type { FileItem } from "@/types/common.ts";

export const xmlFixtures: FileItem[] = [
  {
    name: "Sample Data Small",
    originalName: "sample-data-small.xml",
    mimeType: "application/xml",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/xml/sample-data-small.xml",
    size: 3174,
  },
  {
    name: "sample-data-medium",
    originalName: "sample-data-medium.xml",
    mimeType: "application/xml",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/xml/sample-data-medium.xml",
    size: 151502,
  },
  {
    name: "sample-data-large.xml",
    originalName: "sample-data-large.xml",
    mimeType: "application/xml",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/xml/sample-data-large.xml",
    size: 1512054,
  },
];
