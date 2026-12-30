<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import { jsonFixtures } from "../fixtures/json.ts";
import type {
  FetchResponseError,
  TextContentLoader,
  TextContentSource,
} from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenJson: string = "https://example.invalid/broken.json";

const first = jsonFixtures[0];

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (phase: "fetch" | "parse", loadingProgress: number): void =>
  logEvent("progress", { phase, loadingProgress });
const onModuleLoadFailed = (moduleName: string, error?: unknown): void =>
  logEvent("module-load-failed", { moduleName, error });
const onEmptySource = (): void => logEvent("empty-source", undefined);

// 自定义加载器：读取来源 JSON 后包裹一层自定义字段，验证 contentLoader 走通；返回值须为合法 JSON 文本
const shallowLoader: TextContentLoader<TextContentSource> = async (
  source,
  fileEncoding,
  onProgress,
  signal,
) => {
  const resolveText = async (src: unknown): Promise<string> => {
    if (isBlob(src)) {
      return await src.text();
    }
    if (isString(src)) {
      const response = await fetch(src, { signal });
      onProgress?.(0, Number.NaN);
      return await response.text();
    }
    if (isPlainObject(src)) {
      return resolveText((src as TextContentSource).source);
    }
    return new TextDecoder(fileEncoding).decode(src as ArrayBuffer);
  };

  const text = await resolveText(source);
  const data = JSON.parse(text);
  return JSON.stringify({ custom: true, data });
};

// 本地 Blob 内容，直接传入无需发起网络请求
const localJsonBlob = new Blob(
  ['{"store":{"name":"Sample.Cat Store","sku":42,"tags":["demo","viewer"]}}'],
  { type: "application/json; charset=utf-8" },
);
</script>

<template>
  <Story title="JsonViewer JSON 预览" :layout="{ type: 'single' }" group="data">
    <Variant
      v-for="(item, i) in jsonFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}`"
    >
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="item.source as string"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="指定文件编码（fileEncoding=utf-8）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="{ source: first.source, fileEncoding: 'utf-8' }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="本地 Blob 内容（不发起请求）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="localJsonBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 260px"
          :source="first.source as string"
          :content-loader="shallowLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="查看器属性（viewerProps：折叠 + 关闭复制）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="first.source as string"
          :viewer-props="{
            copyable: false,
            expanded: false,
            expandDepth: 2,
          }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="小尺寸加载指示器（loadingSize=small）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="first.source as string"
          loading-size="small"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏加载遮罩（showLoading=false）">
      <div>
        <json-viewer
          :source="first.source as string"
          :show-loading="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 200px"
          :source="''"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 200px"
          :source="brokenJson"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# JsonViewer JSON 预览

基于 [`vue3-json-viewer`](https://vjv-doc-qiuquanwu.vercel.app/#typescript%E6%94%AF%E6%8C%81) 的 JSON 预览组件，支持加载进度、文件编码、自定义内容加载器与查看器属性透传，并透传就绪、加载进度、错误与模块加载失败事件。

## 基本用法

```vue
<json-viewer
  source="https://example.com/data.json"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<json-viewer
  :source="{ source: 'https://example.com/data.json', fileEncoding: 'utf-8' }"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为地址字符串、本地 `Blob`/`ArrayBuffer`，或文本来源对象 `TextContentSource`。

| 字段           | 类型                            | 说明                                               |
| -------------- | ------------------------------- | -------------------------------------------------- |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：地址字符串、本地 `Blob` 或 `ArrayBuffer` |
| `fileEncoding` | `string`                        | 文本编码，可选；缺省时按默认编码解析               |

## Props

| 属性            | 类型                                                 | 默认值                                                | 说明                                                                                                                                                                                                                              |
| --------------- | ---------------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`        | `string \| Blob \| ArrayBuffer \| TextContentSource` | —                                                     | JSON 文本来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或文本来源对象（字段见「来源 `source`」）                                                                                                                                   |
| `showLoading`   | `boolean`                                            | `true`                                                | 是否在预览区显示加载遮罩                                                                                                                                                                                                          |
| `loadingSize`   | `"small" \| "medium" \| "large" \| number`           | `"large"`                                             | 加载指示器尺寸，可选尺寸档位或像素数值                                                                                                                                                                                            |
| `contentLoader` | `TextContentLoader<TextContentSource>`               | —                                                     | 自定义内容加载器：根据来源与编码读取并返回 JSON 文本，缺省走内置读取逻辑；返回的字符串 / `content` 须为合法 JSON，否则解析失败走 `error` 分支；返回对象形式 `{ source, content }` 可携带 `fileEncoding`，仅返回字符串无法携带编码 |
| `viewerProps`   | `Omit<Vue3JsonViewerProps, "value">`                 | `{ copyable: true, expanded: true, expandDepth: 10 }` | 透传给 `vue3-json-viewer` 的属性，受控的 `value` 由组件内部绑定并剔除                                                                                                                                                             |

## 事件

| 事件                 | 载荷                                                   | 说明                                                                                                                                                                                   |
| -------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ready`              | —                                                      | 内容渲染完成后发出，同一来源仅触发一次                                                                                                                                                 |
| `error`              | `error: Error \| FetchResponseError`                   | 内容加载或解析失败，`error` 为错误对象或响应描述                                                                                                                                       |
| `progress`           | `(phase: "fetch" \| "parse", loadingProgress: number)` | 读取进度；`phase` 为当前阶段（`fetch` 读取文件 / `parse` 解析 JSON），`loadingProgress` 为该阶段百分比（0~100）；`fetch` 为连续读取百分比，`parse` 仅在阶段开始与结束上报 `0` 与 `100` |
| `empty-source`       | —                                                      | 来源为空，未进入加载流程                                                                                                                                                               |
| `module-load-failed` | `(moduleName: string, error?: unknown)`                | `vue3-json-viewer` 依赖模块加载失败，`moduleName` 为模块标识                                                                                                                           |
</docs>
