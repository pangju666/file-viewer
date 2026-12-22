import type { FileItem } from "@/types/common.ts";
import SampleDataSmall from "../assets/xml/sample-data-small.xml?url";
import SampleDataLarge from "../assets/xml/sample-data-large.xml?url";
import Sample500Kb from "../assets/xml/sample-500KB.xml?url";

export const xmlFixtures: FileItem[] = [
  {
    name: "Sample Data Small",
    originalName: "sample-data-small.xml",
    mimeType: "application/xml",
    source: SampleDataSmall,
  },
  {
    name: "Sample Data Large",
    originalName: "sample-data-large.xml",
    mimeType: "application/xml",
    source: SampleDataLarge,
  },
  {
    name: "Sample 500KB",
    originalName: "sample-500KB.xml",
    mimeType: "application/xml",
    source: Sample500Kb,
  },
];
