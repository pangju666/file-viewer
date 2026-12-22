import type { FileItem } from "@/types/common.ts";
import Sample1 from "../assets/json/sample-1.json?url";
import Sample2 from "../assets/json/sample-2.json?url";
import SampleDataLarge from "../assets/json/sample-data-large.json?url";

export const jsonFixtures: FileItem[] = [
  {
    name: "Sample 1",
    originalName: "sample-1.json",
    mimeType: "application/json",
    source: Sample1,
  },
  {
    name: "Sample 2",
    originalName: "sample-2.json",
    mimeType: "application/json",
    source: Sample2,
  },
  {
    name: "sample-data-large",
    originalName: "sample-data-large.json",
    mimeType: "application/json",
    source: SampleDataLarge,
    size: 2735919,
  },
];
