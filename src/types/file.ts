export type FileSource = string | File | Blob;

export type FileType =
  | {
      label?: string;
      value: string;
    }
  | string;

export type FileTag =
  | {
      value: string;
      type?: "default" | "primary" | "info" | "success" | "warning" | "error";
    }
  | string;

export type FileItem = {
  source: FileSource;
  mimeType?: string;
  encoding?: string;
  id?: string;
  name?: string;
  originalName?: string;
  type?: FileType;
  cover?: string;
  size?: number;
  tags?: string[] | FileTag[];
  descriptions?: { name: string; value: string }[];
};

export type UrlWithMimeType = {
  url: string;
  mimeType: string;
};

export type UrlWithFileEncoding = {
  url: string;
  fileEncoding?: string;
};

export type OnlyOfficeUrl = UrlWithMimeType & {
  key?: string;
};

export type PdfUrl = {
  url: string;
  key?: string;
};
