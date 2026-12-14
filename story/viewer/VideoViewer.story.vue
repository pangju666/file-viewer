<script lang="ts" setup>
import { logEvent } from "histoire/client";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import { m3u8MimeType } from "@/utils/constants.ts";

// 真实可播样本，与 test/viewer/video-viewer.test.ts 里的 videoFixtures 保持一致
const videoFixtures = [
  {
    name: "Full HD 1920x1080 (Seawater, drone view video, 30 FPS)",
    filename: "1416529-hd_1920_1080_30fps.mov",
    mimeType: "video/quicktime",
    source:
      "https://disk.sample.cat/samples/mov/1416529-hd_1920_1080_30fps.mov",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
  {
    name: "Full HD 1920x1080 (Seawater, drone view video, 30 FPS)",
    filename: "1416529-hd_1920_1080_30fps.mp4",
    mimeType: "video/mp4",
    source:
      "https://disk.sample.cat/samples/mp4/1416529-hd_1920_1080_30fps.mp4",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
  {
    name: "Full HD 1920x1080 (Seawater, drone view video, 30 FPS)",
    filename: "1416529-hd_1920_1080_30fps.ogg",
    mimeType: "video/ogg",
    source:
      "https://disk.sample.cat/samples/ogg/1416529-hd_1920_1080_30fps.ogg",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
  {
    name: "Full HD 1920x1080 (Seawater, drone view video, 30 FPS)",
    filename: "1416529-hd_1920_1080_30fps.wmv",
    mimeType: "video/x-ms-wmv",
    source:
      "https://disk.sample.cat/samples/wmv/1416529-hd_1920_1080_30fps.wmv",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
  {
    name: "Full HD 1920x1080 (Seawater, drone view video, 30 FPS)",
    filename: "1416529-hd_1920_1080_30fps.webm",
    mimeType: "video/webm",
    source:
      "https://disk.sample.cat/samples/webm/1416529-hd_1920_1080_30fps.webm",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
  {
    name: "示例 M3U8",
    filename: "BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    mimeType: "application/x-mpegurl",
    source:
      "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM.m3u8",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
];

// 与 test/viewer/video-viewer.test.ts 里的 VTT 保持一致
const VTT = "https://vjs.zencdn.net/v/oceans.vtt";

// 无效地址，用于演示 error 分支
const brokenVideo = "https://example.invalid/broken.mp4";

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | MediaError): void => logEvent("error", error);
</script>

<template>
  <Story title="VideoViewer 视频预览">
    <Variant
      v-for="item in videoFixtures"
      :key="item.filename"
      :title="`${item.filename} · ${item.mimeType}`"
    >
      <div style="height: 420px">
        <video-viewer
          class="pangju-wh-100"
          :src="
            item.mimeType === m3u8MimeType
              ? { url: item.source, mimeType: item.mimeType }
              : item.source
          "
          :width="500"
          :height="500"
          :poster="item.poster"
          :title="item.name"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="空地址（error 事件）">
      <div style="height: 420px">
        <video-viewer
          class="pangju-wh-100"
          src=""
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div style="height: 420px">
        <video-viewer
          class="pangju-wh-100"
          :src="brokenVideo"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="自动播放（autoplay）">
      <div style="height: 420px">
        <video-viewer
          class="pangju-wh-100"
          :src="videoFixtures[0].source"
          :autoplay="true"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="字幕（captions，默认开启）">
      <div style="height: 420px">
        <video-viewer
          class="pangju-wh-100"
          :src="videoFixtures[1].source"
          :poster="videoFixtures[1].poster"
          crossorigin="anonymous"
          :subtitles="{
            src: VTT,
            kind: 'captions',
            srclang: 'en',
            label: 'English',
            default: true,
          }"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="播放属性（preload / width）">
      <div style="height: 420px">
        <video-viewer
          class="pangju-wh-100"
          :src="videoFixtures[1].source"
          :poster="videoFixtures[1].poster"
          preload="metadata"
          :width="640"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="标题（content-title）">
      <div style="height: 420px">
        <video-viewer
          class="pangju-wh-100"
          :src="videoFixtures[0].source"
          :poster="videoFixtures[0].poster"
          :title="videoFixtures[0].name"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="播放器语言（language）">
      <div style="height: 420px">
        <video-viewer
          class="pangju-wh-100"
          :src="videoFixtures[0].source"
          :poster="videoFixtures[0].poster"
          language="en"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>
  </Story>
</template>
