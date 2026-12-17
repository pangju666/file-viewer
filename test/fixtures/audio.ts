import type { FileItem } from "@/types/common.ts";

export const audioFixtures: FileItem[] = [
  {
    name: "Suzume No Tojimari",
    originalName: "suzume_no_tojimari.mp3",
    mimeType: "audio/mpeg",
    source: "https://disk.sample.cat/samples/mp3/suzume_no_tojimari.mp3",
    cover:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/jpg/sample-image-640x480-100kb.jpg",
  },
  {
    name: "sample-audio-60s-192kbps",
    originalName: "sample-audio-60s-192kbps.m4a",
    mimeType: "audio/mp4",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/m4a/sample-audio-60s-192kbps.m4a",
    size: 1460801,
  },
  {
    name: "sample-audio-60s-128kbps",
    originalName: "sample-audio-60s-192kbps.aac",
    mimeType: "audio/aac",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/aac/sample-audio-60s-128kbps.aac",
    size: 988671,
  },
  {
    name: "Suzume No Tojimari",
    originalName: "suzume_no_tojimari.wav",
    mimeType: "audio/wav",
    source: "https://disk.sample.cat/samples/wav/suzume_no_tojimari.wav",
  },
  {
    name: "Suzume No Tojimari",
    originalName: "suzume_no_tojimari.ogg",
    mimeType: "audio/ogg",
    source: "https://disk.sample.cat/samples/ogg-audio/suzume_no_tojimari.ogg",
  },
  {
    name: "Suzume No Tojimari",
    originalName: "suzume_no_tojimari.flac",
    mimeType: "audio/flac",
    source: "https://disk.sample.cat/samples/flac/suzume_no_tojimari.flac",
  },
  {
    name: "sample-audio-60s-96kbps",
    originalName: "sample-audio-60s-96kbps.opus",
    mimeType: "audio/opus",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/opus/sample-audio-60s-96kbps.opus",
    size: 1039703,
  },
  {
    name: "sample-audio-60s",
    originalName: "sample-audio-60s.wma",
    mimeType: "audio/x-ms-wma",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/wma/sample-audio-60s.wma",
    size: 1034490,
  },
  {
    name: "sample-audio-10s",
    originalName: "sample-audio-10s.aiff",
    mimeType: "audio/aiff",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/aiff/sample-audio-10s.aiff",
    size: 1764134,
  },
  {
    name: "示例 M3U8",
    originalName: "BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    mimeType: "application/x-mpegurl",
    source:
      "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
  },
] as const;
