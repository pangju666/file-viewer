<script lang="ts" setup>
import { logEvent } from "histoire/client";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import { pdfFixtures } from "../fixtures/pdf.ts";
import type { FetchResponseError } from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenPdf = "https://example.invalid/broken.pdf";

// 带打开密码的样本（若 fixtures 未配置则回退到首个样本）
const passwordPdf =
  pdfFixtures.find((item) => item.pdf?.password) ?? pdfFixtures[0];

const noPasswordPdfs = [...pdfFixtures];
noPasswordPdfs.pop();

/* OnlyOffice 服务地址取自 .env.local；未配置时为空串，示例自动落入未配置告警分支 */
const onlyOfficeServerUrl = (import.meta.env.VITE_ONLY_OFFICE_SERVER_URL ?? "")
  .toString()
  .trim();

const onReady = (): void => logEvent("ready", undefined);
const onError = (
  error?:
    | Error
    | FetchResponseError
    | { errorDescription?: string; errorCode?: number },
): void => logEvent("error", error);
const onEmptySource = (): void => logEvent("empty-source", undefined);
const onUnsupportedType = (): void => logEvent("unsupported-type", undefined);
const onModuleLoadFailed = (moduleName: string, error?: unknown): void =>
  logEvent("module-load-failed", { moduleName, error });
</script>

<template>
  <Story title="PdfViewer PDF 预览" group="document">
    <Variant
      v-for="(item, i) in noPasswordPdfs"
      :key="item.originalName"
      :title="`示例文件${i + 1}`"
    >
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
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
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
          :source="{
            source: noPasswordPdfs[0].source,
            mimeType: noPasswordPdfs[0].mimeType,
            title: noPasswordPdfs[0].originalName,
          }"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="加密 PDF（password，pdfjs 模式）">
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
          :source="{
            source: passwordPdf.source,
            mimeType: passwordPdf.mimeType,
            password: passwordPdf.pdf?.password,
          }"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="自定义 pdfjs 查看器属性（pdfjsViewerAttributes）">
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
          :source="pdfFixtures[0].source"
          :pdfjs-viewer-attributes="{
            locale: 'zh-CN',
            zoom: 'page-fit',
            pageMode: 'thumbs',
            viewerCssTheme: 'AUTOMATIC',
          }"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="地址来源请求头与跨域凭证（httpHeaders / withCredentials）">
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
          :source="{
            source: pdfFixtures[0].source,
            mimeType: pdfFixtures[0].mimeType,
            withCredentials: false,
          }"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="空来源（empty-source 事件）">
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
          :source="''"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="不支持的文件类型（unsupported-type 事件）">
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
          :source="{ source: brokenPdf, mimeType: 'application/octet-stream' }"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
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
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
          :source="pdfFixtures[0].source"
          mode="onlyOffice"
          :only-office-options="{
            onlyOfficeServerUrl,
            id: 'story-pdf-editor',
            lang: 'zh',
            region: 'zh-CN',
          }"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="OnlyOffice 未配置服务地址（告警分支）">
      <div>
        <pdf-viewer
          class="pangju-wh-100"
          style="height: 680px"
          :source="pdfFixtures[0].source"
          mode="onlyOffice"
          :only-office-options="{ onlyOfficeServerUrl: '' }"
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

支持两种预览方式：默认通过内置 [pdf.js](https://mozilla.github.io/pdf.js/getting_started/) 查看器（`pdfjs-viewer-element`）加载，也可切换到 [OnlyOffice](https://github.com/ONLYOFFICE/DocumentServer) 文档服务内嵌预览；透传就绪、错误、空来源、类型不支持与模块加载失败事件。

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
    source: 'https://example.com/doc.pdf',
    mimeType: 'application/pdf',
    extension: 'pdf',
    title: '说明文档.pdf',
  }"
  @ready="onReady"
  @error="onError"
/>
```

```vue
<pdf-viewer
  :source="{
    source: 'https://example.com/doc.pdf',
    mimeType: 'application/pdf',
    title: '说明文档.pdf',
  }"
  mode="onlyOffice"
  :only-office-options="{
    onlyOfficeServerUrl: 'https://onlyoffice.example.com',
    token: 'your-jwt-token',
    lang: 'zh',
    region: 'zh-CN',
  }"
  @ready="onReady"
  @error="onError"
