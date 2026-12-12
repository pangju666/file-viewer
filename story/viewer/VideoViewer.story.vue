<script lang="ts" setup>
import { logEvent } from "histoire/client";
import VideoViewer from "@/components/viewer/VideoViewer.vue";

// 真实可播样本，与 test/viewer/video-viewer.test.ts 里的 videoFixtures 保持一致
const videoFixtures = [
  {
    name: "Mux Demo",
    filename: "highest.mp4",
    mimeType: "video/mp4",
    source:
      "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM/highest.mp4",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
  {
    name: "Oceans",
    filename: "oceans.mp4",
    mimeType: "video/mp4",
    source: "https://vjs.zencdn.net/v/oceans.mp4",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
  {
    name: "Sintel Trailer",
    filename: "trailer.mp4",
    mimeType: "video/mp4",
    source: "https://media.w3.org/2010/05/sintel/trailer.mp4",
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
      :title="`${item.name}（${item.filename}）`"
    >
      <div style="height: 420px">
        <video-viewer
          :src="item.source"
          :poster="item.poster"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="对象地址（UrlWithMimeType）">
      <div style="height: 420px">
        <video-viewer
          :src="videoFixtures[0].source"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="空地址（error 事件）">
      <div style="height: 420px">
        <video-viewer src="" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div style="height: 420px">
        <video-viewer :src="brokenVideo" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="自动播放（autoplay）">
      <div style="height: 420px">
        <video-viewer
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
          :src="videoFixtures[1].source"
          :poster="videoFixtures[1].poster"
          preload="metadata"
          :width="640"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="播放器语言（language）">
      <div style="height: 420px">
        <video-viewer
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
