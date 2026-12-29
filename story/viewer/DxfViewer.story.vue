<script setup lang="ts">
import { logEvent } from "histoire/client";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import { dxfFixtures } from "../fixtures/dxf.ts";
import type { DxfViewerSource, FileItem } from "@/types/common.ts";
import RobotoLightItalic from "../assets/font/Roboto-LightItalic.ttf?url";
import NotoSansDisplay from "../assets/font/NotoSansDisplay-SemiCondensedLightItalic.ttf?url";
import HanaMinA from "../assets/font/HanaMinA.ttf?url";
import NanumGothic from "../assets/font/NanumGothic-Regular.ttf?url";

// 无效地址，用于演示 error 分支
const brokenDxf: string = "https://example.invalid/broken.dxf";

// dxf-viewer 从字体文件的 name table 读取字体名，按 DXF 文本样式里的字体名匹配；
// 中文、韩文图纸需要对应字体，缺字时画布上的文字会退化成占位字符
const fonts: string[] = [
  RobotoLightItalic,
  NotoSansDisplay,
  HanaMinA,
  NanumGothic,
];

const first = dxfFixtures[0];

const toDxfSource = (item: FileItem): DxfViewerSource => ({
  url: item.source as string,
  fonts: fonts,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error): void => logEvent("error", error);
const onProgress = (
  phase: "font" | "fetch" | "parse" | "prepare",
  processedSize: number,
  totalSize: number,
): void => logEvent("progress", { phase, processedSize, totalSize });
</script>

<template>
  <Story title="DxfViewer 图纸预览" :layout="{ type: 'single' }" group="cad">
    <Variant
      v-for="(item, i) in dxfFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}：${item.name}（${item.mimeType}）`"
    >
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDxfSource(item)"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="隐藏图层列表（showLayerList=false）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDxfSource(first)"
          :show-layer-list="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="隐藏进度条（showProgressBar=false）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDxfSource(first)"
          :show-progress-bar="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义图层侧栏宽度（layerListWidth=400）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDxfSource(first)"
          :layer-list-width="400"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义进度条高度（progressBarHeight=6）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDxfSource(first)"
          :progress-bar-height="6"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="强制显示全部图层（showAllLayers=true）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDxfSource(first)"
          :show-all-layers="true"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义图层面板（layers 插槽）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDxfSource(first)"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        >
          <template #layers>
            <div style="padding: 12px">
              <p>自定义图层面板</p>
            </div>
          </template>
        </dxf-viewer>
      </div>
    </Variant>

    <Variant title="指定文件编码（fileEncoding=gbk）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="{ url: first.source as string, fileEncoding: 'gbk' }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义查看器选项（viewerOptions）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDxfSource(first)"
          :viewer-options="{ sceneOptions: { wireframeMesh: false } }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义字体（fonts）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="{ ...toDxfSource(first), fonts }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="加载失败（error 事件）">
      <div class="pangju-wh-100">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="brokenDxf"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div class="pangju-wh-100" style="height: 320px">
        <dxf-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="''"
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
# DxfViewer 图纸预览

基于 `dxf-viewer` 的 DXF 图纸预览组件，支持图层列表、加载进度、文件编码、自定义字体与查看器选项配置，并透传就绪、加载进度、错误与模块加载失败事件。

## 基本用法

```vue
<dxf-viewer
  source="https://example.com/drawing.dxf"
  style="height: 500px"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<dxf-viewer
  :source="{
    url: 'https://example.com/drawing.dxf',
    fonts: [RobotoLightItalic, NotoSansDisplay, HanaMinA, NanumGothic],
  }"
  style="height: 500px"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为地址字符串，或图纸来源对象 `DxfViewerSource`。

| 字段            | 类型                     | 说明                                                                                                                                                                                                                 |
| --------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`           | `string`                 | 图纸资源地址                                                                                                                                                                                                         |
| `fileEncoding`  | `string`                 | 图纸文件编码（如 `utf-8`、`gbk`）；缺省时按 `utf-8` 解析                                                                                                                                                             |
| `fonts`         | `string[] \| null`       | 自定义字体文件地址列表，按 DXF 文本样式中的字体名匹配，缺字时画布文字退化为占位字符；示例字体位于 `story/assets/font`，详见 [Load 选项](https://github.com/vagran/dxf-viewer/blob/master/docs/api.md#DxfViewer+Load) |
| `workerFactory` | `(() => Worker) \| null` | 自定义 Web Worker 工厂；`null` 使用默认 Worker，详见 [Load 选项](https://github.com/vagran/dxf-viewer/blob/master/docs/api.md#DxfViewer+Load)                                                                        |

## Props

`viewerOptions` 为响应式选项：变更后会销毁旧查看器实例、按新选项重建并重新加载图纸。

| 属性                | 类型                                     | 默认值       | 说明                                                                                                                                             |
| ------------------- | ---------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `source`            | `string \| DxfViewerSource`              | —            | 图纸来源：地址字符串或来源对象                                                                                                                   |
| `showProgressBar`   | `boolean`                                | `true`       | 是否显示加载进度条                                                                                                                               |
| `showLayerList`     | `boolean`                                | `true`       | 是否显示图层列表面板                                                                                                                             |
| `showAllLayers`     | `boolean`                                | `false`      | 图层列表默认是否勾选全部图层                                                                                                                     |
| `layerListWidth`    | `number \| string`                       | `300`        | 图层列表宽度（px 或合法 CSS 长度）                                                                                                               |
| `progressBarHeight` | `number`                                 | 未设置       | 进度条高度（单位 px）                                                                                                                            |
| `viewerOptions`     | `Omit<DxfViewerOptions, "fileEncoding">` | 内置默认配置 | 响应式；透传给 `dxf-viewer` 的选项，详见 [DefaultOptions](https://github.com/vagran/dxf-viewer/blob/master/docs/api.md#DxfViewer.DefaultOptions) |

## 插槽

| 插槽     | 作用域参数 | 说明                                                                           |
| -------- | ---------- | ------------------------------------------------------------------------------ |
| `layers` | —          | 替换图层侧栏的默认图层列表（标题、全部图层勾选与各图层项），不传时使用内置列表 |

## Events

| 事件                 | 载荷                                                                                           | 说明                                                                           |
| -------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `ready`              | —                                                                                              | 图纸渲染完成后发出，同一来源仅触发一次                                         |
| `error`              | `error: Error`                                                                                 | 图纸加载或解析失败，`error` 为错误对象                                         |
| `progress`           | `(phase: "font" \| "fetch" \| "parse" \| "prepare", processedSize: number, totalSize: number)` | 加载进度回调；`phase` 为当前阶段，`processedSize`/`totalSize` 为已处理与总大小 |
| `empty-source`       | —                                                                                              | 来源为空，未进入加载流程                                                       |
| `module-load-failed` | `(moduleName: string, error?: unknown)`                                                        | `dxf-viewer` 依赖模块加载失败，`moduleName` 为模块标识                         |
</docs>
