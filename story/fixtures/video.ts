import type { FileItem } from "@/types/common.ts";

export type StoryFileItem = FileItem & {
  extension: string;
};

export const videoFixtures: StoryFileItem[] = [
  {
    name: "sample-20MB",
    originalName: "sample-20MB.ts",
    mimeType: "video/mp2t",
    source: "https://cdn.ai2done.com/sample-file/video/sample-20MB.ts",
    hls: true,
    extension: "ts",
  },
  {
    name: "Full HD 1920x1080 (Seawater, drone view video, 30 FPS) (12 秒)",
    originalName: "1416529-hd_1920_1080_30fps.mov",
    mimeType: "video/quicktime",
    source:
      "https://disk.sample.cat/samples/mov/1416529-hd_1920_1080_30fps.mov",
    cover:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/jpg/sample-image-640x480-100kb.jpg",
    extension: "mov",
  },
  {
    name: "Full HD 1920x1080 (Seawater, drone view video, 30 FPS) (12 秒)",
    originalName: "1416529-hd_1920_1080_30fps.mp4",
    mimeType: "video/mp4",
    source:
      "https://disk.sample.cat/samples/mp4/1416529-hd_1920_1080_30fps.mp4",
    extension: "mp4",
  },
  {
    name: "1920 × 1080 • 60 秒",
    originalName: "sample-video-1920x1080-20mb.mp4",
    mimeType: "video/mp4",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/videos/mp4/sample-video-1920x1080-20mb.mp4",
    subtitles: {
      src: "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/data/vtt/sample-subtitles.vtt",
      srclang: "en",
    },
    extension: "mp4",
  },
  {
    name: "1920 × 1080 • 10 秒",
    originalName: "sample-video-1920x1080-2mb.mkv",
    mimeType: "video/x-matroska",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/videos/mkv/sample-video-1920x1080-2mb.mkv",
    size: 1887661,
    extension: "mkv",
  },
  {
    name: "Full HD 1920x1080 (Seawater, drone view video, 30 FPS) (12 秒)",
    originalName: "1416529-hd_1920_1080_30fps.wmv",
    mimeType: "video/x-ms-wmv",
    source:
      "https://disk.sample.cat/samples/wmv/1416529-hd_1920_1080_30fps.wmv",
    extension: "wmv",
  },
  {
    name: "1280 × 720 • 10 秒",
    originalName: "sample-video-1280x720-2mb.mpeg",
    mimeType: "video/mpeg",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/videos/mpeg/sample-video-1280x720-2mb.mpeg",
    size: 2023424,
    extension: "mpeg",
  },
  {
    name: "Full HD 1920x1080 (Seawater, drone view video, 30 FPS) (12 秒)",
    originalName: "1416529-hd_1920_1080_30fps.webm",
    mimeType: "video/webm",
    source:
      "https://disk.sample.cat/samples/webm/1416529-hd_1920_1080_30fps.webm",
    extension: "webm",
  },
  {
    name: "1280 × 720 • 10 秒",
    originalName: "sample-video-1280x720-2mb.m4v",
    mimeType: "video/x-m4v",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/videos/m4v/sample-video-1280x720-2mb.m4v",
    size: 1852394,
    extension: "m4v",
  },
  {
    name: "1280 × 720 • 10 秒",
    originalName: "sample-video-1280x720-2mb.avi",
    mimeType: "video/x-msvideo",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/videos/avi/sample-video-1280x720-2mb.avi",
    size: 2025774,
    extension: "avi",
  },
  {
    name: "1280 × 720 • 10 秒",
    originalName: "sample-video-1280x720-2mb.flv",
    mimeType: "video/x-flv",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/videos/flv/sample-video-1280x720-2mb.flv",
    size: 2008800,
    extension: "flv",
  },
  {
    name: "640 × 360 • 10 秒",
    originalName: "sample-video-640x360-1mb.3gp",
    mimeType: "video/3gpp",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/videos/3gp/sample-video-640x360-1mb.3gp",
    size: 994964,
    extension: "3gp",
  },
  {
    name: "SD 640x360 (Seawater, drone view video, 30 FPS) (12 秒)",
    originalName: "1416529-sd_640_360_30fps.ogg",
    mimeType: "video/ogg",
    source: "https://disk.sample.cat/samples/ogg/1416529-sd_640_360_30fps.ogg",
    extension: "ogg",
  },
  {
    name: "sample-1MB",
    originalName: "sample-1MB.m3u8",
    mimeType: "application/x-mpegurl",
    source: "https://cdn.ai2done.com/sample-file/video/sample-1MB.m3u8",
    hls: true,
    extension: "m3u8",
  },
  {
    name: "sample-20MB",
    originalName: "sample-20MB.h264",
    mimeType: "video/h264",
    source: "https://cdn.ai2done.com/sample-file/video/sample-20MB.h264",
    extension: "h264",
  },
  {
    name: "sample-20MB",
    originalName: "sample-20MB.h265",
    mimeType: "video/h265",
    source: "https://cdn.ai2done.com/sample-file/video/sample-20MB.h265",
    extension: "h265",
  },
  {
    name: "sample-20MB",
    originalName: "sample-20MB.av1",
    mimeType: "video/av1",
    source: "https://cdn.ai2done.com/sample-file/video/sample-20MB.av1",
    extension: "av1",
  },
  {
    name: "sample-20MB",
    originalName: "sample-20MB.vp9",
    mimeType: "video/vp9",
    source: "https://cdn.ai2done.com/sample-file/video/sample-20MB.vp9",
    extension: "vp9",
  },
];
