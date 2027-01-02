<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import { ClipboardOutline } from "@vicons/ionicons5";
import CodeViewer from "@/components/viewer/CodeViewer.vue";
import { textFixtures } from "../fixtures/text.ts";
import type {
  CodeViewerSource,
  FetchResponseError,
  FileItem,
  TextContentLoader,
  TextSource,
} from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenCode: string = "https://example.invalid/broken.js";

const fixtures = [...textFixtures];

const toCodeSource = (item: FileItem): CodeViewerSource => ({
  source: item.source as string,
  language: item?.code?.language,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (processedSize: number, totalSize: number): void =>
  logEvent("progress", { processedSize, totalSize });
const onEmptySource = (): void => logEvent("empty-source", undefined);
const onCopySuccess = (): void => logEvent("copy-success", undefined);

// 自定义内容加载器：读取来源文本后整段返回，验证 contentLoader 走通
const codeLoader: TextContentLoader<CodeViewerSource> = async (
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

  return await resolveText(source);
};

// 本地代码片段，直接传入无需发起网络请求
const localCodeBlob = new Blob(
  [
    "function greet(name) {\n  return `Hello, ${name}`;\n}\n\nconsole.log(greet('world'));\n",
  ],
  { type: "text/javascript; charset=utf-8" },
);

// 内联代码片段，配合 `language` 指定高亮标识
const inlineCodeText =
  "function add(a, b) {\n  return a + b;\n}\n\nconsole.log(add(1, 2));\n";
</script>

<template>
  <Story title="CodeViewer 代码预览" :layout="{ type: 'single' }" group="text">
    <Variant
      v-for="(item, i) in fixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}`"
    >
      <div>
        <code-viewer
          class="pangju-wh-100"
          style="height: 420px"
          :source="toCodeSource(item)"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="指定文件编码（fileEncoding=utf-8）">
      <div class="pangju-wh-100" style="height: 420px">
        <code-viewer
          :source="{ source: fixtures[0].source, fileEncoding: 'utf-8' }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="本地 Blob 内容（不发起请求）">
      <div class="pangju-wh-100" style="height: 420px">
        <code-viewer
          :source="localCodeBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div class="pangju-wh-100" style="height: 420px">
        <code-viewer
          :source="fixtures[2].source as string"
          :content-loader="codeLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="内联代码（content + language=javascript）">
      <div class="pangju-wh-100" style="height: 240px">
        <code-viewer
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
        <code-viewer
          :source="{ content: inlineCodeText, language: 'javascript' }"
          :show-line-numbers="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="不去除首尾空白（trim=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <code-viewer
          :source="{ content: inlineCodeText, language: 'javascript' }"
          :trim="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="核心包按需注册语言（hljsMode=register）">
      <div class="pangju-wh-100" style="height: 240px">
        <code-viewer
          :source="{ content: inlineCodeText, language: 'javascript' }"
          hljs-mode="register"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="关闭自动语言检测（autoDetectLanguage=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <code-viewer
          :source="localCodeBlob"
          :auto-detect-language="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏加载进度条（showProgressBar=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <code-viewer
          :source="localCodeBlob"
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
        <code-viewer
          :source="localCodeBlob"
          :progress-bar-height="6"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏复制按钮（showCopy=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <code-viewer
          :source="localCodeBlob"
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
        <code-viewer
          :source="localCodeBlob"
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
        <code-viewer
          :source="localCodeBlob"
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
        <code-viewer
          :source="localCodeBlob"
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
        <code-viewer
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
        <code-viewer
          :source="brokenCode"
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
# CodeViewer 代码预览

基于 naive-ui `n-code` 的代码预览组件，整段读取文本后按指定或自动推断的语言做语法高亮；支持自定义内容加载器、行号开关、首尾空白处理、highlight.js 加载方式与复制按钮，并透传就绪、加载进度、错误与空来源事件。未命中代码语言时不渲染代码视图。

## 基本用法

```vue
<code-viewer
  source="https://example.com/sample.js"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<code-viewer
  :source="{ source: 'https://example.com/sample.sql', language: 'sql' }"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为地址字符串、本地 `Blob`/`ArrayBuffer`，或代码来源对象 `CodeViewerSource`。

| 字段           | 类型                            | 说明                                                                                 |
| -------------- | ------------------------------- | ------------------------------------------------------------------------------------ |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：地址字符串、本地 `Blob` 或 `ArrayBuffer`；与 `content` 二选一              |
| `content`      | `string`                        | 内联代码内容；传入后直接作为预览文本，不再读取 `source`；与 `source` 二选一          |
| `fileEncoding` | `string`                        | 文本解码编码，仅对 `source`（地址 / `Blob` / `ArrayBuffer`）生效；缺省按 UTF-8 解析  |
| `language`     | `string`                        | 代码在 `highlight.js` 中的语言，可选；显式指定后优先于扩展名自动推断                 |
| `extension`    | `string`                        | 文件扩展名（不含前导点）；未显式指定 `language` 且开启自动检测时，按该扩展名推断语言 |

## Props

| 属性                 | 类型                                                | 默认值        | 说明                                                                                                                                                            |
| -------------------- | --------------------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`             | `string \| Blob \| ArrayBuffer \| CodeViewerSource` | —             | 代码来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或来源对象（字段见「来源 `source`」）                                                                          |
| `showProgressBar`    | `boolean`                                           | `true`        | 是否显示加载进度条                                                                                                                                              |
| `progressBarHeight`  | `number`                                            | 未设置        | 进度条高度（单位 px）                                                                                                                                           |
| `contentLoader`      | `TextContentLoader<CodeViewerSource>`               | —             | 自定义内容加载器：根据来源与文件编码读取并返回纯文本，可异步；返回值作为展示内容，缺省走内置读取逻辑                                                            |
| `showLineNumbers`    | `boolean`                                           | `true`        | 是否显示代码行号                                                                                                                                                |
| `trim`               | `boolean`                                           | `true`        | 是否去除代码首尾空白                                                                                                                                            |
| `hljsMode`           | `"all" \| "register"`                               | `"all"`       | highlight.js 加载方式：`all` 全量包（内置全部语言），`register` 核心包 `lib/core`（按需注册语言）；**非响应式**，挂载后模块加载阶段读取，运行时变更不重新加载包 |
| `autoDetectLanguage` | `boolean`                                           | `true`        | 未显式指定 `language` 时，是否根据文件扩展名自动推断代码语言；为 `false` 时跳过自动推断，仅使用来源指定的语言                                                   |
| `showCopy`           | `boolean`                                           | `true`        | 是否显示复制按钮（将当前预览文本复制到剪贴板）                                                                                                                  |
| `copyIcon`           | `Component`                                         | `CopyOutline` | 复制按钮图标组件（`@vicons/ionicons5`）                                                                                                                         |
| `onCopySuccess`      | `() => void`                                        | —             | 复制成功后的回调；传入后替代内置“复制成功”消息提示，缺省时弹出内置成功提示                                                                                      |
| `copyButtonTop`      | `string \| number`                                  | `16`          | 复制按钮距容器顶部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                               |
| `copyButtonBottom`   | `string \| number`                                  | 未设置        | 复制按钮距容器底部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                               |
| `copyButtonLeft`     | `string \| number`                                  | 未设置        | 复制按钮距容器左侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                               |
| `copyButtonRight`    | `string \| number`                                  | `16`          | 复制按钮距容器右侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                               |

## Events

| 事件                 | 载荷                                         | 说明                                                                                     |
| -------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `ready`              | —                                            | 代码渲染完成后发出，同一来源仅触发一次                                                   |
| `error`              | `error: Error \| FetchResponseError`         | 内容加载或解析失败，`error` 为错误对象或响应描述                                         |
| `progress`           | `(processedSize: number, totalSize: number)` | 读取进度；`processedSize`/`totalSize` 为已读取与总大小（字节），`totalSize` 未知为 `NaN` |
| `empty-source`       | —                                            | 来源为空，未进入加载流程                                                                 |
| `module-load-failed` | `(moduleName: string, error?: unknown)`      | `highlight.js` 依赖模块加载失败，`moduleName` 为模块标识                                 |
</docs>
