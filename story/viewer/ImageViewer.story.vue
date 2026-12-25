<script setup lang="ts">
import { logEvent } from "histoire/client";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import { imageFixtures, type StoryFileItem } from "../fixtures/image.ts";
import type { ImageViewerSource } from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenImage: string = "https://example.invalid/broken.png";

const normalItems = imageFixtures.filter((item) => !item.sphere);
const sphereItem = imageFixtures[10];
const first = normalItems[0];

const toImageSource = (item: StoryFileItem): ImageViewerSource => ({
  url: item.source as string,
  title: item.name,
  sphere: item.sphere,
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

    <Variant v-if="sphereItem" title="360° 全景图（sphere=true）">
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          :source="toImageSource(sphereItem)"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="隐藏全景图标题（showTitle=false）">
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          :source="toImageSource(sphereItem)"
          class="pangju-wh-100"
          :show-title="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="关闭全景预览（enableSphere=false）">
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          :source="toImageSource(sphereItem)"
          class="pangju-wh-100"
          :enable-sphere="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant
      v-if="sphereItem"
      title="自定义全景查看器选项（sphereViewerOptions）"
    >
      <div class="pangju-wh-100" style="height: 420px">
        <image-viewer
          class="pangju-wh-100"
          :source="toImageSource(sphereItem)"
          :sphere-viewer-options="{
            loadingImg:
              'https://photo-sphere-viewer-data.netlify.app/assets/loader.gif',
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

基于 `viewerjs` 的普通图片预览组件；标记为全景的来源由 `@photo-sphere-viewer/core` 承载。全景模块加载失败时按链路退回 `viewerjs`，两者均不可用时兜底为 naive-ui `NImagePreview`。支持标题、工具栏与全景选项配置，并透传就绪、加载错误与模块加载失败事件。

## 基本用法

```vue
<image-viewer
  :source="{ url: 'https://example.com/pic.jpg', title: '示例图片' }"
  @ready="onReady"
  @error="onError"
/>
```

全景图在来源对象中标记 `sphere: true`：

```vue
<image-viewer
  :source="{
    url: 'https://example.com/sphere.jpg',
    title: '全景封面',
    sphere: true,
  }"
  @ready="onReady"
  @error="onError"
/>
```

使用自定义适配器：

```vue
import { CubemapAdapter } from '@photo-sphere-viewer/cubemap-adapter';

<image-viewer
  :source="{
    // 可以随便写个不为空的地址，切片不需要原图地址
    url: 'https://example.com/sphere.jpg',
    title: '全景封面',
    sphere: {
      adapter: CubemapAdapter,
      panorama: {
        left: 'path/to/left.jpg',
        front: 'path/to/front.jpg',
        right: 'path/to/right.jpg',
        back: 'path/to/back.jpg',
        top: 'path/to/top.jpg',
        bottom: 'path/to/bottom.jpg',
      },
    },
  }"
  @ready="onReady"
  @error="onError"
/>
```

## 来源 `source`

类型为地址字符串，或图片来源对象 `ImageViewerSource`。

| 字段     | 类型                                                                                             | 说明                                                                                                                                                                                                                                                                       |
| -------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`    | `string`                                                                                         | 图片资源地址                                                                                                                                                                                                                                                               |
| `title`  | `string`                                                                                         | 图片标题，叠加到尺寸说明文案中；缺省时不展示标题                                                                                                                                                                                                                           |
| `sphere` | `boolean \| { adapter?: AdapterConstructor \| [AdapterConstructor, never]; panorama?: unknown }` | 360° 全景图配置：`true` 使用默认适配器；配置对象可指定自定义适配器 `adapter`（详见 [适配器文档](https://photo-sphere-viewer.js.org/guide/adapters/)）与全景数据 `panorama`；`false` 或缺省时按普通图片渲染。`panorama` 缺省时取 `url` 作为全景图地址，结构随所选适配器而定 |

## Props

| 属性                  | 类型                                                                      | 默认值                 | 说明                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`              | `string \| ImageViewerSource`                                             | —                      | 图片来源：地址字符串或来源对象                                                                                                                      |
| `enableSphere`        | `boolean`                                                                 | `true`                 | 是否启用全景图片预览；关闭后全景来源也按普通图片渲染                                                                                                |
| `showTitle`           | `boolean`                                                                 | `true`                 | 是否显示标题；普通图片展示为「标题 + 尺寸」，全景图展示为全景标题 `caption`                                                                         |
| `viewerOptions`       | `Omit<Viewer.Options, "inline" \| "navbar" \| "button">`                  | 内置工具栏按钮开关配置 | 透传给 `viewerjs` 的选项，详见 [viewerjs 选项](https://github.com/fengyuanchen/viewerjs#options)；一旦传入将整体覆盖内置默认工具栏配置              |
| `sphereViewerOptions` | `Omit<ViewerConfig, "container" \| "panorama" \| "caption" \| "adapter">` | 无                     | 透传给 `@photo-sphere-viewer` 的选项，详见 [全景配置](https://photo-sphere-viewer.js.org/guide/config.html)；仅全景来源生效，缺省时不附加内置默认项 |

## 事件

| 事件                 | 载荷                                    | 说明                                                             |
| -------------------- | --------------------------------------- | ---------------------------------------------------------------- |
| `ready`              | —                                       | 图片或全景渲染完成后发出，同一来源仅触发一次                     |
| `error`              | `Error`（可选）                         | 加载或解码失败；普通图片走原生 `img` 错误时可能不带 `Error` 对象 |
| `empty-source`       | —                                       | 来源为空，未进入加载流程                                         |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | 全景或 `viewerjs` 依赖模块加载失败，`moduleName` 为模块标识      |
</docs>
