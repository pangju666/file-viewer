<script setup lang="ts">
import { logEvent } from "histoire/client";
import DwgViewer from "@/components/viewer/DwgViewer.vue";
import { dwgFixtures } from "../fixtures/dwg.ts";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import { pullAt } from "es-toolkit/array";
import type {
  BinaryContentLoader,
  DwgViewerSource,
  FetchResponseError,
  FileItem,
} from "@/types/common.ts";
import RobotoLightItalic from "../assets/font/Roboto-LightItalic.ttf?url";
import NotoSansDisplay from "../assets/font/NotoSansDisplay-SemiCondensedLightItalic.ttf?url";
import HanaMinA from "../assets/font/HanaMinA.ttf?url";
import NanumGothic from "../assets/font/NanumGothic-Regular.ttf?url";

// 无效地址，用于演示 error 分支
const brokenDwg: string = "https://example.invalid/broken.dwg";

// dxf-viewer 从字体文件的 name table 读取字体名，按 DXF 文本样式里的字体名匹配；
// 中文、韩文图纸需要对应字体，缺字时画布上的文字会退化成占位字符
const fonts: string[] = [
  RobotoLightItalic,
  NotoSansDisplay,
  HanaMinA,
  NanumGothic,
];

const svgDwgFixtures = [...dwgFixtures];
pullAt(svgDwgFixtures, [2]);

const first = dwgFixtures[0];

const toDwgSource = (item: FileItem): DwgViewerSource => ({
  source: item.source as string,
  fonts: fonts,
});

const titledSource: DwgViewerSource = {
  source: first.source as string,
  title: first.name,
};

const encodingSource: DwgViewerSource = {
  source: first.source as string,
  fileEncoding: "gbk",
};

const fontsSource: DwgViewerSource = {
  source: first.source as string,
  fonts,
};

// 自定义加载器：读取来源字节后直接作为 DWG 转换输入，验证 contentLoader 走通；
// 仅返回字节缓冲，无法携带编码、字体、标题等附加字段
const binaryLoader: BinaryContentLoader<DwgViewerSource> = async (
  source,
  onProgress,
  signal,
) => {
  const resolveBytes = async (src: unknown): Promise<ArrayBuffer> => {
    if (isString(src)) {
      const response = await fetch(src, { signal });
      if (!response.ok) {
        throw new Error(`请求失败：HTTP ${response.status}`);
      }
      onProgress?.(0, Number.NaN);
      return response.arrayBuffer();
    }
    if (isBlob(src)) {
      return src.arrayBuffer();
    }
    if (isPlainObject(src)) {
      return resolveBytes((src as DwgViewerSource).source);
    }
    return src as ArrayBuffer;
  };

  return resolveBytes(source);
};

