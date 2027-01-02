<script lang="ts" setup>
import { logEvent } from "histoire/client";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import { officeFixtures } from "../fixtures/office.ts";

// 无效地址，用于演示 error 分支
const brokenOffice = "https://example.invalid/broken.docx";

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
  <Story title="OfficeViewer Office 文档预览" group="document">
    <Variant
      v-for="item in officeFixtures"
      :key="item.originalName"
      :title="`${item.name}（${item.originalName}）`"
    >
      <div>
        <office-viewer
          class="pangju-wh-100"
          style="height: 620px"
          :source="item.source"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="对象地址（OfficeViewerSource）">
      <div>
        <office-viewer
          class="pangju-wh-100"
          style="height: 620px"
          :source="{
            url: officeFixtures[1].source,
            mimeType: officeFixtures[1].mimeType,
            title: officeFixtures[1].originalName,
          }"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="自定义微软在线预览基址（op/view.aspx）">
      <div>
        <office-viewer
          class="pangju-wh-100"
          style="height: 620px"
          :source="officeFixtures[0].source"
          microsoft-view-base-url="https://view.officeapps.live.com/op/view.aspx"
          @ready="onReady"
          @error="onError"
          @empty-source="onEmptySource"
          @unsupported-type="onUnsupportedType"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div>
        <office-viewer
          class="pangju-wh-100"
          style="height: 620px"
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
      <div>
        <office-viewer
          class="pangju-wh-100"
          style="height: 620px"
          :source="brokenOffice"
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
        <office-viewer
          class="pangju-wh-100"
          style="height: 620px"
          :source="officeFixtures[0].source"
          mode="onlyOffice"
          :only-office-options="{
            onlyOfficeServerUrl,
            id: 'story-office-editor',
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
        <office-viewer
          class="pangju-wh-100"
          style="height: 620px"
          :source="officeFixtures[0].source"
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
# OfficeViewer Office 文档预览

支持两种预览方式：默认通过微软 [Office Online 查看器](https://www.microsoft.com/en-us/copilot/blog/2013/04/10/office-web-viewer-view-office-documents-in-a-browser/) 以 iframe 加载，也可切换到 [OnlyOffice](https://github.com/ONLYOFFICE/DocumentServer) 文档服务内嵌预览；文档类型（文字 / 表格 / 演示 / 图表）由 `mimeType` 判定。透传就绪、错误、空来源、类型不支持与模块加载失败事件。

## 基本用法

```vue
<office-viewer
  source="https://example.com/report.docx"
  @ready="onReady"
  @error="onError"
/>
```

```vue
<office-viewer
  :source="{
    url: 'https://example.com/report.docx',
    mimeType: 'application/msword',
    extension: 'docx',
    key: 'doc-001',
    title: '报告.doc',
  }"
  @ready="onReady"
  @error="onError"
/>
```

```vue
<office-viewer
  :source="{
    url: 'https://example.com/report.docx',
    mimeType: 'application/msword',
    extension: 'docx',
    title: '报告.doc',
  }"
  mode="onlyOffice"
  :only-office-options="{ onlyOfficeServerUrl, token: 'your-jwt-token' }"
  @ready="onReady"
  @error="onError"
/>
```

## 来源 `source`

类型为地址字符串，或 Office 来源对象 `OfficeViewerSource`；需保证 `mimeType` 非空，或可解析到扩展名（`extension` 或 `url` 后缀），二者至少满足其一。

| 字段        | 类型     | 说明                                                                              |
| ----------- | -------- | --------------------------------------------------------------------------------- |
| `url`       | `string` | 资源地址                                                                          |
| `mimeType`  | `string` | 文件 MIME 类型；非空时判定文档类型（文字 / 表格 / 演示 / 图表）并反查扩展名，可选 |
| `extension` | `string` | 文件扩展名，前导点可有可无、大小写不敏感，可由 `url` 后缀兜底解析，可选           |
| `key`       | `string` | 文档唯一标识；缺失时由组件自动生成                                                |
| `title`     | `string` | 文档标题；缺省时不展示标题                                                        |

## 使用说明

- **微软在线模式可达性**：微软 Office Online 查看器由服务端拉取 `source` 指向的文档地址，因此不支持公网不可访问的链接（内网、本机或需鉴权地址）；`onlyOffice` 模式由自有文档服务拉取，不受微软侧限制。
- **OnlyOffice 模式**：服务地址在 story 中读取 `VITE_ONLY_OFFICE_SERVER_URL`（`.env.local`）填充；地址为空时，组件落入未配置告警分支，不渲染编辑器。

## Props

| 属性                   | 类型                                                   | 默认值                                             | 说明                                                                                                 |
| ---------------------- | ------------------------------------------------------ | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `source`               | `string \| OfficeViewerSource`                         | —                                                  | Office 来源：地址字符串或来源对象（字段见「来源 `source`」），需保证 `mimeType` 非空或可解析到扩展名 |
| `mode`                 | `"microsoft" \| "onlyOffice"`                          | `"microsoft"`                                      | 预览方式；选择 `onlyOffice` 时需在 `onlyOfficeOptions` 中配置文档服务地址                            |
| `microsoftViewBaseUrl` | `string`                                               | `"https://view.officeapps.live.com/op/embed.aspx"` | 微软在线预览地址基址，可替换为 `op/view.aspx` 等嵌入模式；**仅 microsoft 模式生效**                  |
| `onlyOfficeOptions`    | `{ id?, onlyOfficeServerUrl, token?, region?, lang? }` | —                                                  | OnlyOffice 专属配置集合，**仅 `mode` 为 `onlyOffice` 时生效**，子字段见下表                          |

### `onlyOfficeOptions` 子字段

| 字段                  | 类型     | 默认值                          | 说明                                                                                                                                          |
| --------------------- | -------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                  | `string` | `"only-office-document-editor"` | OnlyOffice 编辑器容器 id                                                                                                                      |
| `onlyOfficeServerUrl` | `string` | —                               | OnlyOffice 文档服务地址；`mode` 为 `onlyOffice` 时必填，未配置则无法加载，详见 [DocumentServer](https://github.com/ONLYOFFICE/DocumentServer) |
| `token`               | `string` | —（无鉴权）                     | OnlyOffice 加密签名，详见 [Config token](https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config#token)                               |
| `region`              | `Region` | `"zh-CN"`                       | OnlyOffice 地区，详见 [editor region](https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#region)                          |
| `lang`                | `Lang`   | `"zh"`                          | OnlyOffice 界面语言，详见 [editor lang](https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#lang)                          |

## Events

| 事件                 | 载荷                                              | 说明                                                               |
| -------------------- | ------------------------------------------------- | ------------------------------------------------------------------ |
| `ready`              | —                                                 | 文档加载完成（微软 iframe `load` / OnlyOffice `onAppReady`）后发出 |
| `error`              | `(errorDescription?: string, errorCode?: number)` | 加载失败；`errorDescription` 为可读描述，`errorCode` 为错误码      |
| `empty-source`       | —                                                 | 来源为空，未进入加载流程                                           |
| `unsupported-type`   | —                                                 | 文件类型不被当前预览方式支持                                       |
| `module-load-failed` | `(moduleName: string, error?: unknown)`           | OnlyOffice 依赖模块加载失败，`moduleName` 为模块标识               |
</docs>
