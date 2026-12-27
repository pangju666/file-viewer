<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import TextViewer from "@/components/viewer/TextViewer.vue";
import { textFixtures } from "../fixtures/text.ts";
import type {
  FetchResponseError,
  TextContentLoader,
  TextContentSource,
  TextViewerSource,
} from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenText: string = "https://example.invalid/broken.txt";

const first = textFixtures[0];

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (processedSize: number, totalSize: number): void =>
  logEvent("progress", { processedSize, totalSize });
const onEmptySource = (): void => logEvent("empty-source", undefined);

// 自定义加载器：把行首补上行号，验证 contentLoader 走通
const numberedLoader: TextContentLoader<TextViewerSource> = async (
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
  return text
    .split("\n")
    .map((line, index) => `${String(index + 1).padStart(3, " ")} | ${line}`)
    .join("\n");
};

// 本地 Blob 内容，直接传入无需发起网络请求
const localTextBlob = new Blob(
  [
    "# 纯文本预览\n\n这是一段直接通过 `Blob` 传入的文本，**无需发起网络请求**即可预览。",
  ],
  { type: "text/plain; charset=utf-8" },
);
</script>

<template>
  <Story title="TextViewer 纯文本预览" :layout="{ type: 'single' }">
    <Variant
      v-for="(item, i) in textFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}：${item.name}（${item.mimeType}）`"
    >
      <div class="pangju-wh-100" style="height: 420px">
        <text-viewer
          :source="item.source as string"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="指定文件编码（fileEncoding=utf-8）">
      <div class="pangju-wh-100" style="height: 420px">
        <text-viewer
          :source="{ source: first.source, fileEncoding: 'utf-8' }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="本地 Blob 内容（不发起请求）">
      <div class="pangju-wh-100" style="height: 420px">
        <text-viewer
          :source="localTextBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div class="pangju-wh-100" style="height: 420px">
        <text-viewer
          :source="first.source as string"
          :content-loader="numberedLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div class="pangju-wh-100" style="height: 200px">
        <text-viewer
          :source="''"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div class="pangju-wh-100" style="height: 200px">
        <text-viewer
          :source="brokenText"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# TextViewer 纯文本预览

纯文本预览组件，支持文件编码、加载进度、自定义内容加载器与段落层级；组件内部按需加载 `highlight.js`，当来源携带 `language` 代码语言时，以代码视图（`n-code`）做语法高亮，否则以普通段落（`n-p`）渲染。透传就绪、加载进度、错误与空来源事件。

## 基本用法

```vue
<text-viewer
  source="https://example.com/doc.txt"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<text-viewer
  :source="{ source: 'https://example.com/doc.txt', fileEncoding: 'utf-8' }"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为地址字符串、本地 `Blob`/`ArrayBuffer`，或纯文本来源对象 `TextViewerSource`。

| 字段           | 类型                             | 说明                                                        |
| -------------- | -------------------------------- | ----------------------------------------------------------- |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：地址字符串、本地 `Blob` 或 `ArrayBuffer`          |
| `fileEncoding` | `string`                         | 文本编码，可选；缺省时按默认编码解析                        |
| `language`     | `string`                         | 代码在 `highlight.js` 中的语言，可选；用于代码视图语法高亮 |

## Props

| 属性                  | 类型                                     | 默认值        | 说明                                                                 |
| --------------------- | ---------------------------------------- | ------------- | -------------------------------------------------------------------- |
| `source`              | `string \| Blob \| ArrayBuffer \| TextViewerSource` | —             | 文本来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或来源对象（字段见「来源 `source`」） |
| `showProgressBar`     | `boolean`                                | `true`        | 是否显示加载进度条                                                   |
| `progressBarHeight`   | `number`                                 | 未设置        | 进度条高度（单位 px）                                                |
| `loadingText`         | `string`                                 | `"加载中..."` | 加载进度条文案                                                       |
| `contentLoader`       | `TextContentLoader<TextViewerSource>`   | —             | 自定义内容加载器：根据来源与编码读取并返回纯文本，缺省走内置读取逻辑；返回对象形式 `{ source, content }` 可携带 `fileEncoding` 与 `language`，仅返回字符串无法携带这些字段 |
| `depth`               | `1 \| 2 \| 3 \| "1" \| "2" \| "3"`      | 未设置        | 文本段落层级，仅普通段落视图生效                                     |
| `hljsMode`            | `"all" \| "register"`                    | `"all"`       | highlight.js 加载方式：`all` 全量包（内置全部语言），`register` 核心包 `lib/core`（按需注册语言）；**非响应式**，挂载后模块加载阶段读取，运行时变更不重新加载包 |
| `showCodeLineNumbers` | `boolean`                                | `true`        | 代码视图是否显示行号，仅代码视图生效                                 |
| `trimCode`            | `boolean`                                | `true`        | 代码视图是否去除代码首尾空白，仅代码视图生效                         |

## 事件

| 事件           | 载荷                                         | 说明                                                                 |
| -------------- | -------------------------------------------- | -------------------------------------------------------------------- |
| `ready`        | —                                            | 内容渲染完成后发出，同一来源仅触发一次                               |
| `error`        | `error: Error \| FetchResponseError`         | 内容加载或解析失败，`error` 为错误对象或响应描述                     |
| `progress`     | `(processedSize: number, totalSize: number)` | 读取进度；`processedSize`/`totalSize` 为已读取与总大小（字节），`totalSize` 未知为 `NaN` |
| `empty-source` | —                                            | 来源为空，未进入加载流程                                             |
</docs>
