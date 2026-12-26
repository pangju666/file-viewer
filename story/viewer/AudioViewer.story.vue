<script setup lang="ts">
import { logEvent } from "histoire/client";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import { audioFixtures } from "../fixtures/audio.ts";
import type { AudioViewerSource, FileItem } from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenAudio: string = "https://example.invalid/broken.mp3";

// 无效封面地址，用于演示封面加载失败后的兜底图标
const brokenCover: string = "https://example.invalid/broken.png";

const first = audioFixtures[0];

const toAudioSource = (item: FileItem): AudioViewerSource => ({
  url: item.source as string,
  title: item.name,
  cover: item.cover,
  hls: item.hls,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | MediaError): void => logEvent("error", error);
</script>

<template>
  <Story title="AudioViewer 音频预览" :layout="{ type: 'single' }">
    <Variant
      v-for="(item, i) in audioFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1} 格式：${item.extension} 类型：${item.mimeType}`"
    >
      <audio-viewer
        :source="
          {
            url: item.source as string,
            title: item.name,
            cover: item.cover,
            hls: item.hls,
          } as AudioViewerSource
        "
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="coverSize 覆盖封面尺寸">
      <audio-viewer
        :source="toAudioSource(first)"
        :cover-size="320"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="coverObjectFit 封面填充方式（contain）">
      <audio-viewer
        :source="toAudioSource(first)"
        cover-object-fit="contain"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="封面加载失败（兜底图标）">
      <audio-viewer
        :source="{ ...toAudioSource(first), cover: brokenCover }"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="封面加载失败（兜底图片 coverFallbackSrc）">
      <audio-viewer
        :source="{ ...toAudioSource(first), cover: brokenCover }"
        :cover-fallback-src="first.cover"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="无封面（默认占位图标）">
      <audio-viewer
        :source="{ url: first.source as string, title: first.name }"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="隐藏封面">
      <audio-viewer
        :source="toAudioSource(first)"
        :show-cover="false"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="隐藏标题">
      <audio-viewer
        :source="toAudioSource(first)"
        :show-title="false"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="自动播放（autoplay）">
      <audio-viewer
        :source="{ url: first.source as string, title: first.name }"
        :autoplay="true"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="循环 + 静音（loop / muted）">
      <audio-viewer
        :source="{ url: first.source as string, title: first.name }"
        :loop="true"
        :muted="true"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="预加载策略（preload=none）">
      <audio-viewer
        :source="{ url: first.source as string, title: first.name }"
        preload="none"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="播放器语言（lang=en）">
      <audio-viewer
        :source="{ url: first.source as string, title: first.name }"
        lang="en"
        @ready="onReady"
        @error="onError"
      />
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <audio-viewer :source="brokenAudio" @ready="onReady" @error="onError" />
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <audio-viewer
        :source="''"
        @ready="onReady"
        @error="onError"
        @empty-source="logEvent('empty-source')"
      />
    </Variant>
  </Story>
</template>

<docs lang="md">
# AudioViewer 音频预览

基于原生 `<audio>` 的音频播放组件；普通音频直接由原生播放器播放，HLS 流媒体由 `@videojs/html` 播放器承载，模块加载失败时回退原生音频。支持封面、标题、播放状态与加载错误事件透传。

## 基本用法

```vue
<audio-viewer
  :source="{
    url: 'https://example.com/song.mp3',
    title: '歌曲标题',
    cover: 'https://example.com/cover.jpg',
  }"
  @ready="onReady"
  @error="onError"
/>

<audio-viewer
  source="https://example.com/song.mp3"
  @ready="onReady"
  @error="onError"
/>
```

## 来源 `source`

类型为地址字符串，或音频来源对象 `AudioViewerSource`。

| 字段    | 类型                                                             | 说明                                                                                                                                                                                  |
| ------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`   | `string`                                                         | 音频资源地址                                                                                                                                                                          |
| `title` | `string`                                                         | 音频标题，展示在播放器标题区；缺省时不展示标题                                                                                                                                        |
| `cover` | `string`                                                         | 封面图地址；缺省时使用占位图标                                                                                                                                                        |
| `hls`   | `boolean \| { streamType?: "on-demand" \| "live" \| "unknown" }` | HLS 流媒体配置：`true` 启用 HLS 播放器；对象可通过 `streamType` 指定流媒体类型（点播 / 直播 / 未知）；缺省走原生播放器。是否启用 HLS 仅依据该字段判定，不按 MIME 类型或扩展名自动推断 |

## Props

| 属性                   | 类型                                                       | 默认值        | 说明                              |
| ---------------------- | ---------------------------------------------------------- | ------------- | --------------------------------- |
| `source`               | `string \| AudioViewerSource`                              | —             | 音频来源：地址字符串或来源对象    |
| `showCover`            | `boolean`                                                  | `true`        | 是否显示封面                      |
| `showTitle`            | `boolean`                                                  | `true`        | 是否显示标题                      |
| `coverSize`            | `number`                                                   | `180`         | 封面正方形边长（单位 px）         |
| `coverObjectFit`       | `"fill" \| "contain" \| "cover" \| "none" \| "scale-down"` | `"cover"`     | 封面图片填充方式                  |
| `coverFallbackSrc`     | `string`                                                   | 无            | 封面加载失败时的兜底图片地址      |
| `coverFallbackIcon`    | `Component`                                                | `MusicalNote` | 封面无图或兜底时展示的图标组件    |
| `coverPlaceholderIcon` | `Component`                                                | `MusicalNote` | 封面加载中的占位图标组件          |
| `lang`                 | `string`                                                   | `"zh"`        | 播放器界面语言（BCP 47 语言标签） |
| `preload`              | `"metadata" \| "auto" \| "none"`                           | `"metadata"`  | 原生属性：浏览器预加载策略        |
| `autoplay`             | `boolean`                                                  | `false`       | 原生属性：是否自动播放            |
| `loop`                 | `boolean`                                                  | `false`       | 原生属性：是否循环播放            |
| `muted`                | `boolean`                                                  | `false`       | 原生属性：是否静音                |
| `crossorigin`          | `"anonymous" \| "use-credentials" \| ""`                   | `"anonymous"` | 原生属性：跨域请求方式            |

## 事件

| 事件                 | 载荷                                    | 说明                                                      |
| -------------------- | --------------------------------------- | --------------------------------------------------------- |
| `ready`              | —                                       | 音频进入可播放状态（`canplay`）后发出，同一来源仅触发一次 |
| `error`              | `MediaError`                            | 加载或解码失败，透传原生媒体错误对象                      |
| `empty-source`       | —                                       | 来源为空，未进入加载流程                                  |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | 播放器依赖模块加载失败，`moduleName` 为模块标识           |
</docs>
