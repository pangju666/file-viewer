<script setup lang="ts">
import { h } from "vue";
import { logEvent } from "histoire/client";
import { NButton, NIcon } from "naive-ui";
import {
  DownloadOutline,
  FileTrayFullOutline,
  Folder,
  FolderOpenOutline,
} from "@vicons/ionicons5";
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";
import { compressionFixtures } from "../fixtures/compression.ts";
import type {
  CompressionArchiveTreeOption,
  FetchResponseError,
  ProgressCallback,
} from "@/types/common.ts";
// 与打包产物一致：把 worker bundle 作为资源地址导入，交给 libarchive.js 初始化
import libarchiveWorkerUrl from "libarchive.js/dist/worker-bundle.js?url";

// 无效地址，用于演示 error 分支
const brokenArchive: string = "https://example.invalid/broken.zip";

// 不被支持的归档后缀，单独用于 unsupported-type 示例，不混入默认遍历
const UNSUPPORTED_SUFFIXES = [".tar.bz2", ".tar.xz", ".gz"];
const supportedItems = compressionFixtures.filter(
  (item) =>
    !UNSUPPORTED_SUFFIXES.some((suffix) =>
      String(item.originalName).endsWith(suffix),
    ),
);
const first = supportedItems[2];
// .tar.bz2 的扩展名（bz2）不在支持列表，用于演示 unsupported-type 分支
const unsupportedArchive = compressionFixtures.find((item) =>
  String(item.originalName).endsWith(".tar.bz2"),
)!;

const visualScrollFixtures = compressionFixtures[1];

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (
  phase: "fetch" | "parse" | "extract" | "build",
  progressPercentage?: number,
): void => logEvent("progress", { phase, progressPercentage });
const onModuleLoadFailed = (moduleName: string, error?: unknown): void =>
  logEvent("module-load-failed", { moduleName, error });
const onUnsupportedType = (): void => logEvent("unsupported-type", undefined);
const onClickFile = (
  file: File,
  mimeType?: string,
  extension?: string,
  fileEncoding?: string,
): void =>
  logEvent("click-file", {
    name: file.name,
    mimeType,
    extension,
    fileEncoding,
  });

// 自定义下载：拦截内置下载，仅记录选中的文件，验证 customDownload 走通
const onCustomDownload = (file: File): void =>
  logEvent("custom-download", { name: file.name, size: file.size });

// 自定义文件加载器：读取来源后规整为压缩文件 File，验证 fileLoader 走通
const fileLoader = async (
  source: string | Blob | ArrayBuffer,
  mimeType?: string,
  onProgress?: ProgressCallback,
): Promise<File> => {
  if (typeof source === "string") {
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error(`请求失败：HTTP ${response.status}`);
    }
    onProgress?.(0, Number.NaN);
    const bytes = await response.blob();
    return new File([bytes], "archive", { type: mimeType || bytes.type });
  }
  return source instanceof File
    ? source
    : new File([source], "archive", { type: mimeType });
};

// 自定义文件类型探测：优先沿用文件自身 MIME，缺失时兜底为 octet-stream
const detectFileType = (file: File): string =>
  file.type || "application/octet-stream";

// 自定义文件夹图标：折叠态用 Folder，展开态用 FolderOpenOutline
const renderFolderIcon = (_entryName: string, isCollapse: boolean) =>
  h(NIcon, null, {
    default: () => h(isCollapse ? Folder : FolderOpenOutline),
  });

// 自定义文件图标
const renderFileIcon = (_entryName: string, _file: File) =>
  h(NIcon, null, {
    default: () => h(FileTrayFullOutline),
  });

// 自定义节点后缀：仅叶子文件节点渲染下载按钮，点击回传自定义下载回调
const renderSuffix = (option: CompressionArchiveTreeOption) => {
  if (!option.isLeaf || !option.file) {
    return undefined;
  }
  return h(
    NButton,
    {
      text: true,
      style: { fontSize: "24px", margin: "0 8px" },
      onClick: (event: Event) => {
        event?.stopPropagation();
        onCustomDownload(option.file as File);
      },
    },
    { default: () => h(NIcon, { component: DownloadOutline }) },
  );
};
</script>

