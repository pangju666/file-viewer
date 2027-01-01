<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";
import { markdownFixtures } from "../fixtures/markdown.ts";
import type {
  FetchResponseError,
  TextContentLoader,
  TextSource,
} from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenMarkdown: string = "https://example.invalid/broken.md";

const first = markdownFixtures[0];

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (phase: "fetch" | "render", loadingProgress: number): void =>
  logEvent("progress", { phase, loadingProgress });
const onModuleLoadFailed = (moduleName: string, error?: unknown): void =>
  logEvent("module-load-failed", { moduleName, error });
const onEmptySource = (): void => logEvent("empty-source", undefined);

// 自定义加载器：读取来源文本后追加一段引用前言，验证 contentLoader 走通
const prefixedLoader: TextContentLoader<TextSource> = async (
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
      return resolveText((src as TextSource).source);
    }
    return new TextDecoder(fileEncoding).decode(src as ArrayBuffer);
  };

  const text = await resolveText(source);
  return `> 由 contentLoader 注入的前言（编码：${fileEncoding}）\n\n${text}`;
};

// 本地 Blob 内容，直接传入无需发起网络请求
const localMarkdownBlob = new Blob(
  [
    "# 本地 Blob 内容\n\n这是一段直接通过 `Blob` 传入的 Markdown，**无需发起网络请求**即可预览。",
  ],
  { type: "text/markdown; charset=utf-8" },
);

// 内联 Markdown 文本，通过 `content` 直接传入，无需 `source` 或网络请求
const inlineMarkdownText =
  "# 内联 Markdown\n\n通过 `content` 直接传入的 **Markdown** 文本，无需 `source` 或网络请求即可预览。";
</script>

<template>
  <Story
    title="MarkdownViewer Markdown 预览"
    :layout="{ type: 'single' }"
    group="document"
  >
    <Variant
      v-for="(item, i) in markdownFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}：${item.name}（${item.mimeType}）`"
    >
      <div>
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
          :source="item.source as string"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="目录宽度 220px（catalogWidth）">
      <div>
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
          :source="first.source as string"
          :catalog-width="220"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="关闭目录（showCatalog=false）">
      <div>
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
          :source="first.source as string"
          :show-catalog="false"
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
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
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
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
          :source="localMarkdownBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="内联文本（content）">
      <div>
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="{ content: inlineMarkdownText }"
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
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
          :source="first.source as string"
          :content-loader="prefixedLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="透传 md-editor-v3 属性（viewerProps，代码折叠 + 行号）">
      <div>
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
          :source="first.source as string"
          :viewer-props="{ codeFoldable: true, showCodeRowNumber: true }"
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
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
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
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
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
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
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
        <markdown-viewer
          class="pangju-wh-100"
          style="height: 640px"
          :source="brokenMarkdown"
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
# MarkdownViewer Markdown 预览

基于 [`md-editor-v3`](https://imzbf.github.io/md-editor-v3/zh-CN/api#%F0%9F%94%96%20MdPreview%20Props) 的 Markdown 预览组件，支持目录开关与宽度、加载进度、文件编码、自定义内容加载器与查看器属性透传，并透传就绪、加载进度、错误与模块加载失败事件。

## 基本用法

```vue
<markdown-viewer
  source="https://example.com/doc.md"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<markdown-viewer
  :source="{ source: 'https://example.com/doc.md', fileEncoding: 'utf-8' }"
  :show-catalog="false"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为地址字符串、本地 `Blob`/`ArrayBuffer`，或文本来源对象 `TextSource`。

| 字段           | 类型                            | 说明                                                                                |
| -------------- | ------------------------------- | ----------------------------------------------------------------------------------- |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：地址字符串、本地 `Blob` 或 `ArrayBuffer`；与 `content` 二选一             |
| `content`      | `string`                        | 内联文本内容；传入后直接作为预览文本，不再读取 `source`；与 `source` 二选一         |
| `fileEncoding` | `string`                        | 文本解码编码，仅对 `source`（地址 / `Blob` / `ArrayBuffer`）生效；缺省按 UTF-8 解析 |

## Props

| 属性            | 类型                                                       | 默认值    | 说明                                                                                                |
| --------------- | ---------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `source`        | `string \| Blob \| ArrayBuffer \| TextSource`              | —         | Markdown 文本来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或文本来源对象（字段见「来源 `source`」） |
| `showLoading`   | `boolean`                                                  | `true`    | 是否在预览区显示加载遮罩                                                                            |
| `loadingSize`   | `"small" \| "medium" \| "large" \| number`                 | `"large"` | 加载指示器尺寸，可选尺寸档位或像素数值                                                              |
| `showCatalog`   | `boolean`                                                  | `true`    | 是否展示文章目录                                                                                    |
| `catalogWidth`  | `number \| string`                                         | `350`     | 目录宽度（px 或合法 CSS 长度）                                                                      |
| `contentLoader` | `TextContentLoader<TextSource>`                            | —         | 自定义内容加载器：根据来源与编码读取并返回 Markdown 文本，缺省走内置读取逻辑                        |
| `viewerProps`   | `Omit<MdPreviewProps, "id" \| "modelValue" \| "editorId">` | —         | 透传给 `md-editor-v3` 的属性；正文 `modelValue` 由组件内部固定绑定并剔除编辑交互相关属性            |

## Events

| 事件                 | 载荷                                                    | 说明                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ready`              | —                                                       | 内容渲染完成后发出，同一来源仅触发一次                                                                                                                                                  |
| `error`              | `error: Error \| FetchResponseError`                    | 内容加载或解析失败，`error` 为错误对象或响应描述                                                                                                                                        |
| `progress`           | `(phase: "fetch" \| "render", loadingProgress: number)` | 读取进度；`phase` 为当前阶段（`fetch` 读取文件 / `render` 渲染文档），`loadingProgress` 为该阶段百分比（0~100）；`fetch` 为连续读取百分比，`render` 仅在阶段开始与结束上报 `0` 与 `100` |
| `empty-source`       | —                                                       | 来源为空，未进入加载流程                                                                                                                                                                |
| `module-load-failed` | `(moduleName: string, error?: unknown)`                 | `md-editor-v3` 依赖模块加载失败，`moduleName` 为模块标识                                                                                                                                |
</docs>