/>
```

## 来源 `source`

类型为地址字符串、本地 `Blob` / `File` / `ArrayBuffer`，或 PDF 来源对象 `PdfViewerSource`。

| 字段              | 类型                            | 说明                                                                         |
| ----------------- | ------------------------------- | ---------------------------------------------------------------------------- |
| `source`          | `Blob \| string \| ArrayBuffer` | 文件本体：资源地址、本地 `Blob` 或 `ArrayBuffer`                             |
| `mimeType`        | `string`                        | 文件 MIME 类型；类型判定优先级高于 `extension`，可选                         |
| `extension`       | `string`                        | 文件扩展名，前导点可有可无、大小写不敏感，可选                               |
| `key`             | `string`                        | 文档唯一标识，缺失时由组件自动生成；**仅 OnlyOffice 模式生效**               |
| `title`           | `string`                        | 文档标题，缺省时不展示标题；**仅 OnlyOffice 模式生效**                       |
| `httpHeaders`     | `Record<string, unknown>`       | 请求地址时附加的 HTTP 请求头；**仅 pdfjs 模式、且地址来源生效**              |
| `withCredentials` | `boolean`                       | 跨域请求是否携带凭证（Cookie / 认证信息）；**仅 pdfjs 模式、且地址来源生效** |
| `password`        | `string`                        | 加密 PDF 的打开密码；**仅 pdfjs 模式生效**                                   |

## 使用说明

- **OnlyOffice 模式**：服务地址在 story 中读取 `VITE_ONLY_OFFICE_SERVER_URL`（`.env.local`）填充；地址为空时，组件落入未配置告警分支，不渲染编辑器。
- **类型校验**：传入 `mimeType` / `extension` 时校验文件类型是否被支持；未传时从地址后缀或文件名解析，解析不到时按 PDF 处理。

## Props

| 属性                    | 类型                                                       | 默认值                      | 说明                                                                                |
| ----------------------- | ---------------------------------------------------------- | --------------------------- | ----------------------------------------------------------------------------------- |
| `source`                | `string \| Blob \| File \| ArrayBuffer \| PdfViewerSource` | —                           | PDF 来源：地址字符串、本地文件本体或来源对象（字段见「来源 `source`」）             |
| `mode`                  | `"pdfjs" \| "onlyOffice"`                                  | `"pdfjs"`                   | 预览方式；`onlyOffice` 需在 `onlyOfficeOptions` 中配置文档服务地址                  |
| `onlyOfficeOptions`     | `{ id?, onlyOfficeServerUrl, token?, region?, lang? }`     | —                           | OnlyOffice 专属配置集合，**仅 `mode` 为 `onlyOffice` 时生效**                       |
| `pdfjsViewerAttributes` | `PdfjsViewerAttributes`                                    | 中文语言与国内 CDN 资源集合 | 透传给 `pdfjs-viewer-element` 的原生属性，**仅 pdfjs 模式生效**；可整体覆盖默认集合 |

### `onlyOfficeOptions` 子字段

| 字段                  | 类型     | 默认值                     | 说明                                                                                                                                          |
| --------------------- | -------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                  | `string` | `"only-office-pdf-editor"` | OnlyOffice 编辑器容器 id                                                                                                                      |
| `onlyOfficeServerUrl` | `string` | —                          | OnlyOffice 文档服务地址；`mode` 为 `onlyOffice` 时必填，未配置则无法加载，详见 [DocumentServer](https://github.com/ONLYOFFICE/DocumentServer) |
| `token`               | `string` | —（无鉴权）                | OnlyOffice 加密签名，详见 [Config token](https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config#token)                               |
| `region`              | `Region` | `"zh-CN"`                  | OnlyOffice 地区，详见 [editor region](https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#region)                          |
| `lang`                | `Lang`   | `"zh"`                     | OnlyOffice 界面语言，详见 [editor lang](https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#lang)                          |

## Events

| 事件                 | 载荷                                                                               | 说明                                                                     |
| -------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `ready`              | —                                                                                  | 文档加载完成（pdfjs 查看器就绪 / OnlyOffice `onAppReady`）后发出         |
| `error`              | `Error \| FetchResponseError \| { errorDescription?: string; errorCode?: number }` | 加载失败；载荷为 `Error` 普通错误、`FetchResponseError` 响应错误（`status` 状态码、`text` 响应体）或 OnlyOffice 对象（`errorDescription` 可读描述、`errorCode` 错误码） |
| `empty-source`       | —                                                                                  | 来源为空，未进入加载流程                                                 |
| `unsupported-type`   | —                                                                                  | 文件类型不被当前预览方式支持                                             |
| `module-load-failed` | `(moduleName: string, error?: unknown)`                                            | 依赖模块加载失败，`moduleName` 为模块标识                                |
</docs>