<template>
  <Story
    title="CompressionViewer 压缩包预览"
    :layout="{ type: 'single' }"
    group="compression"
  >
    <Variant
      v-for="item in supportedItems"
      :key="item.originalName"
      :title="item.name"
    >
      <div>
        <compression-viewer
          style="height: 500px"
          :source="item.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
          @click-file="onClickFile"
        />
      </div>
    </Variant>

    <Variant title="手风琴模式（accordion=true）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :accordion="true"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="显示节点连接线（showLine=true）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :show-line="true"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="隐藏加载遮罩（showLoading=false）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :show-loading="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="加载指示器尺寸（loadingSize=medium）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          loading-size="medium"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="树节点缩进（indent=40）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :indent="40"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义文件加载器（fileLoader）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :file-loader="fileLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="关闭自动类型探测（autoDetectType=false）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :auto-detect-type="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义文件类型探测（detectFileType）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :detect-file-type="detectFileType"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义节点图标与后缀（renderFolderIcon / renderFileIcon / renderSuffix）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :render-folder-icon="renderFolderIcon"
          :render-file-icon="renderFileIcon"
          :render-suffix="renderSuffix"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义整树渲染（default 插槽）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        >
          <template #default="{ data }">
            <ul style="padding: 12px; margin: 0; list-style: none">
              <li v-for="node in data" :key="node.entryName">
                {{ node.entryName }}
              </li>
            </ul>
          </template>
        </compression-viewer>
      </div>
    </Variant>

    <Variant title="默认折叠节点（defaultExpandAll=false）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :default-expand-all="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="虚拟滚动（virtualScroll=true，需固定容器高度）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="visualScrollFixtures.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :virtual-scroll="true"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="节点名称窄宽度截断（labelMaxWidth=80，未开启虚拟滚动）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :label-max-width="80"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="节点名称不省略（ellipsis=false）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :ellipsis="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="横向滚动（窄容器，长条目/层级撑开横向滚动条）">
      <div>
        <compression-viewer
          style="width: 150px; height: 500px"
          :source="visualScrollFixtures.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="隐藏内置下载按钮（showDownload=false）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :show-download="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="自定义下载处理（customDownload）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="first.source as string"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          :custom-download="onCustomDownload"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="不支持格式（unsupported-type 事件）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="{
            source: unsupportedArchive.source as string,
            mimeType: unsupportedArchive.mimeType,
          }"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          @ready="onReady"
          @error="onError"
          @unsupported-type="onUnsupportedType"
        />
      </div>
    </Variant>

    <Variant title="加载失败（error 事件）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="brokenArchive"
          :archive-options="{ workerUrl: libarchiveWorkerUrl }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div>
        <compression-viewer
          style="height: 500px"
          :source="''"
          @ready="onReady"
          @error="onError"
          @empty-source="logEvent('empty-source', undefined)"
        />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# CompressionViewer 压缩包预览

