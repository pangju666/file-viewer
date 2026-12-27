import type { FileItem } from "@/types/common.ts";
import mov from "../assets/video/1416529-hd_1280_720_30fps.mov?url";
import mp4 from "../assets/video/1416529-hd_1280_720_30fps.mp4?url";
import mkv from "../assets/video/sample-video-1920x1080-2mb.mkv?url";
import wmv from "../assets/video/1416529-uhd_2560_1440_30fps.wmv?url";
import mpeg from "../assets/video/sample-video-1280x720-2mb.mpeg?url";
import webm from "../assets/video/1416529-sd_960_540_30fps.webm?url";
import m4v from "../assets/video/sample-video-1280x720-2mb.m4v?url";
import avi from "../assets/video/sample-video-1280x720-2mb.avi?url";
import flv from "../assets/video/sample-video-1280x720-2mb.flv?url";
import pg3 from "../assets/video/sample-video-640x360-1mb.3gp?url";
import ogg from "../assets/video/1416529-sd_640_360_30fps.ogg?url";

/**
 * 预期在浏览器中的原生视频支持性。
 *
 * - `playable`：主流浏览器普遍可解码，用例期望进入可播放态且不报错；
 * - `unsupported`：主流浏览器普遍不支持，用例期望进入错误态并透传 error；
 * - 缺省：跨浏览器支持情况不确定，用例只记录实测结果、不断言方向。
 *
 * 标注为经验基线，可对照浏览器测试结束后输出的支持矩阵（console.log 逐行打印）按实测结果调整。
 */
export type ExpectedVideoSupport = "playable" | "unsupported";

export type VideoFixture = FileItem & {
  /** 预期原生支持性；缺省表示跨浏览器不确定，仅记录实测结果 */
  expectedSupport?: ExpectedVideoSupport;
};

export const videoFixtures: VideoFixture[] = [
  {
    name: "sample-10MB",
    originalName: "sample-10MB.ts",
    mimeType: "video/mp2t",
    source: "https://cdn.ai2done.com/sample-file/video/sample-10MB.ts",
  },
  {
    name: "HD 1280x720 (Seawater, drone view video, 30 FPS)",
    originalName: "1416529-hd_1280_720_30fps.mov",
    mimeType: "video/quicktime",
    source: mov,
    cover:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/jpg/sample-image-640x480-100kb.jpg",
  },
  {
    name: "HD 1280x720 (Seawater, drone view video, 30 FPS)",
    originalName: "1416529-hd_1280_720_30fps.mp4",
    mimeType: "video/mp4",
    source: mp4,
    expectedSupport: "playable",
  },
  {
    name: "sample-video-1920x1080-2mb",
    originalName: "sample-video-1920x1080-2mb.mkv",
    mimeType: "video/x-matroska",
    source: mkv,
    size: 1887661,
  },
  {
    name: "UHD 2560x1440 (Seawater, drone view video, 30 FPS)",
    originalName: "1416529-uhd_2560_1440_30fps.wmv",
    mimeType: "video/x-ms-wmv",
    source: wmv,
  },
  {
    name: "sample-video-1280x720-2mb",
    originalName: "sample-video-1280x720-2mb.mpeg",
    mimeType: "video/mpeg",
    source: mpeg,
    size: 2023424,
  },
  {
    name: "SD 960x540 (Seawater, drone view video, 30 FPS)",
    originalName: "1416529-sd_960_540_30fps.webm",
    mimeType: "video/webm",
    source: webm,
    expectedSupport: "playable",
  },
  {
    name: "sample-video-1280x720-2mb",
    originalName: "sample-video-1280x720-2mb.m4v",
    mimeType: "video/x-m4v",
    source: m4v,
    size: 1852394,
  },
  {
    name: "sample-video-1280x720-2mb",
    originalName: "sample-video-1280x720-2mb.avi",
    mimeType: "video/x-msvideo",
    source: avi,
    size: 2025774,
  },
  {
    name: "sample-video-1280x720-2mb",
    originalName: "sample-video-1280x720-2mb.flv",
    mimeType: "video/x-flv",
    source: flv,
    size: 2008800,
  },
  {
    name: "sample-video-640x360-1mb",
    originalName: "sample-video-640x360-1mb.3gp",
    mimeType: "video/3gpp",
    source: pg3,
    size: 994964,
  },
  {
    name: "SD 640x360 (Seawater, drone view video, 30 FPS)",
    originalName: "1416529-sd_640_360_30fps.ogg",
    mimeType: "video/ogg",
    source: ogg,
  },
  {
    name: "sample-1MB",
    originalName: "sample-1MB.m3u8",
    mimeType: "application/x-mpegurl",
    source: "https://cdn.ai2done.com/sample-file/video/sample-1MB.m3u8",
  },
  {
    name: "sample-1MB",
    originalName: "sample-1MB.m3u8",
    mimeType: "application/x-mpegurl",
    source:
      "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    media: {
      hls: true,
    },
  },
];
