<script lang="ts" setup>
import { logEvent } from "histoire/client";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import { pdfFixtures } from "../fixtures/pdf.ts";

// 无效地址，用于演示 error 分支
const brokenPdf = "https://example.invalid/broken.pdf";

/* OnlyOffice 服务地址取自 .env.local；未配置时为空串，示例自动落入未配置告警分支 */
const onlyOfficeServerUrl = (import.meta.env.VITE_ONLY_OFFICE_SERVER_URL ?? "")
  .toString()
  .trim();

const onReady = (): void => logEvent("ready", undefined);
const onError = (errorDescription?: string, errorCode?: number): void =>
  logEvent("error", { errorDescription, errorCode });
const onEmptySource = (): void => logEvent("empty-source", undefined);
const onUnsupportedType = (): void => logEvent("unsupported-type", undefined);
const onModuleLoadFailed = (moduleName: string, error?: unknown): void =>
  logEvent("module-load-failed", { moduleName, error });
</script>

<template>
  <Story title="PdfViewer PDF 预览">
    <Variant
      v-for="item in pdfFixtures"
      :key="item.originalName"
      :title="`${item.name}（${item.originalName}）`"
    >
      <div class="pangju-wh-100" style="height: 680px">
        <pdf-viewer
          :source="item.source"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="对象地址（PdfViewerSource）">
      <div class="pangju-wh-100" style="height: 680px">
        <pdf-viewer
          :source="{
            url: pdfFixtures[0].source,
            mimeType: pdfFixtures[0].mimeType,
            title: pdfFixtures[0].originalName,
          }"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div class="pangju-wh-100" style="height: 320px">
        <pdf-viewer
          :source="''"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div class="pangju-wh-100" style="height: 320px">
        <pdf-viewer
          :source="brokenPdf"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="OnlyOffice 模式（服务地址取 .env.local 配置）">
      <div class="pangju-wh-100" style="height: 680px">
        <pdf-viewer
          :source="pdfFixtures[0].source"
          mode="onlyOffice"
          :only-office-server-url="onlyOfficeServerUrl"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# PdfViewer PDF 预览

支持两种预览方式：默认通过 [pdf.js](https://mozilla.github.io/pdf.js/getting_started/) viewer 以 iframe 加载，也可切换到 [OnlyOffice](https://github.com/ONLYOFFICE/DocumentServer) 文档服务内嵌预览；透传就绪、错误、空来源、类型不支持与模块加载失败事件。

## 基本用法

```vue
<pdf-viewer
  source="https://example.com/doc.pdf"
  @ready="onReady"
  @error="onError"
/>
```

```vue
<pdf-viewer
  :source="{
    url: 'https://example.com/doc.pdf',
    mimeType: 'application/pdf',
    extension: 'pdf',
    key: 'doc-001',
    title: '说明文档.pdf',
  }"
  @ready="onReady"
  @error="onError"
/>
```

```vue
<pdf-viewer
  :source="{
    url: 'https://example.com/doc.pdf',
    mimeType: 'application/pdf',
    title: '说明文档.pdf',
  }"
  mode="onlyOffice"
  :only-office-server-url="onlyOfficeServerUrl"
  token="your-jwt-token"
  @ready="onReady"
  @error="onError"
/>
```

## 来源 `source`

类型为地址字符串，或 PDF 来源对象 `PdfViewerSource`。

| 字段        | 类型      | 说明                                                                     |
| ----------- | --------- | ------------------------------------------------------------------------ |
| `url`       | `string`  | 资源地址                                                                 |
| `mimeType` | `string`  | 文件 MIME 类型，可选                                                     |
| `extension` | `string` | 文件扩展名，前导点可有可无、大小写不敏感，可选                           |
| `key`       | `string`  | 文档唯一标识；缺失时由组件自动生成                                       |
| `title`     | `string`  | 文档标题；缺省时不展示标题                                               |

## 使用说明

- **pdf.js 模式可达性**：pdf.js 由浏览器端 viewer 拉取 `source` 指向的文件地址，因此不支持公网不可访问的链接（内网、本机或需鉴权地址）；当 `pdfjsViewBaseUrl` 指向项目内相对路径（同源部署的 pdf.js）时，同源资源不受此限制。
- **OnlyOffice 模式**：服务地址在 story 中读取 `VITE_ONLY_OFFICE_SERVER_URL`（`.env.local`）填充；地址为空时，组件落入未配置告警分支，不渲染编辑器。

## Props

| 属性                  | 类型                        | 默认值                                               | 说明                                                                                                                                     |
| --------------------- | --------------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `source`              | `string \| PdfViewerSource` | —                                                    | PDF 来源：地址字符串或来源对象（字段见「来源 `source`」）                                                                             |
| `showTitle`           | `boolean`                   | `true`                                               | 是否在 OnlyOffice 预览区显示标题                                                                                                         |
| `id`                  | `string`                    | `"only-office-pdf-editor"`                           | OnlyOffice 编辑器容器 id                                                                                                                 |
| `token`               | `string`                    | —                                                    | OnlyOffice 加密签名；缺省为无鉴权，详见 [OnlyOffice Config token](https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config#token) |
| `mode`                | `"pdfjs" \| "onlyOffice"`   | `"pdfjs"`                                            | 预览方式；选择 `onlyOffice` 时需配合 `onlyOfficeServerUrl` 使用                                                                          |
| `region`              | `Region`                    | `"zh-CN"`                                            | OnlyOffice 地区，详见 [editor region](https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#region)                     |
| `lang`                | `Lang`                      | `"zh"`                                               | OnlyOffice 界面语言，详见 [editor lang](https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#lang)                     |
| `pdfjsViewBaseUrl`    | `string`                    | `"https://mozilla.github.io/pdf.js/web/viewer.html"` | pdf.js viewer 地址基址，可指向项目内相对路径（如 `/pdfjs/web/viewer.html`）或自有部署地址                                                |
| `onlyOfficeServerUrl` | `string`                    | —                                                    | OnlyOffice 文档服务地址；`mode` 为 `onlyOffice` 时必填，未配置则无法使用 OnlyOffice 预览                                                 |

## 事件

| 事件                 | 载荷                                              | 说明                                                                 |
| -------------------- | ------------------------------------------------- | -------------------------------------------------------------------- |
| `ready`              | —                                                 | 文档加载完成（pdf.js iframe `load` / OnlyOffice `onAppReady`）后发出 |
| `error`              | `(errorDescription?: string, errorCode?: number)` | 加载失败；`errorDescription` 为可读描述，`errorCode` 为错误码        |
| `empty-source`       | —                                                 | 来源为空，未进入加载流程                                             |
| `unsupported-type`   | —                                                 | 文件类型不被当前预览方式支持                                         |
| `module-load-failed` | `(moduleName: string, error?: unknown)`           | OnlyOffice 依赖模块加载失败，`moduleName` 为模块标识                 |
</docs>
