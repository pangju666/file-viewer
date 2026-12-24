import type { FileItem } from "@/types/common.ts";

export const compressionFixtures: FileItem[] = [
  {
    name: "sample-1MB",
    originalName: "sample-1MB.rar",
    mimeType: "application/vnd.rar",
    source: "https://cdn.ai2done.com/sample-file/archive/sample-1MB.rar",
    cover:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/jpg/sample-image-640x480-100kb.jpg",
  },
  {
    name: "sample-archive-large",
    originalName: "sample-archive-large.zip",
    mimeType: "application/zip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/zip/sample-archive-large.zip",
    size: 5762117,
  },
  {
    name: "sample-archive-medium",
    originalName: "sample-archive-medium.7z",
    mimeType: "application/x-7z-compressed",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/7z/sample-archive-medium.7z",
    size: 2418831,
  },
  {
    name: "sample-archive-medium",
    originalName: "sample-archive-medium.tar",
    mimeType: "application/x-tar",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/tar/sample-archive-medium.tar",
    size: 3010560,
  },
  {
    name: "sample-archive-small",
    originalName: "sample-archive-small.tar.bz2",
    mimeType: "application/x-bzip2",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/tar-bz2/sample-archive-small.tar.bz2",
    size: 758993,
  },
  {
    name: "sample-archive-small",
    originalName: "sample-archive-small.tar.xz",
    mimeType: "application/x-xz",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/tar-xz/sample-archive-small.tar.xz",
    size: 740464,
  },
  {
    name: "sample-archive-large",
    originalName: "sample-archive-large.tar.gz",
    mimeType: "application/gzip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/tar-gz/sample-archive-large.tar.gz",
    size: 5760239,
  },
  {
    name: "sample-data-10000-rows.csv",
    originalName: "sample-data-10000-rows.csv.gz",
    mimeType: "application/gzip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/gz/sample-data-10000-rows.csv.gz",
    size: 110330,
  },
  {
    name: "嵌套：ZIP 里套 ZIP",
    originalName: "sample-archive-nested.zip",
    mimeType: "application/zip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/archives/zip/sample-archive-nested.zip",
    size: 1054,
  },
];
