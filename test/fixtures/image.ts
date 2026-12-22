import type { FileItem } from "@/types/common.ts";
import jpg from "../assets/image/monalisa-1200x1200.jpg?url";
import png from "../assets/image/monalisa-1200x1200.png?url";
import gif from "../assets/image/earth.gif?url";
import webp from "../assets/image/monalisa-1200x1200.webp?url";
import tiff from "../assets/image/monalisa-1200x1200.tiff?url";
import bmp from "../assets/image/sample-image-1280x720.bmp?url";
import ico from "../assets/image/sample-icon-multi-size.ico?url";
import svg from "../assets/image/hugging-face.svg?url";
import heic from "../assets/image/sample-image-1920x1080.heic?url";
import avif from "../assets/image/sample-image-1920x1080.avif?url";

/**
 * 预期在浏览器中的原生图片支持性。
 *
 * - `playable`：主流浏览器普遍可解码，用例期望进入加载成功态且不报错；
 * - `unsupported`：主流浏览器普遍不支持，用例期望进入错误态并透传 error；
 * - 缺省：跨浏览器支持情况不确定，用例只记录实测结果、不断言方向。
 *
 * 标注为经验基线，可对照浏览器测试结束后输出的支持矩阵（console.log 逐行打印）按实测结果调整。
 */
export type ExpectedImageSupport = "playable" | "unsupported";

export type ImageFixture = FileItem & {
  /** 预期原生支持性；缺省表示跨浏览器不确定，仅记录实测结果 */
  expectedSupport?: ExpectedImageSupport;
};

export const imageFixtures: ImageFixture[] = [
  {
    name: "Monalisa 1200x1200",
    originalName: "monalisa-1200x1200.jpg",
    mimeType: "image/jpeg",
    source: jpg,
    expectedSupport: "playable",
  },
  {
    name: "Monalisa 1200x1200",
    originalName: "monalisa-1200x1200.png",
    mimeType: "image/png",
    source: png,
    expectedSupport: "playable",
  },
  {
    name: "Animated Earth",
    originalName: "earth.gif",
    mimeType: "image/gif",
    source: gif,
    expectedSupport: "playable",
  },
  {
    name: "Monalisa 1200x1200",
    originalName: "monalisa-1200x1200.webp",
    mimeType: "image/webp",
    source: webp,
  },
  {
    name: "Monalisa 1200x1200",
    originalName: "monalisa-1200x1200.tiff",
    mimeType: "image/tiff",
    source: tiff,
  },
  {
    name: "sample-image-1280x720",
    originalName: "sample-image-1280x720.bmp",
    mimeType: "image/bmp",
    source: bmp,
    size: 2764854,
  },
  {
    name: "sample-icon-multi-size",
    originalName: "sample-icon-multi-size.ico",
    mimeType: "image/x-icon",
    source: ico,
    size: 17914,
  },
  {
    name: "Hugging Face",
    originalName: "hugging-face.svg",
    mimeType: "image/svg+xml",
    source: svg,
  },
  {
    name: "sample-image-1920x1080",
    originalName: "sample-image-1920x1080.heic",
    mimeType: "image/heic",
    source: heic,
    size: 1223095,
  },
  {
    name: "sample-image-1920x1080",
    originalName: "sample-image-1920x1080.avif",
    mimeType: "image/avif",
    source: avif,
    size: 331875,
  },
  {
    name: "Sphre Demo",
    originalName: "sphere.jpg",
    mimeType: "image/jpeg",
    source: "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg",
    sphere: true,
  },
];