基于 [`libarchive.js`](https://www.npmjs.com/package/libarchive.js)（WebAssembly）解压归档并以树形结构展示条目，支持手风琴展开、节点连接线、虚拟滚动、自定义文件加载器与自定义下载，并透传就绪、加载进度、错误、加密提示与模块加载失败事件。

## 基本用法

```vue
<compression-viewer
  source="https://example.com/archive.zip"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<compression-viewer
  :source="{ source: 'https://example.com/archive.zip', password: '123456' }"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为地址字符串、`File`、`Blob`、`ArrayBuffer`，或来源对象 `CompressionViewerSource`。

| 字段       | 类型                                    | 说明                                                                             |
| ---------- | --------------------------------------- | -------------------------------------------------------------------------------- |
| `source`   | `File \| Blob \| ArrayBuffer \| string` | 压缩包本体：本地 `File`、`Blob`、`ArrayBuffer` 或资源地址（string）              |
| `mimeType` | `string`                                | 文件 MIME 类型；非空时优先采用，跳过响应头与二进制内容嗅探；缺省时由内容嗅探推断 |
| `password` | `string`                                | 加密压缩包的解压密码；缺省时遇到加密包触发 `password-required` 事件              |

> 受 libarchive.js wasm 能力限制，加密 7z（AES-7z）的解密/解压可能失败。

## Props

| 属性               | 类型                                                                                       | 默认值                                                 | 说明                                                                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`           | `CompressionViewerSource \| Blob \| File \| ArrayBuffer \| string`                         | —                                                      | 压缩包来源：地址字符串、`File`、`Blob`、`ArrayBuffer` 或来源对象                                                                                                        |
| `showLoading`      | `boolean`                                                                                  | `true`                                                 | 是否在预览区显示加载遮罩                                                                                                                                                |
| `loadingSize`      | `"small" \| "medium" \| "large" \| number`                                                 | `"large"`                                              | 加载指示器尺寸，可选尺寸档位或像素数值                                                                                                                                  |
| `indent`           | `number`                                                                                   | —                                                      | 树节点层级缩进宽度（单位 px），透传给树（`n-tree`）的 `indent` 属性，缺省沿用 `n-tree` 默认值 `24`                                                                      |
| `fileLoader`       | `(source: string \| Blob \| ArrayBuffer, mimeType?, onProgress?) => File \| Promise<File>` | —                                                      | 自定义压缩文件加载器；缺省走内置读取与规整逻辑                                                                                                                          |
| `defaultExpandAll` | `boolean`                                                                                  | `true`                                                 | 是否默认展开全部树节点                                                                                                                                                  |
| `showDownload`     | `boolean`                                                                                  | `true`                                                 | 是否显示文件节点内置的下载后缀按钮；`renderSuffix` 自定义后缀仍可覆盖                                                                                                   |
| `autoDetectType`   | `boolean`                                                                                  | `true`                                                 | 文件自身类型为空或为 `application/octet-stream` 时，是否自动探测 MIME                                                                                                   |
| `detectFileType`   | `(file: File) => string \| Promise<string>`                                                | —                                                      | 自定义文件类型探测函数；仅 `autoDetectType` 为 `true` 时生效，缺省用内置 magic bytes 嗅探                                                                               |
| `customDownload`   | `(file: File) => void`                                                                     | —                                                      | 点击文件节点下载按钮时的自定义下载处理；缺省使用内置方式（创建临时 Object URL 下载）                                                                                    |
| `renderFolderIcon` | `(entryName, isCollapse) => VNodeChild`                                                    | 内置图标                                               | 自定义文件夹图标渲染函数                                                                                                                                                |
| `renderFileIcon`   | `(entryName, file, mimeType?, extension?) => VNodeChild`                                   | 内置图标                                               | 自定义文件图标渲染函数                                                                                                                                                  |
| `renderSuffix`     | `(option: CompressionArchiveTreeOption) => VNodeChild`                                     | 文件节点内置下载按钮                                   | 自定义树节点后缀内容渲染函数；缺省为文件节点渲染下载按钮，非文件节点不渲染                                                                                              |
| `archiveOptions`   | `ArchiveOptions`                                                                           | `{ workerUrl: "libarchive.js/dist/worker-bundle.js" }` | libarchive.js 初始化配置，用于指定 worker 脚本地址等参数，详见 [libarchive.js](https://www.npmjs.com/package/libarchive.js)                                             |
| `accordion`        | `boolean`                                                                                  | `false`                                                | 是否启用手风琴模式（同一时间仅展开一个同级节点）                                                                                                                        |
| `showLine`         | `boolean`                                                                                  | `false`                                                | 是否展示树节点之间的连接线                                                                                                                                              |
| `virtualScroll`    | `boolean`                                                                                  | `false`                                                | 是否启用树节点虚拟滚动；开启后需通过 CSS 为组件设置固定容器高度，否则虚拟列表无法正确计算可视区                                                                         |
| `labelMaxWidth`    | `number`                                                                                   | `240`                                                  | 树节点名称文本的最大宽度（单位 px），主要用于限制长名称占用宽度、避免条目撑宽整行以配合横向滚动布局；仅在未开启虚拟滚动时生效，开启虚拟滚动后名称宽度由虚拟列表布局控制 |
| `ellipsis`         | `boolean`                                                                                  | `true`                                                 | 是否开启树节点名称省略；开启 `virtualScroll` 时无论本项取值名称均按省略组件渲染，但不受 `labelMaxWidth` 宽度约束                                                        |

## Slots

| 插槽      | 作用域参数                             | 说明                                                                                            |
| --------- | -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `default` | `data: CompressionArchiveTreeOption[]` | 整树自定义渲染插槽；传入后替换内置树形展示，`data` 为解析后的顶层条目树节点数组，可据此自行渲染 |

## Events

| 事件                 | 载荷                                                                           | 说明                                                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ready`              | —                                                                              | 压缩包解析完成、文件树渲染就绪，同一来源仅触发一次                                                                                                                                         |
| `error`              | `error: Error \| FetchResponseError`                                           | 解析或加载出错；因切源/卸载被中断的请求不会触发本事件                                                                                                                                      |
| `empty-source`       | —                                                                              | 文件来源为空，未进入加载流程                                                                                                                                                               |
| `unsupported-type`   | —                                                                              | 文件类型不被当前预览方式支持                                                                                                                                                               |
| `password-required`  | —                                                                              | 压缩包已加密，但未提供可用密码（或来源为纯地址/Blob 无法携带密码），需要外部输入密码                                                                                                       |
| `module-load-failed` | `(moduleName: string, error?: unknown)`                                        | 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误                                                                                                                              |
| `progress`           | `(phase: "fetch" \| "parse" \| "extract" \| "build", loadingProgress: number)` | 加载进度；`phase` 为加载阶段，`loadingProgress` 为该阶段百分比；`fetch` 为地址下载连续进度（本地 `Blob`/`File` 不触发），`parse`/`extract`/`build` 拿不到分段进度，以 `0` 开始、`100` 结束 |
| `click-file`         | `(file: File, mimeType?: string, extension?: string, fileEncoding?: string)`   | 点击文件节点触发，回传文件对象、MIME 类型、扩展名与文件编码                                                                                                                                |
</docs>
