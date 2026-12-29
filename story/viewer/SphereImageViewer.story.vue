<script setup lang="ts">
import { logEvent } from "histoire/client";
import SphereImageViewer from "@/components/viewer/SphereImageViewer.vue";
import { imageFixtures, type StoryFileItem } from "../fixtures/sphere.ts";
import type { SphereImageViewerSource } from "@/types/common.ts";
import { isNotNil, isPlainObject } from "es-toolkit/predicate";
import { CubemapAdapter } from "@photo-sphere-viewer/cubemap-adapter";

// 无效地址，用于演示 error 分支
const brokenSphere: string = "https://example.invalid/broken.jpg";

const first = imageFixtures[0];

const cubemap = imageFixtures[1];

const toSphereSource = (item: StoryFileItem): SphereImageViewerSource => ({
  panorama:
    isPlainObject(item.sphere) && isNotNil(item.sphere?.panorama)
      ? item.sphere?.panorama
      : (item.source as string),
  caption: item.name,
  description: isPlainObject(item.sphere)
    ? item.sphere?.description
    : undefined,
  downloadName: item.originalName,
  downloadUrl: item.source as string,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error): void => logEvent("error", error);
const onProgress = (progressPercentage: number): void =>
  logEvent("progress", progressPercentage);
</script>

<template>
  <Story
    title="SphereImageViewer 全景图预览"
    :layout="{ type: 'single' }"
    group="media"
  >
    <Variant title="全景图（字符串地址）">
      <div class="pangju-wh-100" style="height: 500px">
        <sphere-image-viewer
          :source="first.source as string"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="全景图来源对象（panorama + caption）">
      <div class="pangju-wh-100" style="height: 500px">
        <sphere-image-viewer
          :source="toSphereSource(first)"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="logEvent('empty-source')"
        />
      </div>
    </Variant>

    <Variant title="Cubemap 适配器（自定义 adapter + 六面全景数据）">
      <div class="pangju-wh-100" style="height: 500px">
        <sphere-image-viewer
          :source="toSphereSource(cubemap)"
          :adapter="CubemapAdapter"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="logEvent('empty-source')"
        />
      </div>
    </Variant>

    <Variant title="自定义查看器选项（viewerOptions）">
      <div class="pangju-wh-100" style="height: 500px">
        <sphere-image-viewer
          :source="toSphereSource(first)"
          :viewer-options="{
            loadingImg:
              'https://photo-sphere-viewer-data.netlify.app/assets/loader.gif',
          }"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div class="pangju-wh-100" style="height: 500px">
        <sphere-image-viewer
          :source="brokenSphere"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div class="pangju-wh-100" style="height: 500px">
        <sphere-image-viewer
          :source="''"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="logEvent('empty-source')"
        />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# SphereImageViewer 全景图预览

基于 `@photo-sphere-viewer/core` 的 360° 全景图预览组件，支持默认等距柱状投影适配器与自定义适配器，对外派发就绪、加载错误、空来源、模块加载失败与加载进度事件。

## 基本用法

```vue
<sphere-image-viewer
  source="https://example.com/sphere.jpg"
  style="height: 500px"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<sphere-image-viewer
  :source="{
    panorama: 'https://example.com/sphere.jpg',
    caption: '全景封面',
  }"
  style="height: 500px"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

使用自定义适配器：

```vue
import { CubemapAdapter } from '@photo-sphere-viewer/cubemap-adapter';

<sphere-image-viewer
  :adapter="CubemapAdapter"
  :source="{
    left: 'path/to/left.jpg',
    front: 'path/to/front.jpg',
    right: 'path/to/right.jpg',
    back: 'path/to/back.jpg',
    top: 'path/to/top.jpg',
    bottom: 'path/to/bottom.jpg',
  }"
  style="height: 500px"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<sphere-image-viewer
  :adapter="CubemapAdapter"
  :source="{
    panorama: {
      left: 'path/to/left.jpg',
      front: 'path/to/front.jpg',
      right: 'path/to/right.jpg',
      back: 'path/to/back.jpg',
      top: 'path/to/top.jpg',
      bottom: 'path/to/bottom.jpg',
    },
  }"
  style="height: 500px"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为图片地址字符串、全景图来源对象 `SphereImageViewerSource`，或直接作为适配器全景数据的裸对象（结构随所选适配器而定）。

| 字段           | 类型                                | 说明                                                                           |
| -------------- | ----------------------------------- | ------------------------------------------------------------------------------ |
| `panorama`     | `string \| Record<string, unknown>` | 全景图数据：字符串为图片地址，对象为对应适配器的全景数据，结构随所选适配器而定 |
| `caption`      | `string`                            | 图片标题                                                                       |
| `description`  | `string`                            | 全景图描述                                                                     |
| `downloadName` | `string`                            | 下载文件名                                                                     |
| `downloadUrl`  | `string`                            | 下载地址；缺省时仅当全景图地址为字符串时兜底，全景图为对象数据时不兜底         |

## Props

| 属性            | 类型                                                                                                                          | 默认值                                  | 说明                                                                                                        |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `source`        | `string \| SphereImageViewerSource \| Record<string, unknown>`                                                                | —                                       | 全景图来源：地址字符串、来源对象或直接作为适配器全景数据的裸对象                                            |
| `adapter`       | `AdapterConstructor \| [AdapterConstructor, never]`                                                                           | —                                       | 自定义适配器；缺省时使用默认适配器，详见 [适配器文档](https://photo-sphere-viewer.js.org/guide/adapters/)   |
| `viewerOptions` | `Omit<ViewerConfig, "container" \| "panorama" \| "caption" \| "adapter" \| "description" \| "downloadName" \| "downloadUrl">` | `{ lang: PHOTO_SPHERE_VIEWER_LANG_CN }` | 透传给 `@photo-sphere-viewer` 的选项，详见 [全景配置](https://photo-sphere-viewer.js.org/guide/config.html) |

## Events

| 事件                 | 载荷                                    | 说明                                                                  |
| -------------------- | --------------------------------------- | --------------------------------------------------------------------- |
| `ready`              | —                                       | 全景图渲染完成后发出，同一来源仅触发一次                              |
| `error`              | `error: Error`                          | 全景图加载或解码失败，透传查看器 `panorama-error` 携带的错误对象      |
| `empty-source`       | —                                       | 来源为空（字符串为空，或对象 `panorama` 为空），未进入加载流程        |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | `@photo-sphere-viewer/core` 依赖模块加载失败，`moduleName` 为模块标识 |
| `progress`           | `(progressPercentage: number)`          | 全景图加载进度，`progressPercentage` 为进度百分比（0~100）            |
</docs>
