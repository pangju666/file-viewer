<script setup lang="ts">
import { logEvent } from "histoire/client";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import { imageFixtures, type StoryFileItem } from "../fixtures/image.ts";
import type { ImageViewerSource } from "@/types/common.ts";
import("viewerjs");
import("viewerjs/dist/viewer.css");

// 无效地址，用于演示 error 分支
const brokenImage: string = "https://example.invalid/broken.png";

const first: StoryFileItem = imageFixtures[0];

const toImageSource = (item: StoryFileItem): ImageViewerSource => ({
  url: item.source as string,
  title: item.name,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error?: Error): void => logEvent("error", error);
</script>

<template>
  <Story
    title="ImageViewer 图片预览"
    :layout="{ type: 'single' }"
    group="media"
  >
    <Variant
      v-for="item in imageFixtures"
      :key="item.originalName"
      :title="item.name"
    >
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          class="pangju-wh-100"
          :source="toImageSource(item)"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="隐藏标题（showTitle=false）">
      <div>
        <image-viewer
          :source="toImageSource(first)"
          :show-title="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="自定义查看器选项（viewerOptions）">
      <div>
        <image-viewer
          :source="toImageSource(first)"
          :viewer-options="{
            toolbar: {
              zoomIn: true,
              zoomOut: true,
              reset: true,
              rotateLeft: false,
              rotateRight: false,
              flipHorizontal: false,
              flipVertical: false,
            },
          }"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div>
        <image-viewer :source="brokenImage" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div>
        <image-viewer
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
# ImageViewer 图片预览

普通图片预览组件；图片由浏览器原生 `<img>` 解码，`viewerjs` 提供缩放、旋转、翻转等查看交互，`viewerjs` 加载失败时兜底为 naive-ui `NImagePreview`。支持标题与工具栏配置，对外派发就绪、加载/解码失败、空来源与模块加载失败事件。

## 基本用法

```vue
<image-viewer
  :source="{ url: 'https://example.com/pic.jpg', title: '示例图片' }"
  @ready="onReady"
  @error="onError"
/>

<image-viewer
  source="https://example.com/pic.jpg"
  @ready="onReady"
  @error="onError"
/>
```

## 来源 `source`

类型为地址字符串，或图片来源对象 `ImageViewerSource`。

| 字段    | 类型     | 说明                                             |
| ------- | -------- | ------------------------------------------------ |
| `url`   | `string` | 图片资源地址                                     |
| `title` | `string` | 图片标题，叠加到尺寸说明文案中；缺省时不展示标题 |

## Props

`viewerOptions` 为响应式选项：实例化阶段读取初始值，运行时变更会通过查看器 `update` 应用到已渲染实例。

| 属性            | 类型                                                     | 默认值                 | 说明                                                                                             |
| --------------- | -------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------ |
| `source`        | `string \| ImageViewerSource`                            | —                      | 图片来源：地址字符串或来源对象                                                                   |
| `showTitle`     | `boolean`                                                | `true`                 | 是否显示标题                                                                                     |
| `viewerOptions` | `Omit<Viewer.Options, "inline" \| "navbar" \| "button">` | 内置工具栏按钮开关配置 | 透传给 `viewerjs` 的选项，详见 [viewerjs 选项](https://github.com/fengyuanchen/viewerjs#options) |

## Events

| 事件                 | 载荷                                    | 说明                                             |
| -------------------- | --------------------------------------- | ------------------------------------------------ |
| `ready`              | —                                       | 图片渲染完成后发出，同一来源仅触发一次           |
| `error`              | —                                       | 加载或解码失败                                   |
| `empty-source`       | —                                       | 来源为空，未进入加载流程                         |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | `viewerjs` 模块加载失败，`moduleName` 为模块标识 |

## 格式支持

下表为浏览器原生 `<img>` 直接解码时的图片支持情况；`✓` 支持、`✗` 不支持、`—` 未测试。

| 格式    | Chrome | Firefox | Safari |
| ------- | ------ | ------- | ------ |
| `tiff`  | ✗      | ✗       | —      |
| `icns`  | ✗      | ✗       | —      |
| `heic`  | ✗      | ✗       | —      |
| `jpg`   | ✓      | ✓       | —      |
| `jpeg`  | ✓      | ✓       | —      |
| `jfif`  | ✓      | ✓       | —      |
| `pjpeg` | ✓      | ✓       | —      |
| `pjp`   | ✓      | ✓       | —      |
| `png`   | ✓      | ✓       | —      |
| `gif`   | ✓      | ✓       | —      |
| `bmp`   | ✓      | ✓       | —      |
| `svg`   | ✓      | ✓       | —      |
| `webp`  | ✓      | ✓       | —      |
| `avif`  | ✓      | ✓       | —      |
| `ico`   | ✓      | ✓       | —      |
| `cur`   | ✓      | ✓       | —      |

- Safari 未做实测，表中 Safari 列均为未测试，实际支持情况以目标环境为准。
- `tiff` / `icns` / `heic` 不在组件支持扩展名清单内，`FilePreview` 不会分流到 `ImageViewer`。
- 图片由浏览器原生 `<img>` 解码，`viewerjs` / `NImagePreview` 仅提供查看交互，不参与图片编解码。
</docs>
