import type { FileItem } from "@/types/common.ts";
import rar from "../assets/compression/sample-1MB.rar?url";
import zip from "../assets/compression/sample-archive-large.zip?url";
import sevenZ from "../assets/compression/sample-archive-small.7z?url";
import tar from "../assets/compression/sample-archive-small.tar?url";
import tarBz2 from "../assets/compression/sample-archive-small.tar.bz2?url";
import tarXz from "../assets/compression/sample-archive-small.tar.xz?url";
import tarGz from "../assets/compression/sample-archive-large.tar.gz?url";
import passwordZip from "../assets/compression/sample-1MB-password.zip?url";
import password7z from "../assets/compression/sample-1MB-password.7z?url";
import broken7z from "../assets/compression/broken.7z?url";
import broken7ip from "../assets/compression/broken.zip?url";
import brokenRar from "../assets/compression/broken.rar?url";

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
  {
    name: "sample-1MB-password",
    originalName: "sample-1MB-password.zip",
    mimeType: "application/zip",
    source: passwordZip,
    compression: {
      password: "123456",
    },
  },
  {
    name: "sample-1MB-password",
    originalName: "sample-1MB-password.7z",
    mimeType: "application/x-7z-compressed",
    source: password7z,
    compression: {
      password: "123456",
    },
  },
  {
    name: "broken-7z",
    originalName: "broken.7z",
    mimeType: "application/x-7z-compressed",
    source: broken7z,
  },
  {
    name: "broken-rar",
    originalName: "broken.rar",
    mimeType: "application/vnd.rar",
    source: brokenRar,
  },
  {
    name: "broken-zip",
    originalName: "broken.zip",
    mimeType: "application/zip",
    source: broken7ip,
  },
];
