import type { FileItem } from "@/types/common.ts";

export type StoryFileItem = FileItem & {
  extension: string;
};

export const compressionFixtures: StoryFileItem[] = [
  {
    name: "RAR 示例文件",
    originalName: "sample-1MB.rar",
    mimeType: "application/vnd.rar",
    source: "https://cdn.ai2done.com/sample-file/archive/sample-1MB.rar",
    cover:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/jpg/sample-image-640x480-100kb.jpg",
    extension: "rar",
  },
  {
    name: "ZIP 示例文件",
    originalName: "sample-archive-100-files.zip",
    mimeType: "application/zip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/zip/sample-archive-100-files.zip",
    extension: "zip",
  },
  {
    name: "7Z 示例文件",
    originalName: "sample-archive-medium.7z",
    mimeType: "application/x-7z-compressed",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/7z/sample-archive-medium.7z",
    size: 2418831,
    extension: "7z",
  },
  {
    name: "TAR 示例文件",
    originalName: "sample-archive-medium.tar",
    mimeType: "application/x-tar",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/tar/sample-archive-medium.tar",
    size: 3010560,
    extension: "tar",
  },
  {
    name: "TAR.BZ2 示例文件",
    originalName: "sample-archive-small.tar.bz2",
    mimeType: "application/x-bzip2",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/tar-bz2/sample-archive-small.tar.bz2",
    size: 758993,
    extension: "tar.bz2",
  },
  {
    name: "TAR.XZ 示例文件",
    originalName: "sample-archive-small.tar.xz",
    mimeType: "application/x-xz",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/tar-xz/sample-archive-small.tar.xz",
    size: 740464,
    extension: "tar.xz",
  },
  {
    name: "TAR.GZ 示例文件",
    originalName: "sample-archive-large.tar.gz",
    mimeType: "application/gzip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/tar-gz/sample-archive-large.tar.gz",
    size: 5760239,
    extension: "tar.gz",
  },
  {
    name: "GZ 示例文件",
    originalName: "sample-data-10000-rows.csv.gz",
    mimeType: "application/gzip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/gz/sample-data-10000-rows.csv.gz",
    size: 110330,
    extension: "gz",
  },
  {
    name: "嵌套ZIP 示例文件",
    originalName: "sample-archive-nested.zip",
    mimeType: "application/zip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/zip/sample-archive-nested.zip",
    size: 1054,
    extension: "zip",
  },
];
