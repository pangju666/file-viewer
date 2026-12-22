# @pangju666/file-viewer

基于 `Vue 3` 和 [`Naive UI`](https://www.naiveui.com/zh-CN/os-theme/docs/introduction) 打造的高集成度文件预览组件库，集成图片、视频、音频、PDF、Office、3D 模型、Markdown、JSON、纯文本、DXF 图纸等常用格式的预览能力，提供统一且高度可定制的交互体验。

## ✨ 特性

- **多格式集成**：图片、视频、音频、PDF、Office、3D 模型、Markdown、JSON、纯文本、DXF 图纸一站式预览。
- **列表 + 预览联动**：`FileViewer` 内置文件列表与预览面板，支持本地数据与分页加载两种模式。
- **按需加载**：各预览类型对应的外部依赖在使用时才动态加载；可通过 `preloadModules` 预热以提升首次预览速度。
- **可配置**：每类预览都提供细化配置（封面、工具栏、目录、播放器属性等），并支持自定义插槽覆盖渲染。
- **类型友好**：完整 TypeScript 类型定义，配置项与数据结构均带注释。

## 📂 支持的文件类型

| 类型     | 扩展名                                                                             |
| -------- | ---------------------------------------------------------------------------------- |
| 图片     | `.jpg` `.jpeg` `.png` `.gif` `.bmp` `.svg` `.webp` `.avif` `.ico`                  |
| 视频     | `.mp4` `.webm` `.m3u8`                                                             |
| 音频     | `.mp3` `.m4a` `.aac` `.ogg` `.wav` `.webm` `.opus` `.flac`                         |
| PDF      | `.pdf`                                                                             |
| Office   | `.doc` `.docx` `.xls` `.xlsx` `.ppt` `.pptx`                                       |
| 3D 模型  | `.glb` `.gltf` `.obj` `.stl` `.usda` `.usd` `.usdz` `.usdc` `.ply` `.splat` `.spz` |
| DXF 图纸 | `.dxf`                                                                             |
| JSON     | `.json`                                                                            |
| Markdown | `.md` `.markdown` `.markdn` `.mdown`                                               |
| 纯文本   | `.txt` `.text`                                                                     |

> 类型识别优先依据 `FileItem.mimeType`；缺失时可按文件名扩展名兜底识别。未命中内置规则时会渲染 `UnknownViewer` 占位组件。

## 在线示例

![预览图](docs-images/file-viewer.webp)

- [在线示例](https://pangju666.github.io/file-viewer-demo/)
- [示例源码](https://github.com/pangju666/file-viewer-demo/blob/master/src/components/FileView.vue)

## 📦 安装

```bash
pnpm add @pangju666/file-viewer
# 或
yarn add @pangju666/file-viewer
# 或
npm install @pangju666/file-viewer
```

### 按需安装的外部依赖

各预览类型对应的第三方库为**可选 peer 依赖**，仅在用到对应类型时安装即可，未使用的类型无需引入：

| 预览类型                        | 可选依赖                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------- |
| 图片                            | `viewerjs`                                                                   |
| 音频 / 视频                     | `@videojs/html`                                                              |
| 3D 模型                         | `@babylonjs/core` `@babylonjs/lite` `@babylonjs/loaders` `@babylonjs/viewer` |
| DXF 图纸                        | `three` `dxf-viewer`                                                         |
| Markdown                        | `md-editor-v3`                                                               |
| JSON                            | `vue3-json-viewer`                                                           |
| Office / PDF（OnlyOffice 模式） | `@onlyoffice/document-editor-vue`                                            |

> 运行时基础依赖（`vue`、`naive-ui` 等）已随包安装，`vue` 需作为宿主环境提供。

## 🚀 快速开始

### 全局注册

```javascript
import { createApp } from "vue";
import App from "./App.vue";
import FileViewer from "@pangju666/file-viewer";
import "@pangju666/file-viewer/index.css";

const app = createApp(App);
app.use(FileViewer);
app.mount("#app");
```

### 局部引入：文件列表 + 预览联动

```vue
<template>
  <file-viewer :data="fileItems" class="pangju-wh-100" />
</template>

<script setup>
import { ref } from "vue";
import { FileViewer } from "@pangju666/file-viewer";
import "@pangju666/file-viewer/index.css";

const fileItems = ref([
  {
    source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
    mimeType: "application/pdf",
    name: "Sample A4 PDF",
    type: "PDF文档",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    tags: ["测试文件", "示例 PDF"],
    size: 10000000,
    descriptions: [
      { label: "创建日期", content: "2026-03-18" },
      { label: "创建作者", content: "胖橘" },
    ],
  },
]);
</script>
```

### 分页加载模式

```vue
<template>
  <file-viewer :on-load="onLoad" class="pangju-wh-100" />
</template>

<script setup>
import { FileViewer } from "@pangju666/file-viewer";
import "@pangju666/file-viewer/index.css";

const onLoad = (page, types, keyword) => {
  // 从服务端获取分页数据，返回 FileItem[]（可异步）
  return [];
};
</script>
```

### 单独使用文件列表 `FileList`

```vue
<template>
  <file-list
    :data="fileItems"
    @click-file="handleClick"
    class="pangju-wh-100"
  />
</template>

<script setup>
import { ref } from "vue";
import { FileList } from "@pangju666/file-viewer";
import "@pangju666/file-viewer/index.css";

const fileItems = ref([
  {
    source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
    mimeType: "application/pdf",
    name: "Sample A4 PDF",
    type: "PDF文档",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    tags: ["测试文件", "示例 PDF"],
  },
]);

// 点击卡片时触发
const handleClick = (file) => {
  // ...
};
</script>
```

> 列表也支持 `onLoad` 分页加载模式，详见 [FileList 属性](#filelist)。

### 单独使用文件预览 `FilePreview`

```vue
<template>
  <file-preview :file="file" class="pangju-wh-100" />
</template>

<script setup>
import { FilePreview } from "@pangju666/file-viewer";
import "@pangju666/file-viewer/index.css";

const file = {
  source: "https://example.com/sample.pdf",
  mimeType: "application/pdf",
  name: "Sample A4 PDF",
};
</script>
```

### 单独使用预览器

```vue
<template>
  <pdf-viewer :src="fileUrl" class="pangju-wh-100" />
</template>

<script setup>
import { PdfViewer } from "@pangju666/file-viewer";

const fileUrl = { url: "https://example.com/sample.pdf" };
</script>
```

## 📄 数据结构

### FileItem

文件列表项 / 预览项的数据结构。

```typescript
export type FileItem = {
  /** 文件来源：URL 或 Blob */
  source: string | Blob;
  /** 文件 MIME 类型，用于判断预览分支；缺省时可由文件名或二进制识别 */
  mimeType?: string;
  /** 文本类文件的编码（如 utf-8、gbk），缺省时按 UTF-8 处理 */
  encoding?: string;
  /** 唯一标识，用于列表去重、组件 key 及预览文档 key 生成 */
  id?: string;
  /** 优先展示的标题；缺省时回退到文件名 */
  title?: string;
  /** 文件名（含扩展名）；主要用于下载时设置文件名，标题缺失时回退作为展示标题 */
  name?: string;
  /** 类型标签 */
  type?: FileType;
  /** 封面图地址 */
  cover?: string;
  /** 文件大小（字节）；source 为 Blob 时直接取 Blob.size，字符串来源时使用该字段 */
  size?: number;
  /** 标签集合 */
  tags?: string[] | FileTag[];
  /** 附加描述信息（名值对），展示在卡片描述区 */
  descriptions?: { label: string; content?: string }[];
};
```

### FileType

文件类型标签。

```typescript
export type FileType = { label?: string; value: string } | string;
```

- 字符串：同时作为展示文案与筛选值；
- 对象：`label` 为展示文案，`value` 为筛选值。

### FileTag

文件标签。

```typescript
export type FileTag =
  | {
      value: string;
      type?: "default" | "primary" | "info" | "success" | "warning" | "error";
    }
  | string;
```

### 资源地址类型

| 类型                  | 结构                                                     | 用途                                 |
| --------------------- | -------------------------------------------------------- | ------------------------------------ |
| `UrlWithMimeType`     | `{ url: string; mimeType: string }`                      | 音频、图片、视频等预览               |
| `UrlWithFileEncoding` | `{ url: string; fileEncoding?: string }`                 | 文本、Markdown、JSON、DXF 等内容预览 |
| `OfficeUrl`           | `UrlWithMimeType & { key?: string }`                     | Office 文档预览                      |
| `PdfUrl`              | `{ url: string; key?: string }`                          | PDF 预览                             |
| `ModelUrl`            | `{ url: string; mimeType?: string; extension?: string }` | 3D 模型预览                          |

> 💡 内置的 PDF、Office 在线预览模式只支持公网 URL，不能以 `File` / `Blob` 作为文件源。

## 🧩 组件

组件库导出三类容器组件与一组预览器。预览器的细化配置类型（如 `AudioPreviewOptions`、`PdfPreviewOptions` 等）也一并从包中导出。

### FileViewer

文件列表 + 预览联动容器，左侧为预览面板，右侧为文件列表，基于 `Naive UI Split` 分栏。

#### 属性

除下表自身属性外，其余属性透传自 [FileListOptions](#filelist) 与 [FilePreviewOptions](#filepreview)。

| 属性               | 类型                                            | 默认值            | 说明                             |
| ------------------ | ----------------------------------------------- | ----------------- | -------------------------------- |
| `minSplitSize`     | `number \| string`                              | `0.1`             | 预览面板最小宽度比例             |
| `maxSplitSize`     | `number \| string`                              | `0.9`             | 预览面板最大宽度比例             |
| `defaultSplitSize` | `number \| string`                              | `0.8`             | 预览面板默认宽度比例             |
| `autoDetectType`   | `boolean`                                       | `true`            | 是否在缺少类型时自动识别文件类型 |
| `detectFileType`   | `(file: FileItem) => string \| Promise<string>` | `undefined`       | 自定义类型识别函数，返回文件类型 |
| `showLoading`      | `boolean`                                       | `true`            | 是否展示加载遮罩                 |
| `loadingText`      | `string`                                        | `"正在加载中..."` | 加载提示文本                     |
| `loadingSize`      | `"small" \| "medium" \| "large" \| number`      | `"large"`         | 加载图标大小                     |

#### 事件

| 事件                   | 参数                   | 说明               |
| ---------------------- | ---------------------- | ------------------ |
| `loading-start`        | `()`                   | 开始加载文件内容   |
| `loading-end`          | `()`                   | 文件内容加载结束   |
| `loading-error`        | `()`                   | 文件内容加载失败   |
| `module-loading-start` | `(moduleName: string)` | 开始加载某预览模块 |
| `module-loading-end`   | `(moduleName: string)` | 某预览模块加载结束 |
| `click-file`           | `(file: FileItem)`     | 点击列表项时触发   |

#### 方法（通过 ref 暴露）

| 方法         | 签名                                | 说明             |
| ------------ | ----------------------------------- | ---------------- |
| `changeFile` | `(file: FileItem) => Promise<void>` | 切换当前预览文件 |

#### 插槽

| 插槽      | 作用域                      | 说明                   |
| --------- | --------------------------- | ---------------------- |
| `preview` | `{ currentFile: FileItem }` | 自定义预览面板内容     |
| `list`    | —                           | 自定义文件列表区域内容 |

### FileList

文件列表组件，支持本地数据与分页加载两种模式。

#### 属性

| 属性                   | 类型                                                                                     | 默认值               | 说明                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------ |
| `data`                 | `Data<FileItem>`                                                                         | `undefined`          | 本地列表项数据源（数组、Promise 或取值函数）；未传 `onLoad` 时使用，`onLoad` 模式下不参与  |
| `types`                | `Data<FileType>`                                                                         | `undefined`          | 类型筛选项数据源；未传入时本地 `data` 模式自动从列表项提取去重类型，`onLoad` 模式下不参与  |
| `onLoad`               | `(page: number, types: string[], keyword?: string) => Promise<FileItem[]> \| FileItem[]` | `undefined`          | 分页加载回调，传入后进入分页加载模式                                                       |
| `noMore`               | `boolean`                                                                                | `undefined`          | 是否已无更多数据；仅在传入 `onLoad` 时生效                                                 |
| `filter`               | `(file: FileItem, types: string[], keyword?: string) => boolean`                         | `undefined`          | 自定义过滤函数，返回 `false` 时过滤掉；仅本地 `data` 模式生效，`onLoad` 模式由外部回调处理 |
| `customDownload`       | `(fileItem: FileItem) => void`                                                           | `undefined`          | 自定义下载处理，替代默认下载行为                                                           |
| `title`                | `string`                                                                                 | `"文件列表"`         | 列表标题                                                                                   |
| `height`               | `number \| string`                                                                       | `300`                | 文件卡片列表区域高度；数字按 px 处理，也可传合法 CSS 长度                                  |
| `showDescriptions`     | `boolean`                                                                                | `true`               | 是否在卡片上展示描述信息                                                                   |
| `showCover`            | `boolean`                                                                                | `true`               | 是否在卡片上展示封面                                                                       |
| `showTags`             | `boolean`                                                                                | `true`               | 是否在卡片上展示标签集合                                                                   |
| `showType`             | `boolean`                                                                                | `true`               | 是否在卡片上展示类型标签                                                                   |
| `showBackTop`          | `boolean`                                                                                | `true`               | 是否展示回到顶部按钮                                                                       |
| `showSearch`           | `boolean`                                                                                | `true`               | 是否展示搜索框                                                                             |
| `showTitle`            | `boolean`                                                                                | `true`               | 是否展示列表标题                                                                           |
| `showFilter`           | `boolean`                                                                                | `true`               | 是否展示类型筛选下拉框                                                                     |
| `coverHeight`          | `number \| string`                                                                       | `150`                | 封面高度（px 或合法 CSS 长度）                                                             |
| `coverObjectFit`       | `"fill" \| "contain" \| "cover" \| "none" \| "scale-down"`                               | `"fill"`             | 封面图片填充方式                                                                           |
| `coverLazy`            | `boolean`                                                                                | `false`              | 封面是否懒加载                                                                             |
| `coverFallbackSrc`     | `string`                                                                                 | `undefined`          | 封面加载失败时的兜底图片地址                                                               |
| `coverFallbackIcon`    | `Component`                                                                              | `Image`（ionicons5） | 封面兜底图标组件                                                                           |
| `coverPlaceholderIcon` | `Component`                                                                              | `Image`（ionicons5） | 封面占位图标组件                                                                           |
| `cardSize`             | `"small" \| "medium" \| "large" \| "huge"`                                               | `"small"`            | 卡片尺寸                                                                                   |
| `cardHoverable`        | `boolean`                                                                                | `true`               | 卡片是否悬浮可交互                                                                         |
| `cardBordered`         | `boolean`                                                                                | `true`               | 卡片是否显示边框                                                                           |

#### 事件

| 事件         | 参数               | 说明           |
| ------------ | ------------------ | -------------- |
| `click-file` | `(file: FileItem)` | 点击卡片时触发 |

#### 方法（通过 ref 暴露）

| 方法          | 签名         | 说明             |
| ------------- | ------------ | ---------------- |
| `refreshData` | `() => void` | 重新加载列表数据 |

#### 插槽

| 插槽                | 作用域                     | 说明                 |
| ------------------- | -------------------------- | -------------------- |
| `title`             | —                          | 标题区域内容         |
| `search`            | —                          | 搜索框区域内容       |
| `filter`            | —                          | 类型筛选区域内容     |
| `list`              | `{ fileList: FileItem[] }` | 自定义列表整体内容   |
| `card-header`       | `{ fileItem: FileItem }`   | 卡片头部内容         |
| `card-header-extra` | `{ fileItem: FileItem }`   | 卡片头部额外内容     |
| `card-cover`        | `{ fileItem: FileItem }`   | 卡片封面内容         |
| `card-footer`       | `{ fileItem: FileItem }`   | 卡片底部内容         |
| `card-action`       | `{ fileItem: FileItem }`   | 卡片操作区域左侧内容 |
| `card-action-extra` | `{ fileItem: FileItem }`   | 卡片操作区域额外内容 |
| `card-action-right` | `{ fileItem: FileItem }`   | 卡片操作区域右侧内容 |
| `card-default`      | `{ fileItem: FileItem }`   | 卡片正文内容         |
| `loading`           | —                          | 加载态内容           |
| `empty`             | —                          | 空列表内容           |
| `no-more`           | —                          | 无更多数据提示内容   |
| `back-top`          | —                          | 回到顶部按钮内容     |

### FilePreview

单文件预览组件，根据文件类型自动选择对应预览器。

#### 属性

除 `file` 外，其余属性对应 [FilePreviewOptions](#filepreview)。

| 属性                  | 类型                                        | 默认值      | 说明                                                                                         |
| --------------------- | ------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------- |
| `file`                | `FileItem`                                  | —           | 待预览的文件项                                                                               |
| `enableImage`         | `boolean`                                   | `true`      | 是否启用图片预览                                                                             |
| `enableVideo`         | `boolean`                                   | `true`      | 是否启用视频预览                                                                             |
| `enableAudio`         | `boolean`                                   | `true`      | 是否启用音频预览                                                                             |
| `enablePdf`           | `boolean`                                   | `true`      | 是否启用 PDF 预览                                                                            |
| `enableOffice`        | `boolean`                                   | `true`      | 是否启用 Office 文档预览                                                                     |
| `enableModel`         | `boolean`                                   | `true`      | 是否启用 3D 模型预览                                                                         |
| `enableMarkdown`      | `boolean`                                   | `true`      | 是否启用 Markdown 预览                                                                       |
| `enableText`          | `boolean`                                   | `true`      | 是否启用纯文本预览                                                                           |
| `enableJson`          | `boolean`                                   | `true`      | 是否启用 JSON 预览                                                                           |
| `enableDxf`           | `boolean`                                   | `true`      | 是否启用 DXF 图纸预览                                                                        |
| `preloadModules`      | `boolean`                                   | `true`      | 初始化时预热各预览类型对应的外部第三方依赖；建议开启，可提高首次加载各类型文件预览组件的速度 |
| `customViewerMatcher` | `string[] \| ((file: FileItem) => boolean)` | `undefined` | 自定义类型匹配规则：数组按 MIME 匹配，函数接收文件项返回是否命中；缺省使用内置规则           |
| `viewerOptions`       | `object`                                    | `undefined` | 各类型预览的细化配置，未配置时使用各预览器内置默认值                                         |

`viewerOptions` 键值对应：`audio`、`dxf`、`image`、`json`、`markdown`、`model`、`office`、`pdf`、`video`、`text`，类型分别为同名的 `*PreviewOptions`。

#### 事件

| 事件                   | 参数                   | 说明               |
| ---------------------- | ---------------------- | ------------------ |
| `loading-start`        | `()`                   | 开始加载文件内容   |
| `loading-end`          | `()`                   | 文件内容加载结束   |
| `loading-error`        | `()`                   | 文件内容加载失败   |
| `module-loading-start` | `(moduleName: string)` | 开始加载某预览模块 |
| `module-loading-end`   | `(moduleName: string)` | 某预览模块加载结束 |

#### 方法（通过 ref 暴露）

| 方法       | 签名                                         | 说明               |
| ---------- | -------------------------------------------- | ------------------ |
| `setError` | `(reason?: string, error?: unknown) => void` | 将预览切换为错误态 |

#### 插槽

除 `error`、`custom` 外，其余类型插槽在命中对应类型时可替换内置预览器。通用作用域为 `{ extension, fileUrl, mimeType, fileEncoding }`。

| 插槽       | 作用域                                                         | 说明                 |
| ---------- | -------------------------------------------------------------- | -------------------- |
| `error`    | `{ reason, filename, fileUrl, mimeType, fileEncoding, error }` | 自定义错误态内容     |
| `custom`   | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义未知类型内容   |
| `audio`    | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义音频预览       |
| `image`    | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义图片预览       |
| `video`    | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义视频预览       |
| `model`    | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义 3D 模型预览   |
| `office`   | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义 Office 预览   |
| `markdown` | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义 Markdown 预览 |
| `dxf`      | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义 DXF 预览      |
| `pdf`      | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义 PDF 预览      |
| `json`     | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义 JSON 预览     |
| `text`     | `{ extension, fileUrl, mimeType, fileEncoding }`               | 自定义纯文本预览     |

### 预览器一览

各预览器接收对应 `*PreviewOptions` 配置与公共来源属性，事件以 `ready` 表示渲染就绪、`error` 表示预览失败。

| 组件             | 来源属性 `src` 类型                     | 专属属性                                   | 事件                         |
| ---------------- | --------------------------------------- | ------------------------------------------ | ---------------------------- |
| `AudioViewer`    | `UrlWithMimeType \| string`             | `title`、`cover`、`AudioPreviewOptions`    | `ready`、`error`             |
| `VideoViewer`    | `UrlWithMimeType \| string`             | `title`、`poster`、`VideoPreviewOptions`   | `ready`、`error`             |
| `ImageViewer`    | `string`                                | `title`、`ImagePreviewOptions`             | `ready`、`error`             |
| `DxfViewer`      | `UrlWithFileEncoding \| string`         | `DxfPreviewOptions`                        | `ready`、`error`、`progress` |
| `JsonViewer`     | `UrlWithFileEncoding \| string \| Blob` | `JsonPreviewOptions`                       | `ready`、`error`             |
| `MarkdownViewer` | `UrlWithFileEncoding \| string \| Blob` | `MarkdownPreviewOptions`                   | `ready`、`error`             |
| `TextViewer`     | `UrlWithFileEncoding \| string \| Blob` | `TextPreviewOptions`                       | `ready`、`error`             |
| `ModelViewer`    | `ModelUrl \| string`                    | `ModelPreviewOptions`                      | `ready`、`progress`、`error` |
| `OfficeViewer`   | `OfficeUrl \| string`                   | `title`、`OfficePreviewOptions`            | `ready`、`error`             |
| `PdfViewer`      | `PdfUrl \| string`                      | `title`、`PdfPreviewOptions`               | `ready`、`error`             |
| `UnknownViewer`  | `string`                                | `title`、`status`、`UnknownPreviewOptions` | `ready`                      |
| `ErrorViewer`    | `string`                                | `reason`、`status`、`ErrorPreviewOptions`  | —                            |

> 各 `*PreviewOptions` 的字段、默认值与第三方透传说明见导出的 TypeScript 类型定义。

## 📄 开源协议

基于 [MIT License](./LICENSE) 开源。

## 链接

- 仓库：[github.com/pangju666/file-viewer](https://github.com/pangju666/file-viewer)
- 问题反馈：[Issues](https://github.com/pangju666/file-viewer/issues)