const onReady = (): void => logEvent("ready", undefined);
const onError = (error?: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (
  phase: "font" | "fetch" | "parse" | "prepare" | "convert",
  progressPercentage: number,
): void => logEvent("progress", { phase, progressPercentage });
</script>

<template>
  <Story title="DwgViewer 图纸预览" :layout="{ type: 'single' }" group="cad">
    <Variant
      v-for="(item, i) in dwgFixtures"
      :key="`dxf-${item.originalName}`"
      :title="`DXF形式 示例文件${i + 1}：${item.name}`"
    >
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          mode="dxf"
          :source="toDwgSource(item)"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant
      v-for="(item, i) in svgDwgFixtures"
      :key="`svg-${item.originalName}`"
      :title="`SVG形式 示例文件${i + 1}：${item.name}`"
    >
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          mode="image"
          :source="toDwgSource(item)"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="透传内嵌 DXF 查看器选项（dxfViewerOptions）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDwgSource(first)"
          :dxf-viewer-options="{ showLayerList: false }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="透传图片查看器选项（imageViewerOptions）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDwgSource(first)"
          mode="image"
          :image-viewer-options="{ showTitle: false }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="对象来源（附带标题 title）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="titledSource"
          mode="image"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="指定文件编码（fileEncoding=gbk）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="encodingSource"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义字体（fonts）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="fontsSource"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义 DXF 预览（dxf 插槽）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :show-loading="false"
          :source="toDwgSource(first)"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        >
          <template #dxf="{ url }">
            <div style="padding: 12px">自定义 DXF 预览，图纸地址：{{ url }}</div>
          </template>
        </dwg-viewer>
      </div>
    </Variant>

    <Variant title="自定义 SVG 预览（image 插槽）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          mode="image"
          :show-loading="false"
          :source="toDwgSource(first)"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        >
          <template #image="{ url }">
            <div style="padding: 12px">自定义 SVG 预览，图纸地址：{{ url }}</div>
          </template>
        </dwg-viewer>
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDwgSource(first)"
          :content-loader="binaryLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="隐藏加载遮罩（showLoading=false）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDwgSource(first)"
          :show-loading="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="加载指示器尺寸（loadingSize=medium）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="toDwgSource(first)"
          loading-size="medium"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="加载失败（error 事件）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="brokenDwg"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div class="pangju-wh-100">
        <dwg-viewer
          class="pangju-wh-100"
          style="height: 500px"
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
# DwgViewer 图纸预览

基于 `@mlightcad/libredwg-web` 将 DWG 图纸转换为 DXF（内嵌 `DxfViewer`）或 SVG（内嵌 `ImageViewer`）后预览，支持两种转换模式、内嵌查看器选项透传、加载遮罩与加载进度配置，并透传就绪、加载进度、错误与模块加载失败事件。

## 基本用法

```vue
<dwg-viewer
  source="https://example.com/drawing.dwg"
  style="height: 500px"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<dwg-viewer
  :source="{ source: 'https://example.com/drawing.dwg', title: '装配图' }"
  style="height: 500px"
  mode="image"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<dwg-viewer
  :source="{
    source: 'https://example.com/drawing.dwg',
    fileEncoding: 'gbk',
    fonts: ['https://example.com/font.ttf'],
  }"
  mode="dxf"
  style="height: 500px"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为资源地址字符串、`Blob`、`ArrayBuffer`，或来源对象 `DwgViewerSource`。

| 字段            | 类型                            | 说明                                                                                                                                                                                                                                    |
| --------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`        | `Blob \| string \| ArrayBuffer` | 二进制文件本体：本地 `Blob`、`ArrayBuffer` 或资源地址（`string`）                                                                                                                                                                       |
| `fileEncoding`  | `string`                        | 图纸文件编码（如 `utf-8`、`gbk`）；缺省时按 `utf-8` 解析，透传给 DXF 查看器                                                                                                                                                             |
| `fonts`         | `string[] \| null`              | 自定义字体文件地址列表，透传给 DXF 查看器，按 DXF 文本样式中的字体名匹配，缺字时画布文字退化为占位字符；示例字体位于 `story/assets/font`，详见 [Load 选项](https://github.com/vagran/dxf-viewer/blob/master/docs/api.md#DxfViewer+Load) |
| `workerFactory` | `(() => Worker) \| null`        | 自定义 Web Worker 工厂，透传给 DXF 查看器；`null` 使用默认 Worker，详见 [Load 选项](https://github.com/vagran/dxf-viewer/blob/master/docs/api.md#DxfViewer+Load)                                                                        |
| `title`         | `string`                        | 标题，透传给图片查看器                                                                                                                                                                                                                  |

## Props

| 属性                 | 类型                                                  | 默认值    | 说明                                                                                                                                                                                                                               |
| -------------------- | ----------------------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`             | `DwgViewerSource \| Blob \| string \| ArrayBuffer`    | —         | DWG 图纸来源                                                                                                                                                                                                                       |
| `mode`               | `"dxf" \| "image"`                                    | `"dxf"`   | 预览方式：`"dxf"` 转换为 DXF 后由 DXF 查看器预览；`"image"` 转为 SVG 后由图片查看器预览                                                                                                                                            |
| `showLoading`        | `boolean`                                             | `true`    | 是否在预览区显示加载遮罩                                                                                                                                                                                                           |
| `loadingSize`        | `"small" \| "medium" \| "large" \| number`            | `"large"` | 加载指示器尺寸，可选尺寸档位或像素数值                                                                                                                                                                                             |
| `dxfViewerOptions`   | `Omit<DxfViewerProps, "source" \| "showProgressBar">` | 内置默认  | 透传给内嵌 DXF 查看器的属性（剔除受控 `source` 与进度条配置 `showProgressBar`）                                                                                                                                                  |
| `imageViewerOptions` | `Omit<ImageViewerProps, "source">`                    | 内置默认  | 透传给内嵌图片查看器（SVG 兜底预览）的属性（剔除受控 `source`）                                                                                                                                                                    |
| `contentLoader`      | `BinaryContentLoader<DwgViewerSource>`                | —         | 自定义内容加载器：根据来源读取并返回二进制内容（`ArrayBuffer`），缺省走内置读取逻辑；返回对象形式 `{ source, content }` 可携带 `fileEncoding`、`fonts`、`workerFactory`、`title` 等附加字段，仅返回 `ArrayBuffer` 无法携带这些字段 |

## Slots

插槽内容在加载遮罩关闭（`showLoading=false`）后的预览区渲染，替换对应模式下的默认内嵌预览器。

| 插槽    | 作用域参数    | 说明                                                                                          |
| ------- | ------------- | --------------------------------------------------------------------------------------------- |
| `dxf`   | `url: string` | `mode="dxf"` 时替换默认内嵌 DXF 预览器；`url` 为转换后图纸生成的预览地址                      |
| `image` | `url: string` | `mode="image"` 时替换默认内嵌图片预览器；`url` 为转换后 SVG 生成的预览地址                    |

## Events

| 事件                 | 载荷                                                                                          | 说明                                                                                                                                                                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ready`              | —                                                                                             | 图纸预览就绪后发出，同一来源仅触发一次                                                                                                                                                                                                                             |
| `error`              | `error: Error \| FetchResponseError`                                                          | 图纸加载或转换失败，`error` 为错误对象或响应描述                                                                                                                                                                                                                   |
| `progress`           | `(phase: "font" \| "fetch" \| "parse" \| "prepare" \| "convert", progressPercentage: number)` | 加载进度；`phase` 为当前阶段，`progressPercentage` 为进度百分比（0~100）。`fetch` 为文件地址（URL）下载阶段，传入本地 `Blob`/`ArrayBuffer` 时不触发；`"font" \| "parse" \| "prepare"` 仅 `dxf` 模式由内嵌 DXF 查看器回传；`convert` 为图纸转换阶段，两种模式均触发 |
| `empty-source`       | —                                                                                             | 来源为空，未进入加载流程                                                                                                                                                                                                                                           |
| `module-load-failed` | `(moduleName: string, error?: unknown)`                                                       | 依赖模块加载失败，`moduleName` 为模块标识                                                                                                                                                                                                                          |
</docs>
