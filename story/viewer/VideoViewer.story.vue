<script setup lang="ts">
import { logEvent } from "histoire/client";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import { videoFixtures } from "../fixtures/video.ts";
import type { VideoViewerSource } from "@/types/common.ts";
import type { StoryFileItem } from "../fixtures/audio.ts";

// 无效地址，用于演示 error 分支
const brokenVideo: string = "https://example.invalid/broken.mp4";

const first = videoFixtures[2];
const posterItem = videoFixtures[1];
const subtitleItem = videoFixtures[3];
const subtitle = Array.isArray(subtitleItem?.media?.subtitles)
  ? subtitleItem?.media?.subtitles[0]
  : subtitleItem?.media?.subtitles;

const toVideoSource = (item: StoryFileItem): VideoViewerSource => ({
  url: item.source as string,
  title: item.name,
  poster: item.cover,
  hls: item?.media?.hls,
  subtitles: item?.media?.subtitles,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | MediaError): void => logEvent("error", error);
</script>

<template>
  <Story
    title="VideoViewer 视频预览"
    :layout="{ type: 'single' }"
    group="media"
  >
    <Variant
      v-for="item in videoFixtures"
      :key="item.originalName"
      :title="item.name"
    >
      <div>
        <video-viewer
          :source="toVideoSource(item)"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="封面海报（poster）">
      <div>
        <video-viewer
          :source="toVideoSource(posterItem)"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="字幕轨道（subtitles）">
      <div>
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
      <div>
        <video-viewer
          :source="toVideoSource(posterItem)"
          :show-poster="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="隐藏标题（showTitle=false）">
      <div>
        <video-viewer
          :source="toVideoSource(first)"
          :show-title="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="自动播放（autoplay）">
      <div>
        <video-viewer
          :source="toVideoSource(first)"
          :autoplay="true"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="循环 + 静音（loop / muted）">
      <div>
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
      <div>
        <video-viewer
          :source="toVideoSource(first)"
          preload="none"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="播放器尺寸（width / height）">
      <div>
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
      <div>
        <video-viewer
          :source="toVideoSource(first)"
          lang="en"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div>
        <video-viewer :source="brokenVideo" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div>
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

基于原生 `<video>` 的视频播放组件。`@videojs/html` 播放器框架加载成功后，普通视频在其播放器外壳内通过原生 `<video>` 播放，source 配置了 `hls` 的流媒体由 `@videojs/html/media/hls-video` 承载；框架模块加载失败时回退为独立的原生 `<video>`。组件未显式设置宽高时，展示区域按视频尺寸自适应。支持封面海报、标题与字幕轨道，对外派发就绪、加载/解码失败、空来源与模块加载失败事件。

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

<video-viewer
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

## Events

| 事件                 | 载荷                                    | 说明                                                      |
| -------------------- | --------------------------------------- | --------------------------------------------------------- |
| `ready`              | —                                       | 视频进入可播放状态（`canplay`）后发出，同一来源仅触发一次 |
| `error`              | `MediaError`                            | 加载或解码失败，透传原生媒体错误对象                      |
| `empty-source`       | —                                       | 来源为空，未进入加载流程                                  |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | `@videojs/html` 模块加载失败，`moduleName` 为模块标识     |

## 格式支持

下表为未启用 HLS、由原生 `<video>` 直接解码时的浏览器支持情况；`✓` 支持、`△` 部分支持、`✗` 不支持、`—` 未测试。

| 格式                           | Chrome | Firefox | Safari |
| ------------------------------ | ------ | ------- | ------ |
| `ts`                           | ✗      | ✗       | —      |
| `wmv`                          | ✗      | ✗       | —      |
| `mpeg`                         | ✗      | ✗       | —      |
| `avi`                          | ✗      | ✗       | —      |
| `flv`                          | ✗      | ✗       | —      |
| `ogg`                          | ✗      | ✗       | —      |
| `m3u8` / `m3u`（静态点播切片） | ✓      | ✗       | —      |
| `3gp`                          | △      | △       | —      |
| `mp4`                          | ✓      | ✓       | —      |
| `mp4v`                         | ✓      | ✓       | —      |
| `m4v`                          | ✓      | ✓       | —      |
| `webm`                         | ✓      | ✓       | —      |
| `mkv`                          | ✓      | ✓       | —      |
| `mov`                          | ✓      | ✓       | —      |
| `qt`                           | ✓      | ✓       | —      |

- Safari 未做实测，表中 Safari 列均为未测试，实际支持情况以目标环境为准。
- `ts` / `wmv` / `mpeg` / `avi` / `flv` / `ogg` 不在组件支持扩展名清单内，`FilePreview` 不会分流到 `VideoViewer`。
- `3gp` 仅可解码其中的音频流，可播放声音但无视频画面；同样不在组件支持扩展名清单内，`FilePreview` 不会分流到 `VideoViewer`。
- HLS 需在 source 对象中设置 `hls`（`true` 或配置对象）；纯字符串地址即使为标准 HLS 也走原生 `<video>`，不会启用播放器。
- 标准 HLS（master playlist）流经 `hls` 配置启用后由 `@videojs/html/media/hls-video` 播放器承载；静态点播切片列表（非 master playlist）在 Firefox 下即使配置 `hls` 仍无法播放。

静态点播切片列表（非 master playlist）指向单个 `.ts` 分片，例如：

```
#EXTM3U
#EXT-X-VERSION:3
#EXT-X-TARGETDURATION:5
#EXT-X-MEDIA-SEQUENCE:0
#EXTINF:5.000000,
sample-1MB-000.ts
#EXT-X-ENDLIST
```

标准 HLS 流为 master playlist，包含 `#EXT-X-MEDIA` / `#EXT-X-STREAM-INF` 标签并指向多码率子播放列表，需在 source 对象中配置 `hls` 后由播放器承载，例如：

```
#EXTM3U
#EXT-X-VERSION:5
#EXT-X-INDEPENDENT-SEGMENTS

#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio-hi-0",NAME="Default",CHANNELS="2",AUTOSELECT=YES,DEFAULT=YES,LANGUAGE="und",URI="https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/OFkryqc401g53WhKij62sPNwodVhVASUVOH5uPZzFjx3oeudd9AEoC2IgrZ02bkMe9YJx02KIqlyqbEvFEitBVn2YQ4X26Q8FPrd55vY02flZaU/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfNzU3YmUwZmFjOGJkZDBiMGY5M2UxYmE0ZWFiM2FhMTc3N2RiOTAxYzdjMWFmNGNjNDYwOTU3Y2MxMDFkMDE2Mw=="
#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio-med-0",NAME="Default",CHANNELS="2",AUTOSELECT=YES,DEFAULT=YES,LANGUAGE="und",URI="https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/AEDwsJTzqJtQ00S02Yc5t6lUpauHEiayCzKSpbcWWyJC64lL1cXdrA02iyW8hI7IxxSEGmdUAjs5AvFhxdFOyXsI9zRmtMw00F00W201AI7CxuDbkRWuEA02bN2aw/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfMjQ0MzE4ZWY0MzY0MWViNTNlNzU3MDM4ZmM5MTA5NjY0YWVkNTczZGQ4NTM5NjIwNzRiNGQzNGEwYmJiNzMxMA=="
#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio-lo-0",NAME="Default",CHANNELS="2",AUTOSELECT=YES,DEFAULT=YES,LANGUAGE="und",URI="https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/ZuJG1ChEpp8aDi3M4QkeRe02FoLBwcxt02G2xVy01aYVR1BOGFdCpalIAScuVpnhhTeLJD0102LP4baAnJ18rpOXjDKyvjLmqgU5x7R8cMzNDjKY/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfNjMwYWNmNzg2MjBiMzhkMzBkMzIwNzI4NzE1NmRkMjYyYWU0NzFmYzIzZDAxNjkwNzc5MWI5M2E0NGY1N2UwNw=="
#EXT-X-STREAM-INF:BANDWIDTH=2836900,AVERAGE-BANDWIDTH=2836900,CODECS="mp4a.40.2,avc1.640020",AUDIO="audio-med-0",RESOLUTION=960x540,CLOSED-CAPTIONS=NONE
https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/TlgoiXrqfeeHVGYMroBKlvJHsghb02rwq8Lys4TgSGs1FW816DCfafN1Hq3YCLymVI9Ns1Fa88B6DQTLtHeKxuvjecToBN02AUJdqEN00L8hOQ/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfNzJmMjg3MjczNzlmYWY3OGM1YzRlNmNkMTlhMmJlZWIyNTRjYTM5NzYwMTBkODQ1MmQ0ODc0ZWI5MmEzZDJkYg==
#EXT-X-STREAM-INF:BANDWIDTH=1483900,AVERAGE-BANDWIDTH=1483900,CODECS="mp4a.40.2,avc1.64001f",AUDIO="audio-lo-0",RESOLUTION=640x360,CLOSED-CAPTIONS=NONE
https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/qjNnSCXZwcjC28ligliBCc2JBr8ZCTonHgJQu3BrnNzbKKCBFX57zj6SjiAbTNFM9C00x3M00Itlr3SIE7zahqFf02EyMiBk76O/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfOTBlNGNlZmQzMzQ2YWRmNjBhM2MzMjcxNDM3MjY2OTQzOGMwZWFjZDkyNTMxY2RhOTAyZmI3NzVhYjVlNWYyNw==
#EXT-X-STREAM-INF:BANDWIDTH=4494600,AVERAGE-BANDWIDTH=4494600,CODECS="mp4a.40.2,avc1.640020",AUDIO="audio-hi-0",RESOLUTION=1280x720,CLOSED-CAPTIONS=NONE
https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/CTRjbKBojAujLD9H9QEEp2CgpbW6aWyXR5E1DNINUt4OGACjjQxM4ZSSGzsWRVoATcSZwQ2iqHIetg6bmrn01TskJ01RdXazrcR8i1xSlqsVM/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfY2I0ZTk3NjU0MGNlYjJmZmQ2OGFiY2RlOTIzNmI2ZTc0NmZjNzE0OTc1NmU1YmY4NjVmNTdmNzJjOTAzZDA3MA==
#EXT-X-STREAM-INF:BANDWIDTH=8598700,AVERAGE-BANDWIDTH=8598700,CODECS="mp4a.40.2,avc1.64002a",AUDIO="audio-hi-0",RESOLUTION=1920x1080,CLOSED-CAPTIONS=NONE
https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/r02ZbyUKsY9S7gjKIGTdEfUNynh3Bhqa7OABPEYSjO6Hwc43WFURIGSjL00LLHJoQF1UANGbKVqzjMcPEwrAvf8i102ByRO5ac54WlKYNHHwBU/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfMmNjNjI4ZjFlMDJmZGZlN2JjNTEyNDc1OGM3MjM2YzkwMDNlZmFkYWE0ODQzNWNlODZkY2Y2MDdmOTdmMjk3NA==
#EXT-X-STREAM-INF:BANDWIDTH=11465300,AVERAGE-BANDWIDTH=11465300,CODECS="mp4a.40.2,avc1.64002a",AUDIO="audio-hi-0",RESOLUTION=1920x1080,CLOSED-CAPTIONS=NONE
https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/lMyL00BM7uAVR2bMBaetTJKBf4wcRCrIlB4RDthir01SbRxP1a78uD9usqEmh4j2eCMI4b00U4uS02d1w2vdV00bXjhu9P4BuzlyTA3tDsmrPmSo/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfNWZmZjkxNGIyNTU3MTA2MzExOWVhNjUwZjU2OWZlYTFhZWYzZGE1MjYzOGJiODBmNGUwYjBmMGU3ZGM3ZGQ5Nw==
#EXT-X-STREAM-INF:BANDWIDTH=16810200,AVERAGE-BANDWIDTH=16810200,CODECS="mp4a.40.2,avc1.640033",AUDIO="audio-hi-0",RESOLUTION=2560x1440,CLOSED-CAPTIONS=NONE
https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/qW01mqvd6M3abKSBHGGtQInamt006n4VniSx00S01frVBK8ODx5Wn5eX8dTJsoD02j2u438LJjpSyHdfiSyr011Mp008ffWaVGmy4Ej4Lbvsad6m2Q/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfMGE3ZThlNDAxMDQzMGFhYjgxZTg2NTFjYTgyOTBmODIzZTJiMjhkYTk4YTZiYTU1ZTRlMTcyYzFlMTNkYzIyYQ==
#EXT-X-STREAM-INF:BANDWIDTH=28018100,AVERAGE-BANDWIDTH=28018100,CODECS="mp4a.40.2,avc1.640034",AUDIO="audio-hi-0",RESOLUTION=3840x2160,CLOSED-CAPTIONS=NONE
https://manifest-oci-us-ashburn-1-vop1.fastly.mux.com/P2Pdl01ikt2psFEv7om8QjrHkeWuWM02e00G6vL3j6kX400Yc00SHgZoVUMCxmIZudF6fo4bLjdIUsvrpBnTpWQHR1pL93afCWFiF/rendition.m3u8?cdn=cloudflare&expires=1799028000&skid=default&signature=NmIzYWZmOTJfYmZjZTMzODk2ZjhkNDZiNzc5NDBhMjM5N2JhMGZlOWQ5ZDc5ZjE3ZGRmNmMyMTgzZGY0OTBkNGRhODkxMTE0ZA==
```
</docs>
