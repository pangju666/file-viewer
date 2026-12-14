<script setup lang="ts">
import { logEvent } from "histoire/client";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import { m3u8MimeType } from "@/utils/constants.ts";

const COVER = "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg";

// 真实可访问的音频样本，覆盖 mp3 / wav / ogg / flac 格式
const audioFixtures = [
  {
    name: "Suzume No Tojimari",
    filename: "suzume_no_tojimari.mp3",
    mimeType: "audio/mpeg",
    source: "https://disk.sample.cat/samples/mp3/suzume_no_tojimari.mp3",
    cover: COVER,
  },
  {
    name: "sample-audio-60s-192kbps",
    filename: "sample-audio-60s-192kbps.m4a",
    mimeType: "audio/mp4",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/m4a/sample-audio-60s-192kbps.m4a",
    cover: COVER,
  },
  {
    name: "sample-audio-60s-128kbps",
    filename: "sample-audio-60s-192kbps.aac",
    mimeType: "audio/aac",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/aac/sample-audio-60s-128kbps.aac",
    cover: COVER,
  },
  {
    name: "Suzume No Tojimari",
    filename: "suzume_no_tojimari.wav",
    mimeType: "audio/wav",
    source: "https://disk.sample.cat/samples/wav/suzume_no_tojimari.wav",
    cover: COVER,
  },
  {
    name: "Suzume No Tojimari",
    filename: "suzume_no_tojimari.ogg",
    mimeType: "audio/ogg",
    source: "https://disk.sample.cat/samples/ogg-audio/suzume_no_tojimari.ogg",
    cover: COVER,
  },
  {
    name: "Suzume No Tojimari",
    filename: "suzume_no_tojimari.flac",
    mimeType: "audio/flac",
    source: "https://disk.sample.cat/samples/flac/suzume_no_tojimari.flac",
    cover: COVER,
  },
  {
    name: "sample-audio-60s-96kbps",
    filename: "sample-audio-60s-96kbps.opus",
    mimeType: "audio/opus",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/audio/opus/sample-audio-60s-96kbps.opus",
    cover: COVER,
  },
  {
    name: "示例 M3U8",
    filename: "BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    mimeType: "application/x-mpegurl",
    source:
      "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    cover: COVER,
  },
];

// 无效地址，用于演示封面加载失败后的兜底图标
const brokenCover = "https://example.invalid/broken.png";

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | MediaError): void => logEvent("error", error);
</script>

<template>
  <Story title="AudioViewer 音频预览">
    <Variant
      v-for="item in audioFixtures"
      :key="item.filename"
      :title="`${item.filename} · ${item.mimeType}`"
    >
      <audio-viewer
        :src="
          item.mimeType === m3u8MimeType
            ? { url: item.source, mimeType: item.mimeType }
            : item.source
        "
        :title="item.name"
        :cover="item.cover"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="coverSize 覆盖封面尺寸">
      <audio-viewer
        :src="audioFixtures[0].source"
        :title="audioFixtures[0].name"
        :cover="audioFixtures[0].cover"
        :cover-size="320"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="封面加载失败（兜底图标）">
      <audio-viewer
        :src="audioFixtures[0].source"
        :title="audioFixtures[0].name"
        :cover="brokenCover"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="无封面（默认占位图标）">
      <audio-viewer
        :src="audioFixtures[0].source"
        :title="audioFixtures[0].name"
        @ready="onReady"
        @error="onError"
      />
    </Variant>
  </Story>
</template>
