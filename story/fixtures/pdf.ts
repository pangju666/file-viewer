import type { FileItem } from "@/types/common.ts";

export type StoryFileItem = FileItem & {
  extension: string;
};

export const pdfFixtures: StoryFileItem[] = [
  {
    name: "Sample A4 PDF",
    originalName: "sample-a4.pdf",
    mimeType: "application/pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
    extension: "pdf",
  },
  {
    name: "sample-document-60-pages",
    originalName: "sample-document-60-pages.pdf",
    mimeType: "application/pdf",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/pdf/sample-document-60-pages.pdf",
    extension: "pdf",
  },
  {
    name: "sample-document-password-protected",
    originalName: "sample-document-password-protected.pdf",
    mimeType: "application/pdf",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/pdf/sample-document-password-protected.pdf",
    pdf: { password: "test" },
    extension: "pdf",
  },
];
