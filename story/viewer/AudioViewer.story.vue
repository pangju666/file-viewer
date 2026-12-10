<script setup lang="ts">
import { logEvent } from "histoire/client";
import AudioViewer from "@/components/viewer/AudioViewer.vue";

const audioSrc = "https://disk.sample.cat/samples/wav/suzume_no_tojimari.wav";
const title = "Suzume No Tojimari";
// 无效地址，用于演示封面加载失败后的兜底图标
const brokenCover = "https://example.invalid/broken.png";

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | MediaError): void => logEvent("error", error);
</script>

<template>
  <Story title="AudioViewer 音频预览">
    <Variant title="音频文件预览">
      <audio-viewer
        :src="audioSrc"
        :title="title"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="coverSize 覆盖 coverHeight">
      <audio-viewer
        :src="audioSrc"
        :title="title"
        :cover-height="120"
        :cover-size="320"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="封面加载失败（兜底图标）">
      <audio-viewer
        :src="audioSrc"
        :title="title"
        :cover="brokenCover"
        @ready="onReady"
        @error="onError"
      />
    </Variant>
  </Story>
</template>
