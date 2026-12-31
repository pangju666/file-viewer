<script setup lang="ts">
import { logEvent } from "histoire/client";
import ModelViewer from "@/components/viewer/ModelViewer.vue";
import { modelFixtures } from "../fixtures/model.ts";
import type { FileItem, ModelViewerSource } from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const missingModel: string =
  "https://modelviewer.dev/shared-assets/models/not-exists.glb";

const first = modelFixtures[0];

const toModelSource = (item: FileItem): ModelViewerSource => ({
  url: item.source as string,
  mimeType: item.mimeType,
});

const onReady = (): void => logEvent("ready", undefined);
const onProgress = (loadingProgress: number): void =>
  logEvent("progress", loadingProgress);
const onError = (error: Error): void => logEvent("error", error);
</script>

<template>
  <Story
    title="ModelViewer 3D 模型预览"
    :layout="{ type: 'single' }"
    group="data"
  >
    <Variant
      v-for="(item, i) in modelFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1} 格式：${item.extension} 类型：${item.mimeType}`"
    >
      <div class="pangju-wh-100" style="height: 520px">
        <model-viewer
          :source="toModelSource(item)"
          @ready="onReady"
          @progress="onProgress"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="字符串地址（扩展名由 URL 后缀解析）">
      <div class="pangju-wh-100" style="height: 520px">
        <model-viewer
          :source="first.source as string"
          @ready="onReady"
          @progress="onProgress"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="隐藏进度条（showProgressBar = false）">
      <div class="pangju-wh-100" style="height: 520px">
        <model-viewer
          :source="toModelSource(first)"
          :show-progress-bar="false"
          @ready="onReady"
          @progress="onProgress"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="隐藏工具栏（showToolBar = false）">
      <div class="pangju-wh-100" style="height: 520px">
        <model-viewer
          :source="toModelSource(first)"
          :show-tool-bar="false"
          @ready="onReady"
          @progress="onProgress"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="透传 viewerAttributes（自动环绕）">
      <div class="pangju-wh-100" style="height: 520px">
        <model-viewer
          :source="toModelSource(first)"
          :viewer-attributes="{ cameraAutoOrbit: true }"
          @ready="onReady"
          @progress="onProgress"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="显式指定渲染引擎（viewerAttributes.engine = WebGPU）">
      <div class="pangju-wh-100" style="height: 520px">
        <model-viewer
          :source="toModelSource(first)"
          :viewer-attributes="{ engine: 'WebGPU' }"
          @ready="onReady"
          @progress="onProgress"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="地址为空（empty-source 事件）">
      <div class="pangju-wh-100" style="height: 320px">
        <model-viewer
          :source="''"
          @ready="onReady"
          @progress="onProgress"
          @error="onError"
          @empty-source="logEvent('empty-source')"
        />
      </div>
    </Variant>

    <Variant title="模型加载失败（error 事件）">
      <div class="pangju-wh-100" style="height: 520px">
        <model-viewer
          :source="missingModel"
          @ready="onReady"
          @progress="onProgress"
          @error="onError"
        />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# ModelViewer 3D 模型预览

基于 `@babylonjs/viewer` 的 3D 模型预览组件，支持 glTF / glb、STL、OBJ、USDZ、PLY 等常见 3D 模型格式，并透传就绪、加载进度与加载错误事件。

## 模块加载与版本分流

组件按需动态加载 Babylon 依赖，两条路线互斥，按下列顺序分流：

- **完整版（core 路线，优先）**：先加载 `@babylonjs/core`（完整引擎核心）；成功后再加载 `@babylonjs/loaders`（模型格式加载器）与 `@babylonjs/viewer`（完整查看器元素）。功能完整，支持 glTF / glb、babylon、stl、obj、usdz、ply 等常见格式。
- **轻量版（lite 兜底）**：`core` 加载失败时，兜底尝试 `@babylonjs/lite`（轻量引擎核心）与 `@babylonjs/viewer/lite`（轻量查看器元素）。包体积更小，但仅支持 `babylon`、`glb`、`gltf`，其余格式无法渲染。
- 两条路线均加载失败时，发出 `module-load-failed` 事件且不渲染查看器。

## 基本用法

```vue
<model-viewer
  :source="{
    url: 'https://example.com/model.glb',
    mimeType: 'model/gltf-binary',
  }"
  @ready="onReady"
  @progress="onProgress"
  @error="onError"
/>

<model-viewer
  :source="{
    url: 'https://example.com/model.glb',
    extension: 'glb',
  }"
  @ready="onReady"
  @progress="onProgress"
  @error="onError"
/>

<model-viewer
  source="https://example.com/model.glb"
  @ready="onReady"
  @progress="onProgress"
  @error="onError"
/>
```

## 来源 `source`

类型为地址字符串，或模型来源对象 `ModelViewerSource`。扩展名按 `mimeType`（反查扩展名）→ `extension` → `url` 后缀的顺序解析，使用时需保证 `mimeType` 非空，或能解析到扩展名。

| 字段        | 类型     | 说明                                                                                               |
| ----------- | -------- | -------------------------------------------------------------------------------------------------- |
| `url`       | `string` | 模型资源地址                                                                                       |
| `mimeType`  | `string` | 文件 MIME 类型；非空时优先据此反查扩展名，与可解析到的扩展名二者至少满足其一                       |
| `extension` | `string` | 文件扩展名；前导点可有可无，大小写不敏感；`mimeType` 反查不到时兜底使用，再缺省时由 `url` 后缀解析 |

## Props

| 属性               | 类型                          | 默认值 | 说明                                                                                                                                                                                    |
| ------------------ | ----------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`           | `string \| ModelViewerSource` | —      | 模型来源：地址字符串或来源对象                                                                                                                                                          |
| `showProgressBar`  | `boolean`                     | `true` | 是否显示加载进度条                                                                                                                                                                      |
| `showToolBar`      | `boolean`                     | `true` | 是否显示工具栏                                                                                                                                                                          |
| `viewerAttributes` | `BabylonViewerAttributes`     | 无     | 透传给 `babylon-viewer` 元素的原生属性；剔除 `source`、`extension`，详见 [元素属性文档](https://doc.babylonjs.com/features/featuresDeepDive/babylonViewer/elementInterface/#attributes) |

## Events

| 事件                 | 载荷                                    | 说明                                                                      |
| -------------------- | --------------------------------------- | ------------------------------------------------------------------------- |
| `ready`              | —                                       | 模型加载完成后发出                                                        |
| `progress`           | `loadingProgress: number`               | 模型加载进度，取值 `0` ~ `1`                                              |
| `error`              | `error: Error`                          | 模型加载出错，`error` 为错误对象                                          |
| `empty-source`       | —                                       | 来源为空，未进入加载流程                                                  |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | 依赖模块加载失败（仅在依赖缺失或加载失败时触发），`moduleName` 为模块标识 |
</docs>
