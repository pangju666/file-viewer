import type { FileItem } from "@/types/common.ts";

export type StoryFileItem = FileItem & {
  extension: string;
};

export const imageFixtures: StoryFileItem[] = [
  {
    name: "Monalisa 1200x1200",
    originalName: "monalisa-1200x1200.jpg",
    mimeType: "image/jpeg",
    source: "https://disk.sample.cat/samples/jpg/monalisa-1200x1200.jpg",
    extension: "jpg",
  },
  {
    name: "Monalisa 1200x1200",
    originalName: "monalisa-1200x1200.png",
    mimeType: "image/png",
    source: "https://disk.sample.cat/samples/png/monalisa-1200x1200.png",
    extension: "png",
  },
  {
    name: "Animated Earth",
    originalName: "earth.gif",
    mimeType: "image/gif",
    source: "https://disk.sample.cat/samples/gif/earth.gif",
    extension: "gif",
  },
  {
    name: "Monalisa 1200x1200",
    originalName: "monalisa-1200x1200.webp",
    mimeType: "image/webp",
    source: "https://disk.sample.cat/samples/webp/monalisa-1200x1200.webp",
    extension: "webp",
  },
  {
    name: "Monalisa 1200x1200",
    originalName: "monalisa-1200x1200.tiff",
    mimeType: "image/tiff",
    source: "https://disk.sample.cat/samples/tiff/monalisa-1200x1200.tiff",
    extension: "tiff",
  },
  {
    name: "1280 × 720 • 24 位",
    originalName: "sample-image-1280x720.bmp",
    mimeType: "image/bmp",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/bmp/sample-image-1280x720.bmp",
    size: 2764854,
    extension: "bmp",
  },
  {
    name: "多尺寸",
    originalName: "sample-icon-multi-size.ico",
    mimeType: "image/x-icon",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/ico/sample-icon-multi-size.ico",
    size: 17914,
    extension: "ico",
  },
  {
    name: "sample-360KB",
    originalName: "sample-360KB.cur",
    mimeType: "image/x-win-bitmap",
    source: "https://cdn.ai2done.com/sample-file/image/sample-360KB.cur",
    extension: "cur",
  },
  {
    name: "sample-1200KB",
    originalName: "sample-1200KB.icns",
    mimeType: "image/x-icns",
    source: "https://cdn.ai2done.com/sample-file/image/sample-1200KB.icns",
    extension: "icns",
  },
  {
    name: "Hugging Face",
    originalName: "hugging-face.svg",
    mimeType: "image/svg+xml",
    source: "https://disk.sample.cat/samples/svg/hugging-face.svg",
    extension: "svg",
  },
  {
    name: "1920 × 1080",
    originalName: "sample-image-1920x1080.heic",
    mimeType: "image/heic",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/heic/sample-image-1920x1080.heic",
    size: 1223095,
    extension: "heic",
  },
  {
    name: "1920 × 1080",
    originalName: "sample-image-1920x1080.avif",
    mimeType: "image/avif",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/avif/sample-image-1920x1080.avif",
    size: 331875,
    extension: "avif",
  },
  {
    name: "Sphere Demo",
    originalName: "sphere.jpg",
    mimeType: "image/jpeg",
    source: "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg",
    sphere: true,
    extension: "jpg",
  },
];
