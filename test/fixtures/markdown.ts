import type { FileItem } from "@/types/common.ts";
import SampleMarkdown from "../assets/markdown/sample-markdown.md?url";

export const markdownFixtures: FileItem[] = [
  {
    name: "sample-markdown",
    originalName: "sample-markdown.md",
    mimeType: "text/x-web-markdown",
    source: SampleMarkdown,
    size: 2716,
  },
];
