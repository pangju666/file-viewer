<script setup lang="ts">
import { logEvent } from "histoire/client";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import { audioFixtures, type StoryFileItem } from "../fixtures/audio.ts";
import type { AudioViewerSource } from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenAudio: string = "https://example.invalid/broken.mp3";

// 无效封面地址，用于演示封面加载失败后的兜底图标
const brokenCover: string = "https://example.invalid/broken.png";

const first = audioFixtures[0];

const toAudioSource = (item: StoryFileItem): AudioViewerSource => ({
  url: item.source as string,
  title: item.name,
  cover: item.cover,
  hls: item?.media?.hls,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | MediaError): void => logEvent("error", error);
</script>

<template>
  <Story
    title="AudioViewer 音频预览"
    :layout="{ type: 'single' }"
    group="media"
  >
    <Variant
      v-for="item in audioFixtures"
      :key="item.originalName"
      :title="item.name"
    >
      <audio-viewer
        :source="toAudioSource(item)"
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

    <Variant title="cover 插槽自定义封面">
      <audio-viewer
        :source="toAudioSource(first)"
        @ready="onReady"
        @error="onError"
      >
        <template #cover="{ cover }">
          <div
            style="
              display: flex;
              justify-content: center;
              align-items: center;
              overflow: hidden;
              margin-bottom: 30px;
              width: 180px;
              height: 180px;
              background: #f0f0f0;
              border-radius: 999px;
            "
          >
            <img
              v-if="cover"
              :src="cover"
              :alt="first.name"
              style="width: 100%; height: 100%; object-fit: cover"
            />
            <span v-else>自定义封面占位</span>
          </div>
        </template>
      </audio-viewer>
    </Variant>

    <Variant title="title 插槽自定义标题">
      <audio-viewer
        :source="toAudioSource(first)"
        @ready="onReady"
        @error="onError"
      >
        <template #title="{ title }">
          <strong
            style="
              display: block;
              margin-bottom: 20px;
              font-size: 18px;
              color: #3c3c3c;
            "
          >
            {{ title }}
          </strong>
        </template>
      </audio-viewer>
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

基于原生 `<audio>` 的音频播放组件。`@videojs/html` 播放器框架加载成功后，普通音频在其播放器外壳内通过原生 `<audio>` 播放，source 配置了 `hls` 的流媒体由 `@videojs/html/media/hls-audio` 承载；框架模块加载失败时回退为独立的原生 `<audio>`。支持封面、标题自定义，对外派发就绪、加载/解码失败、空来源与模块加载失败事件。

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

## Slots

| 插槽    | 作用域参数                       | 说明                                                                                                                 |
| ------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `cover` | `{ cover: string \| undefined }` | 自定义封面内容；`cover` 为封面图地址，缺省为 `undefined`。受 `showCover` 控制，覆盖默认封面与加载失败 / 占位兜底渲染 |
| `title` | `{ title: string \| undefined }` | 自定义标题内容；`title` 为标题文本，缺省为 `undefined`。受 `showTitle` 且标题非空控制，覆盖默认标题渲染              |

## Events

| 事件                 | 载荷                                    | 说明                                                      |
| -------------------- | --------------------------------------- | --------------------------------------------------------- |
| `ready`              | —                                       | 音频进入可播放状态（`canplay`）后发出，同一来源仅触发一次 |
| `error`              | `MediaError`                            | 加载或解码失败，透传原生媒体错误对象                      |
| `empty-source`       | —                                       | 来源为空，未进入加载流程                                  |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | `@videojs/html` 模块加载失败，`moduleName` 为模块标识     |

## 格式支持

下表为未启用 HLS、由原生 `<audio>` 直接解码时的浏览器支持情况；`✓` 支持、`✗` 不支持、`—` 未测试。

| 格式                           | Chrome | Firefox | Safari |
| ------------------------------ | ------ | ------- | ------ |
| `wma`                          | ✗      | ✗       | —      |
| `amr`                          | ✗      | ✗       | —      |
| `aiff`                         | ✗      | ✗       | —      |
| `m3u8` / `m3u`（静态点播切片） | ✓      | ✗       | —      |
| `mp3`                          | ✓      | ✓       | —      |
| `m4a`                          | ✓      | ✓       | —      |
| `mp4a`                         | ✓      | ✓       | —      |
| `m4b`                          | ✓      | ✓       | —      |
| `m4r`                          | ✓      | ✓       | —      |
| `aac`                          | ✓      | ✓       | —      |
| `adts`                         | ✓      | ✓       | —      |
| `wav`                          | ✓      | ✓       | —      |
| `wave`                         | ✓      | ✓       | —      |
| `ogg`                          | ✓      | ✓       | —      |
| `oga`                          | ✓      | ✓       | —      |
| `flac`                         | ✓      | ✓       | —      |
| `fla`                          | ✓      | ✓       | —      |
| `opus`                         | ✓      | ✓       | —      |

- Safari 未做实测，表中 Safari 列均为未测试，实际支持情况以目标环境为准。
- `wma` / `amr` / `aiff` 不在组件支持扩展名清单内，`FilePreview` 不会分流到 `AudioViewer`。
- HLS 需在 source 对象中设置 `hls`（`true` 或配置对象）；纯字符串地址即使为标准 HLS 也走原生 `<audio>`，不会启用播放器。
- 标准 HLS（master playlist）流经 `hls` 配置启用后由 `@videojs/html/media/hls-audio` 播放器承载；静态点播切片列表（非 master playlist）在 Firefox 下即使配置 `hls` 仍无法播放。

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
