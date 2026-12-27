<script setup lang="ts">
import { logEvent } from "histoire/client";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import { imageFixtures, type StoryFileItem } from "../fixtures/image.ts";
import type { ImageViewerSource } from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenImage: string = "https://example.invalid/broken.png";

const normalItems = imageFixtures.filter((item) => !item.sphere);
const first = normalItems[0];

const toImageSource = (item: StoryFileItem): ImageViewerSource => ({
  url: item.source as string,
  title: item.name,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error?: Error): void => logEvent("error", error);
</script>

<template>
  <Story title="ImageViewer 图片预览" :layout="{ type: 'single' }">
    <Variant
      v-for="(item, i) in normalItems"
      :key="item.originalName"
      :title="`示例文件${i + 1} 格式：${item.extension} 类型：${item.mimeType}`"
    >
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          :source="toImageSource(item)"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="隐藏标题（showTitle=false）">
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          :source="toImageSource(first)"
          class="pangju-wh-100"
          :show-title="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="自定义查看器选项（viewerOptions）">
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          :source="toImageSource(first)"
          class="pangju-wh-100"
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
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          :source="brokenImage"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          :source="''"
          class="pangju-wh-100"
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

基于 `viewerjs` 的普通图片预览组件；`viewerjs` 加载失败时兜底为 naive-ui `NImagePreview`。支持标题与工具栏配置，并透传就绪、加载错误与模块加载失败事件。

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

`viewerOptions` 为非响应式选项：在查看器实例化阶段读取，运行时变更不会自动应用到已渲染图片。

| 属性            | 类型                                                     | 默认值                 | 说明                                                                                                                                   |
| --------------- | -------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `source`        | `string \| ImageViewerSource`                            | —                      | 图片来源：地址字符串或来源对象                                                                                                         |
| `showTitle`     | `boolean`                                                | `true`                 | 是否显示标题；展示为「标题 + 尺寸」                                                                                                    |
| `viewerOptions` | `Omit<Viewer.Options, "inline" \| "navbar" \| "button">` | 内置工具栏按钮开关配置 | 非响应式；透传给 `viewerjs` 的选项，详见 [viewerjs 选项](https://github.com/fengyuanchen/viewerjs#options)；一旦传入将整体覆盖内置默认工具栏配置 |

## 事件

| 事件                 | 载荷                                    | 说明                                                             |
| -------------------- | --------------------------------------- | ---------------------------------------------------------------- |
| `ready`              | —                                       | 图片渲染完成后发出，同一来源仅触发一次                           |
| `error`              | `Error`（可选）                         | 加载或解码失败；普通图片走原生 `img` 错误时可能不带 `Error` 对象 |
| `empty-source`       | —                                       | 来源为空，未进入加载流程                                         |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | `viewerjs` 依赖模块加载失败，`moduleName` 为模块标识             |
</docs>
