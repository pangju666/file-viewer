import type { FileItem } from "@/types/common.ts";
import SampleText1Mb from "../assets/text/sample-text-1mb.txt?url";
import SampleText10Mb from "../assets/text/sample-text-10mb.txt?url";

export const textFixtures: FileItem[] = [
  {
    name: "sample-text-100mb",
    originalName: "sample-text-100mb.txt",
    mimeType: "text/plain",
    source: SampleText1Mb,
    size: 1000118,
  },
  {
    name: "ample-text-10mb",
    originalName: "ample-text-10mb.txt",
    mimeType: "text/plain",
    source: SampleText10Mb,
    size: 10000000,
  },
];
