import type { FileItem } from "@/types/common.ts";
import Xmind1 from "../assets/xmind/sample.xmind?url";
import Test1 from "../assets/xmind/test-1.xmind?url";

export const xmindFixtures: FileItem[] = [
  {
    name: "sample",
    originalName: "sample.xmind",
    mimeType: "application/vnd.xmind.workbook",
    source: Xmind1,
  },
  {
    name: "test-1",
    originalName: "test-1.xmind",
    mimeType: "application/vnd.xmind.workbook",
    source: Test1,
  },
];
