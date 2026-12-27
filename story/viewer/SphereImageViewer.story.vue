<script setup lang="ts">
import { logEvent } from "histoire/client";
import SphereImageViewer from "@/components/viewer/SphereImageViewer.vue";
import { imageFixtures, type StoryFileItem } from "../fixtures/image.ts";
import type { SphereImageViewerSource } from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenSphere: string = "https://example.invalid/broken.jpg";

const sphereItem = imageFixtures.find((item) => item.sphere);

const toSphereSource = (item: StoryFileItem): SphereImageViewerSource => ({
  panorama: item.source as string,
  title: item.name,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error): void => logEvent("error", error);
</script>

<template>
  <Story title="SphereImageViewer 全景图预览" :layout="{ type: 'single' }">
    <Variant v-if="sphereItem" title="全景图（字符串地址）">
      <div class="pangju-wh-100" style="height: 420px">
        <sphere-image-viewer
          :source="sphereItem.source as string"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant v-if="sphereItem" title="全景图来源对象（panorama + title）">
      <div class="pangju-wh-100" style="height: 420px">
        <sphere-image-viewer
          :source="toSphereSource(sphereItem)"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant v-if="sphereItem" title="隐藏标题（showTitle=false）">
      <div class="pangju-wh-100" style="height: 420px">
        <sphere-image-viewer
          :source="toSphereSource(sphereItem)"
          class="pangju-wh-100"
          :show-title="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant v-if="sphereItem" title="自定义查看器选项（viewerOptions）">
      <div class="pangju-wh-100" style="height: 420px">
        <sphere-image-viewer
          class="pangju-wh-100"
          :source="toSphereSource(sphereItem)"
          :viewer-options="{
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
        <sphere-image-viewer
          :source="brokenSphere"
          class="pangju-wh-100"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div class="pangju-wh-100" style="height: 420px">
        <sphere-image-viewer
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
# SphereImageViewer 全景图预览

基于 `@photo-sphere-viewer/core` 的 360° 全景图预览组件；支持默认等距柱状投影适配器与自定义适配器，透传就绪、加载错误与模块加载失败事件。

## 基本用法

```vue
<sphere-image-viewer
  source="https://example.com/sphere.jpg"
  @ready="onReady"
  @error="onError"
/>
```

```vue
<sphere-image-viewer
  :source="{
    panorama: 'https://example.com/sphere.jpg',
    title: '全景封面',
  }"
  @ready="onReady"
  @error="onError"
/>
```

使用自定义适配器：

```vue
import { CubemapAdapter } from '@photo-sphere-viewer/cubemap-adapter';

<sphere-image-viewer
  :source="{
    adapter: CubemapAdapter,
    title: '全景封面',
    panorama: {
      left: 'path/to/left.jpg',
      front: 'path/to/front.jpg',
      right: 'path/to/right.jpg',
      back: 'path/to/back.jpg',
      top: 'path/to/top.jpg',
      bottom: 'path/to/bottom.jpg',
    },
  }"
  @ready="onReady"
  @error="onError"
/>
```

## 来源 `source`

类型为地址字符串，或全景图来源对象 `SphereImageViewerSource`。

| 字段       | 类型                                                | 说明                                                                                                                                      |
| ---------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `panorama` | `string \| unknown`                                 | 全景图数据；字符串为图片地址，传入自定义适配器时结构随适配器而定（详见 [适配器文档](https://photo-sphere-viewer.js.org/guide/adapters/)） |
| `title`    | `string`                                            | 图片标题，叠加到全景图说明文案（`caption`）中；缺省时不展示标题                                                                           |
| `adapter`  | `AdapterConstructor \| [AdapterConstructor, never]` | 自定义适配器构造器（或适配器元组）；缺省时使用默认适配器                                                                                  |

## Props

`viewerOptions` 为非响应式选项：在查看器实例化阶段读取，运行时变更不会自动应用到已渲染全景图。

| 属性            | 类型                                                                      | 默认值 | 说明                                                                                                                                |
| --------------- | ------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `source`        | `string \| SphereImageViewerSource`                                       | —      | 全景图来源：地址字符串或来源对象                                                                                                    |
| `showTitle`     | `boolean`                                                                 | `true` | 是否显示标题；关闭后即使来源对象携带 `title` 也不展示 `caption`                                                                     |
| `viewerOptions` | `Omit<ViewerConfig, "container" \| "panorama" \| "caption" \| "adapter">` | 无     | 非响应式；透传给 `@photo-sphere-viewer` 的选项，详见 [全景配置](https://photo-sphere-viewer.js.org/guide/config.html)；缺省时不附加内置默认项 |

## 事件

| 事件                 | 载荷                                    | 说明                                                                  |
| -------------------- | --------------------------------------- | --------------------------------------------------------------------- |
| `ready`              | —                                       | 全景图渲染完成后发出，同一来源仅触发一次                              |
| `error`              | `error: Error`                          | 全景图加载或解码失败，透传查看器 `panorama-error` 携带的错误对象      |
| `empty-source`       | —                                       | 来源为空（字符串为空，或对象 `panorama` 为空），未进入加载流程        |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | `@photo-sphere-viewer/core` 依赖模块加载失败，`moduleName` 为模块标识 |
</docs>
