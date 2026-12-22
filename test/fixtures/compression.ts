import type { FileItem } from "@/types/common.ts";
import rar from "../assets/compression/sample-1MB.rar?url";
import zip from "../assets/compression/sample-archive-large.zip?url";
import sevenZ from "../assets/compression/sample-archive-small.7z?url";
import tar from "../assets/compression/sample-archive-small.tar?url";
import tarBz2 from "../assets/compression/sample-archive-small.tar.bz2?url";
import tarXz from "../assets/compression/sample-archive-small.tar.xz?url";
import tarGz from "../assets/compression/sample-archive-large.tar.gz?url";

export const compressionFixtures: FileItem[] = [
  {
    name: "sample-1MB",
    originalName: "sample-1MB.rar",
    mimeType: "application/vnd.rar",
    source: rar,
    cover:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/jpg/sample-image-640x480-100kb.jpg",
  },
  {
    name: "sample-archive-large",
    originalName: "sample-archive-large.zip",
    mimeType: "application/zip",
    source: zip,
  },
  {
    name: "sample-archive-small",
    originalName: "sample-archive-small.7z",
    mimeType: "application/x-7z-compressed",
    source: sevenZ,
  },
  {
    name: "sample-archive-small",
    originalName: "sample-archive-small.tar",
    mimeType: "application/x-tar",
    source: tar,
  },
  {
    name: "sample-archive-small",
    originalName: "sample-archive-small.tar.bz2",
    mimeType: "application/x-bzip2",
    source: tarBz2,
  },
  {
    name: "sample-archive-small",
    originalName: "sample-archive-small.tar.xz",
    mimeType: "application/x-xz",
    source: tarXz,
  },
  {
    name: "sample-archive-large",
    originalName: "sample-archive-large.tar.gz",
    mimeType: "application/gzip",
    source: tarGz,
  },
];
