<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import { ClipboardOutline } from "@vicons/ionicons5";
import TextViewer from "@/components/viewer/TextViewer.vue";
import { textFixtures } from "../fixtures/text.ts";
import type {
  FetchResponseError,
  FileItem,
  TextLinesProcessor,
  TextSource,
} from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenText: string = "https://example.invalid/broken.txt";

const fixtures = [...textFixtures];

const toTextSource = (item: FileItem): TextSource => ({
  source: item.source as string,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (processedSize: number, totalSize: number): void =>
  logEvent("progress", { processedSize, totalSize });
const onEmptySource = (): void => logEvent("empty-source", undefined);
const onCopySuccess = (): void => logEvent("copy-success", undefined);

// 自定义行批处理器：读取来源文本后按行切分，经 onBatch 推回，验证 processor 走通
const textProcessor: TextLinesProcessor<TextSource> = async (
  source,
  { fileEncoding },
  onBatch,
  reportProgress,
  signal,
) => {
  const resolveText = async (src: unknown): Promise<string> => {
    if (isBlob(src)) {
      return await src.text();
    }
    if (isString(src)) {
      const response = await fetch(src, { signal });
      reportProgress?.(0, Number.NaN);
      return await response.text();
    }
    if (isPlainObject(src)) {
      return resolveText((src as TextSource).source);
    }
    return new TextDecoder(fileEncoding).decode(src as ArrayBuffer);
  };

  const lines = (await resolveText(source)).split(/\r\n|\r|\n/);
  onBatch(lines);
};

// 本地 Blob 内容，直接传入无需发起网络请求
const localTextBlob = new Blob(
  [
    "纯文本预览\n\n这是一段直接通过 `Blob` 传入的文本，**无需发起网络请求**即可预览。",
  ],
  { type: "text/plain; charset=utf-8" },
);

// 内联纯文本，通过 `content` 直接传入，无需 `source` 或网络请求
const inlinePlainText =
  "通过 `content` 直接传入的纯文本，无需 `source` 或网络请求即可预览。";

// 内联代码片段，配合 `language` 指定高亮标识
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
      v-for="(item, i) in fixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}`"
    >
      <div>
        <text-viewer
          class="pangju-wh-100"
          style="height: 420px"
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
        <text-viewer
          :source="localTextBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义行批处理器（linesProcessor）">
      <div class="pangju-wh-100" style="height: 420px">
        <text-viewer
          :source="fixtures[0].source as string"
          :lines-processor="textProcessor"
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

    <Variant title="指定语言标识（language=javascript）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="{ content: inlineCodeText }"
          language="javascript"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="字号（fontSize=14）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="localTextBlob"
          :font-size="14"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="行高（lineHeight=2）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="localTextBlob"
          :line-height="2"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="可视行数（batchSize=20）">
      <div class="pangju-wh-100" style="height: 320px">
        <text-viewer
          :source="fixtures[0].source as string"
          :batch-size="20"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="关闭分批延迟（delayMs=0）">
      <div class="pangju-wh-100" style="height: 320px">
        <text-viewer
          :source="fixtures[0].source as string"
          :delay-ms="0"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="不去除首尾空白（trim=false）">
      <div class="pangju-wh-100" style="height: 240px">
        <text-viewer
          :source="{ content: inlineCodeText }"
          :trim="false"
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

按行流式读取的纯文本预览组件，基于 naive-ui `n-log` 分批推入渲染；支持文件编码、自定义行批处理器、字号/行高/可视行数、分批延迟与复制按钮，并透传就绪、加载进度、错误与空来源事件。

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

类型为地址字符串、本地 `Blob`/`ArrayBuffer`，或文本来源对象 `TextSource`。

| 字段           | 类型                            | 说明                                                                                |
| -------------- | ------------------------------- | ----------------------------------------------------------------------------------- |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：地址字符串、本地 `Blob` 或 `ArrayBuffer`；与 `content` 二选一             |
| `content`      | `string`                        | 内联文本内容；传入后直接作为预览文本，不再读取 `source`；与 `source` 二选一         |
| `fileEncoding` | `string`                       | 文本解码编码，仅对 `source`（地址 / `Blob` / `ArrayBuffer`）生效；缺省按 UTF-8 解析 |

## Props

| 属性                 | 类型                                                | 默认值        | 说明                                                                                                                                                                |
| -------------------- | --------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`             | `string \| Blob \| ArrayBuffer \| TextSource`      | —             | 文本来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或来源对象（字段见「来源 `source`」）                                                                              |
| `showProgressBar`    | `boolean`                                           | `true`        | 是否显示加载进度条                                                                                                                                                  |
| `progressBarHeight`  | `number`                                            | 未设置        | 进度条高度（单位 px）                                                                                                                                               |
| `linesProcessor`      | `TextLinesProcessor<TextSource>`                    | —             | 自定义行批处理器：读取文本来源并经回调按批推送行内容；第二参携带 `fileEncoding`、`batchSize`、`respectQuotes`；缺省走内置读取逻辑                                          |
| `batchSize`          | `number`                                            | `100`         | 透传给 NLog 的可视行数（`rows`）                                                                                                                                    |
| `hljsMode`           | `"all" \| "register" \| "none"`                     | `"all"`       | highlight.js 加载方式：`all` 全量包（内置全部语言），`register` 核心包 `lib/core`（按需注册语言），`none` 不加载高亮依赖；**非响应式**，挂载后模块加载阶段读取，运行时变更不重新加载包 |
| `language`           | `string`                                            | `Plaintext`   | 代码语言标识，透传给 NLog 的 `language`                                                                                                                             |
| `trim`               | `boolean`                                           | `true`        | 是否去除首尾空白                                                                                                                                                    |
| `fontSize`           | `number`                                            | `16`          | 日志字号（单位 px），透传给 NLog 的 `font-size`                                                                                                                     |
| `lineHeight`         | `number`                                            | `1.5`         | 日志行高（倍数），透传给 NLog 的 `line-height`                                                                                                                      |
| `delayMs`            | `number`                                            | `500`         | 每批行推入渲染前的延迟（毫秒），用于分批渲染节流；换代际中断时该延迟随 `AbortSignal` 取消                                                                          |
| `showCopy`           | `boolean`                                           | `true`        | 是否显示复制按钮（将当前预览文本复制到剪贴板）                                                                                                                      |
| `copyIcon`           | `Component`                                         | `CopyOutline` | 复制按钮图标组件（`@vicons/ionicons5`）                                                                                                                             |
| `onCopySuccess`      | `() => void`                                        | —             | 复制成功后的回调；传入后替代内置“复制成功”消息提示，缺省时弹出内置成功提示                                                                                          |
| `copyButtonTop`      | `string \| number`                                  | `16`          | 复制按钮距容器顶部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                                   |
| `copyButtonBottom`   | `string \| number`                                  | 未设置        | 复制按钮距容器底部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                                   |
| `copyButtonLeft`     | `string \| number`                                  | 未设置        | 复制按钮距容器左侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                                   |
| `copyButtonRight`    | `string \| number`                                  | `16`          | 复制按钮距容器右侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                                                                                   |

## Events

| 事件                 | 载荷                                         | 说明                                                                                     |
| -------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `ready`              | —                                            | 内容渲染完成后发出，同一来源仅触发一次                                                   |
| `error`             | `error: Error \| FetchResponseError`         | 内容加载或解析失败，`error` 为错误对象或响应描述                                         |
| `progress`           | `(processedSize: number, totalSize: number)` | 读取进度；`processedSize`/`totalSize` 为已读取与总大小（字节），`totalSize` 未知为 `NaN` |
| `empty-source`       | —                                            | 来源为空，未进入加载流程                                                                 |
| `module-load-failed` | `(moduleName: string, error?: unknown)`      | `highlight.js` 依赖模块加载失败，`moduleName` 为模块标识                                 |
</docs>
