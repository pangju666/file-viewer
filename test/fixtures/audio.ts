import type { FileItem } from "@/types/common.ts";
import mp3 from "../assets/audio/suzume_no_tojimari.mp3?url";
import m4a from "../assets/audio/sample-audio-60s-192kbps.m4a?url";
import aac from "../assets/audio/sample-audio-60s-128kbps.aac?url";
import wav from "../assets/audio/suzume_no_tojimari_2.wav?url";
import ogg from "../assets/audio/suzume_no_tojimari_2.ogg?url";
import flac from "../assets/audio/suzume_no_tojimari.flac?url";
import opus from "../assets/audio/sample-audio-60s-96kbps.opus?url";
import aiff from "../assets/audio/sample-audio-10s.aiff?url";
import wma from "../assets/audio/sample-audio-60s.wma?url";
import m4r from "../assets/audio/sample-1MB.m4r?url";

/**
 * 预期在浏览器中的原生音频支持性。
 *
 * - `playable`：主流浏览器普遍可解码，用例期望进入可播放态且不报错；
 * - `unsupported`：主流浏览器普遍不支持，用例期望进入错误态并透传 error；
 * - 缺省：跨浏览器支持情况不确定，用例只记录实测结果、不断言方向。
 *
 * 标注为经验基线，可对照浏览器测试结束后输出的支持矩阵（console.log 逐行打印）按实测结果调整。
 */
export type ExpectedAudioSupport = "playable" | "unsupported";

export type AudioFixture = FileItem & {
  /** 预期原生支持性；缺省表示跨浏览器不确定，仅记录实测结果 */
  expectedSupport?: ExpectedAudioSupport;
};

export const audioFixtures: AudioFixture[] = [
  {
    name: "Suzume No Tojimari",
    originalName: "suzume_no_tojimari.mp3",
    mimeType: "audio/mpeg",
    source: mp3,
    expectedSupport: "playable",
    cover:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/jpg/sample-image-640x480-100kb.jpg",
  },
  {
    name: "sample-audio-60s-192kbps",
    originalName: "sample-audio-60s-192kbps.m4a",
    mimeType: "audio/mp4",
    source: m4a,
    size: 1460801,
    expectedSupport: "playable",
  },
  {
    name: "sample-audio-60s-128kbps",
    originalName: "sample-audio-60s-192kbps.aac",
    mimeType: "audio/aac",
    source: aac,
    size: 988671,
    expectedSupport: "playable",
  },
  {
    name: "Suzume No Tojimari",
    originalName: "suzume_no_tojimari.wav",
    mimeType: "audio/wav",
    source: wav,
    expectedSupport: "playable",
  },
  {
    name: "Suzume No Tojimari",
    originalName: "suzume_no_tojimari.ogg",
    mimeType: "audio/ogg",
    source: ogg,
  },
  {
    name: "Suzume No Tojimari",
    originalName: "suzume_no_tojimari.flac",
    mimeType: "audio/flac",
    source: flac,
  },
  {
    name: "sample-1MB",
    originalName: "sample-1MB.opus",
    mimeType: "audio/opus",
    source: opus,
  },
  {
    name: "sample-audio-60s",
    originalName: "sample-audio-60s.wma",
    mimeType: "audio/x-ms-wma",
    source: wma,
    size: 1034490,
  },
  {
    name: "sample-audio-10s",
    originalName: "sample-audio-10s.aiff",
    mimeType: "audio/aiff",
    source: aiff,
    size: 1764134,
  },
  {
    name: "sample-1MB",
    originalName: "sample-1MB.m4r",
    mimeType: "audio/x-m4r",
    source: m4r,
  },
  {
    name: "BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM",
    originalName: "BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    mimeType: "audio/mpegurl",
    source:
      "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    media: {
      hls: true,
    },
  },
];
