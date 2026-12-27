import type { FileItem } from "@/types/common.ts";

export type StoryFileItem = FileItem & {
  extension: string;
};

export const audioFixtures: StoryFileItem[] = [
  {
    name: "300 秒 • 128 kbps",
    originalName: "sample-audio-5min-128kbps.mp3",
    mimeType: "audio/mpeg",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/mp3/sample-audio-5min-128kbps.mp3",
    cover:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/jpg/sample-image-640x480-100kb.jpg",
    size: 4801259,
    extension: "mp3",
  },
  {
    name: "60 秒 • AAC 192 kbps",
    originalName: "sample-audio-60s-192kbps.m4a",
    mimeType: "audio/mp4",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/m4a/sample-audio-60s-192kbps.m4a",
    size: 1460801,
    extension: "m4a",
  },
  {
    name: "60 秒 • ADTS 128 kbps",
    originalName: "sample-audio-60s-192kbps.aac",
    mimeType: "audio/aac",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/aac/sample-audio-60s-128kbps.aac",
    size: 988671,
    extension: "aac",
  },
  {
    name: "30 秒 • 16 位 44.1 kHz",
    originalName: "sample-audio-30s-16bit-44khz.wav",
    mimeType: "audio/wav",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/wav/sample-audio-30s-16bit-44khz.wav",
    size: 5292180,
    extension: "wav",
  },
  {
    name: "60 秒 • Vorbis q5",
    originalName: "sample-1MB.ogg",
    mimeType: "audio/ogg",
    source: "https://cdn.ai2done.com/sample-file/audio/sample-1MB.ogg",
    extension: "ogg",
  },
  {
    name: "30 秒 • 无损",
    originalName: "suzume_no_tojimari.flac",
    mimeType: "audio/flac",
    source: "https://disk.sample.cat/samples/flac/suzume_no_tojimari.flac",
    extension: "flac",
  },
  {
    name: "60 秒 • Opus 96 kbps",
    originalName: "sample-audio-60s-96kbps.opus",
    mimeType: "audio/opus",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/opus/sample-audio-60s-96kbps.opus",
    extension: "opus",
  },
  {
    name: "60 秒 • WMA 128 kbps",
    originalName: "sample-audio-60s.wma",
    mimeType: "audio/x-ms-wma",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/wma/sample-audio-60s.wma",
    size: 1034490,
    extension: "wma",
  },
  {
    name: "10 秒 • 16 位 44.1 kHz",
    originalName: "sample-audio-10s.aiff",
    mimeType: "audio/aiff",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/aiff/sample-audio-10s.aiff",
    size: 1764134,
    extension: "aiff",
  },
  {
    name: "sample-1MB AMR",
    originalName: "sample-1MB.amr",
    mimeType: "audio/amr",
    source: "https://cdn.ai2done.com/sample-file/audio/sample-1MB.amr",
    extension: "amr",
  },
  {
    name: "sample-1MB M4R",
    originalName: "sample-1MB.m4r",
    mimeType: "audio/x-m4r",
    source: "https://cdn.ai2done.com/sample-file/audio/sample-1MB.m4r",
    extension: "m4r",
  },
  {
    name: "sample-1MB",
    originalName: "sample-1MB.m3u8",
    mimeType: "application/x-mpegurl",
    source: "https://cdn.ai2done.com/sample-file/video/sample-1MB.m3u8",
    extension: "m3u8",
  },
  {
    name: "Video.js Demo M3u8",
    originalName: "BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    mimeType: "application/x-mpegurl",
    source:
      "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    media: {
      hls: true,
    },
    extension: "m3u8",
  },
];
