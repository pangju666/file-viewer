<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import { ClipboardOutline } from "@vicons/ionicons5";
import TextViewer from "@/components/viewer/TextViewer.vue";
import { textFixtures } from "../fixtures/text.ts";
import type {
  FetchResponseError,
  FileItem,
  TextContentLoader,
  TextSource,
  TextViewerSource,
} from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenText: string = "https://example.invalid/broken.txt";

const first = textFixtures[0];

const toTextSource = (item: FileItem): TextViewerSource => ({
  source: item.source as string,
  language: item?.text?.language,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (processedSize: number, totalSize: number): void =>
  logEvent("progress", { processedSize, totalSize });
const onEmptySource = (): void => logEvent("empty-source", undefined);
const onCopySuccess = (): void => logEvent("copy-success", undefined);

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
      return resolveText((src as TextSource).source);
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

// 内联纯文本，通过 `content` 直接传入，无需 `source` 或网络请求
const inlinePlainText =
  "通过 `content` 直接传入的纯文本，无需 `source` 或网络请求即可预览。";

// 内联代码片段，配合 `language` 进入代码视图做语法高亮
const inlineCodeText =
  'const greeting = "Hello, world";\nconsole.log(greeting);\n';
</script>

<template>
  <Story
    title="TextViewer 纯文本预览"
    :layout="{ type: 'single' }"
    group="text"
  >
    <Variant
      v-for="(item, i) in textFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}`"
    >
      <div>
        <text-viewer
          class="pangju-wh-100"
          style="height: 420px"
          :auto-detect-language="false"
          :source="toTextSource(item)"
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

    <Variant title="代码视图（指定 language=javascript）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="{ content: inlineCodeText, language: 'javascript' }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏代码行号（showLineNumbers=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="{ content: inlineCodeText, language: 'javascript' }"
          :show-line-numbers="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏加载进度条（showProgressBar=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="localTextBlob"
          :show-progress-bar="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义进度条高度（progressBarHeight=6）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="localTextBlob"
          :progress-bar-height="6"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="不去除代码首尾空白（trim=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="{ content: inlineCodeText, language: 'javascript' }"
          :trim="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="关闭自动语言检测（autoDetectLanguage=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="{ content: inlineCodeText }"
          :auto-detect-language="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="内联文本（content）">
      <div class="pangju-wh-100" style="height: 200px">
        <text-viewer
          :source="{ content: inlinePlainText }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏复制按钮（showCopy=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="localTextBlob"
          :show-copy="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义复制成功回调（onCopySuccess）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="localTextBlob"
          :on-copy-success="onCopySuccess"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义复制按钮图标（copyIcon）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="localTextBlob"
          :copy-icon="ClipboardOutline"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="复制按钮位置偏移（copyButtonBottom + copyButtonLeft）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="localTextBlob"
          :copy-button-bottom="24"
          :copy-button-left="24"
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

纯文本预览组件，支持文件编码、加载进度与自定义内容加载器；组件内部按需加载 `highlight.js`，当来源携带 `language` 代码语言（或扩展名自动推断命中）时，以代码视图（`n-code`）做语法高亮，否则以普通段落（`pre.plain-text`）渲染。透传就绪、加载进度、错误与空来源事件。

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

| 字段           | 类型                            | 说明                                                                                |
| -------------- | ------------------------------- | ----------------------------------------------------------------------------------- |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：地址字符串、本地 `Blob` 或 `ArrayBuffer`；与 `content` 二选一             |
| `content`      | `string`                        | 内联文本内容；传入后直接作为预览文本，不再读取 `source`；与 `source` 二选一         |
| `fileEncoding` | `string`                        | 文本解码编码，仅对 `source`（地址 / `Blob` / `ArrayBuffer`）生效；缺省按 UTF-8 解析 |
| `language`     | `string`                        | 代码在 `highlight.js` 中的语言，可选；用于代码视图语法高亮                          |
| `extension`    | `string`                        | 文件扩展名（不含前导点）；未显式指定 `language` 且开启自动检测时，按该扩展名推断语言 |

## Props

| 属性                  | 类型                                                | 默认值        | 说明                                                                                                                                                            |
| --------------------- | --------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`              | `string \| Blob \| ArrayBuffer \| TextViewerSource` | —             | 文本来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或来源对象（字段见「来源 `source`」）                                                                          |
| `showProgressBar`     | `boolean`                                           | `true`        | 是否显示加载进度条                                                                                                                                              |
| `progressBarHeight`   | `number`                                            | 未设置        | 进度条高度（单位 px）                                                                                                                                           |
| `contentLoader`       | `TextContentLoader<TextViewerSource>`               | —             | 自定义内容加载器：根据来源与编码读取并返回纯文本，缺省走内置读取逻辑；来源附加字段（`fileEncoding`、`language`、`extension`）从传入的 `source` 读取，不由返回值携带 |
| `hljsMode`            | `"all" \| "register"`                               | `"all"`       | highlight.js 加载方式：`all` 全量包（内置全部语言），`register` 核心包 `lib/core`（按需注册语言）；**非响应式**，挂载后模块加载阶段读取，运行时变更不重新加载包 |
| `showLineNumbers`     | `boolean`                                           | `true`        | 代码视图是否显示行号，仅代码视图生效                                                                                                                            |
| `trim`                | `boolean`                                           | `true`        | 代码视图是否去除代码首尾空白，仅代码视图生效                                                                                                                    |
| `autoDetectLanguage`  | `boolean`                                           | `true`        | 未显式指定 `language` 时，是否根据文件扩展名自动推断代码语言；为 `false` 时跳过自动推断，仅使用来源指定的语言                                                   |
| `showCopy`            | `boolean`                                           | `true`        | 是否显示复制按钮（将当前预览文本复制到剪贴板）                                                                                                                  |
| `copyIcon`            | `Component`                                         | `CopyOutline` | 复制按钮图标组件（`@vicons/ionicons5`）                                                                                                                         |
| `onCopySuccess`       | `() => void`                                        | —             | 复制成功后的回调；传入后替代内置“复制成功”消息提示，缺省时弹出内置成功提示                                                                                      |
| `copyButtonTop`       | `string \| number`                                  | `16`          | 复制按钮距容器顶部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                               |
| `copyButtonBottom`    | `string \| number`                                  | 未设置        | 复制按钮距容器底部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                               |
| `copyButtonLeft`      | `string \| number`                                  | 未设置        | 复制按钮距容器左侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                               |
| `copyButtonRight`     | `string \| number`                                  | `16`          | 复制按钮距容器右侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                               |

## 事件

| 事件           | 载荷                                         | 说明                                                                                     |
| -------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `ready`        | —                                            | 内容渲染完成后发出，同一来源仅触发一次                                                   |
| `error`        | `error: Error \| FetchResponseError`         | 内容加载或解析失败，`error` 为错误对象或响应描述                                         |
| `progress`     | `(processedSize: number, totalSize: number)` | 读取进度；`processedSize`/`totalSize` 为已读取与总大小（字节），`totalSize` 未知为 `NaN` |
| `empty-source` | —                                            | 来源为空，未进入加载流程                                                                 |
| `module-load-failed` | `(moduleName: string, error?: unknown)` | `highlight.js` 依赖模块加载失败，`moduleName` 为模块标识 |
</docs>
