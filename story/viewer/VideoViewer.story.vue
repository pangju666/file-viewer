<script setup lang="ts">
import { logEvent } from "histoire/client";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import { videoFixtures } from "../fixtures/video.ts";
import type { FileItem, VideoViewerSource } from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenVideo: string = "https://example.invalid/broken.mp4";

const first = videoFixtures[2];
const posterItem = videoFixtures[1];
const subtitleItem = videoFixtures[3];
const subtitle = Array.isArray(subtitleItem.subtitles)
  ? subtitleItem.subtitles[0]
  : subtitleItem.subtitles;

const toVideoSource = (item: FileItem): VideoViewerSource => ({
  url: item.source as string,
  title: item.name,
  poster: item.cover,
  hls: item.hls,
  subtitles: item.subtitles,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | MediaError): void => logEvent("error", error);
</script>

<template>
  <Story title="VideoViewer 视频预览" :layout="{ type: 'single' }">
    <Variant
      v-for="(item, i) in videoFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1} 格式：${item.extension} 类型：${item.mimeType}`"
    >
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="toVideoSource(item)"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="封面海报（poster）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="toVideoSource(posterItem)"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="字幕轨道（subtitles）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="{
            url: subtitleItem.source as string,
            title: subtitleItem.name,
            subtitles: subtitle,
          }"
          crossorigin="anonymous"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="隐藏封面（showPoster=false）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="toVideoSource(posterItem)"
          :show-poster="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="隐藏标题（showTitle=false）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="toVideoSource(first)"
          :show-title="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="自动播放（autoplay）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="toVideoSource(first)"
          :autoplay="true"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="循环 + 静音（loop / muted）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="toVideoSource(first)"
          :loop="true"
          :muted="true"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="预加载策略（preload=none）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="toVideoSource(first)"
          preload="none"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="播放器尺寸（width / height）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="toVideoSource(posterItem)"
          :width="640"
          :height="360"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="播放器语言（lang=en）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="toVideoSource(first)"
          lang="en"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer :source="brokenVideo" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div class="pangju-wh-100" style="height: 420px">
        <video-viewer
          :source="''"
          @ready="onReady"
          @error="onError"
          @empty-source="logEvent('empty-source')"
        />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# VideoViewer 视频预览

基于原生 `<video>` 的视频播放组件；普通视频直接由原生播放器播放，HLS 流媒体由 `@videojs/html` 播放器承载，模块加载失败时回退原生视频。支持封面海报、标题、字幕轨道、播放状态与加载错误事件透传。

## 基本用法

```vue
<video-viewer
  :source="{
    url: 'https://example.com/video.mp4',
    title: '视频标题',
    poster: 'https://example.com/poster.jpg',
  }"
  @ready="onReady"
  @error="onError"
/>

<audio-viewer
  source="https://example.com/video.mp4"
  @ready="onReady"
  @error="onError"
/>
```

## 来源 `source`

类型为地址字符串，或视频来源对象 `VideoViewerSource`。

| 字段        | 类型                                                             | 说明                                                                                                                                                                                  |
| ----------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`       | `string`                                                         | 视频资源地址                                                                                                                                                                          |
| `title`     | `string`                                                         | 视频标题，展示在播放器标题区；缺省时不展示标题                                                                                                                                        |
| `poster`    | `string`                                                         | 封面海报地址；缺省时不展示海报                                                                                                                                                        |
| `hls`       | `boolean \| { streamType?: "on-demand" \| "live" \| "unknown" }` | HLS 流媒体配置：`true` 启用 HLS 播放器；对象可通过 `streamType` 指定流媒体类型（点播 / 直播 / 未知）；缺省走原生播放器。是否启用 HLS 仅依据该字段判定，不按 MIME 类型或扩展名自动推断 |
| `subtitles` | `VideoSubtitleTrack \| VideoSubtitleTrack[]`                     | 字幕轨道（单条或多条），透传给 `<track>` 元素；缺省不渲染字幕                                                                                                                         |

## 字幕轨道 `VideoSubtitleTrack`

| 字段      | 类型                                                                      | 说明                                                                           |
| --------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `src`     | `string`                                                                  | 字幕文件地址                                                                   |
| `kind`    | `"subtitles" \| "captions" \| "descriptions" \| "chapters" \| "metadata"` | 轨道用途类型；缺省为 `subtitles`                                               |
| `srclang` | `string`                                                                  | 字幕语言（BCP 47 语言标签）；缺省时按 `trackDefaultLang` 兜底                  |
| `label`   | `string`                                                                  | 展示给用户的轨道标题                                                           |
| `default` | `boolean`                                                                 | 是否作为默认轨道；单条字幕未显式标记时，按 `defaultTrack` 决定是否作为默认轨道 |

## Props

| 属性               | 类型                                     | 默认值        | 说明                                                               |
| ------------------ | ---------------------------------------- | ------------- | ------------------------------------------------------------------ |
| `source`           | `string \| VideoViewerSource`            | —             | 视频来源：地址字符串或来源对象                                     |
| `lang`             | `string`                                 | `"zh"`        | 播放器界面语言（BCP 47 语言标签）                                  |
| `trackDefaultLang` | `string`                                 | `"zh"`        | 字幕轨道缺省语言，无 `srclang` 且 `kind` 为空或 `subtitles` 时兜底 |
| `defaultTrack`     | `boolean`                                | `true`        | 单条字幕未显式标记 `default` 时，是否作为默认轨道                  |
| `autoplay`         | `boolean`                                | `false`       | 原生属性：是否自动播放                                             |
| `preload`          | `"none" \| "metadata" \| "auto"`         | `"metadata"`  | 原生属性：浏览器预加载策略                                         |
| `loop`             | `boolean`                                | `false`       | 原生属性：是否循环播放                                             |
| `muted`            | `boolean`                                | `false`       | 原生属性：是否静音                                                 |
| `crossorigin`      | `"anonymous" \| "use-credentials" \| ""` | `"anonymous"` | 原生属性：跨域请求方式                                             |
| `width`            | `number \| string`                       | 无            | 原生属性：播放器宽度（px 或合法 CSS 长度）                         |
| `height`           | `number \| string`                       | 无            | 原生属性：播放器高度（px 或合法 CSS 长度）                         |
| `showPoster`       | `boolean`                                | `true`        | 是否显示封面海报                                                   |
| `showTitle`        | `boolean`                                | `true`        | 是否显示标题                                                       |

## 事件

| 事件                 | 载荷                                    | 说明                                                      |
| -------------------- | --------------------------------------- | --------------------------------------------------------- |
| `ready`              | —                                       | 视频进入可播放状态（`canplay`）后发出，同一来源仅触发一次 |
| `error`              | `MediaError`                            | 加载或解码失败，透传原生媒体错误对象                      |
| `empty-source`       | —                                       | 来源为空，未进入加载流程                                  |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | 播放器依赖模块加载失败，`moduleName` 为模块标识           |
</docs>
