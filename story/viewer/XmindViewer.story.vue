<script setup lang="ts">
import { logEvent } from "histoire/client";
import XmindViewer from "@/components/viewer/XmindViewer.vue";
import { xmindFixtures } from "../fixtures/xmind.ts";
import type {
  BinaryContentLoader,
  FetchResponseError,
} from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenXmind: string = "https://example.invalid/broken.xmind";

const first = xmindFixtures[0];

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (phase: "fetch" | "render", loadingProgress: number): void =>
  logEvent("progress", { phase, loadingProgress });
const onModuleLoadFailed = (moduleName: string, error?: unknown): void =>
  logEvent("module-load-failed", { moduleName, error });

// 自定义加载器：读取来源字节后直接作为思维导图载入数据，验证 contentLoader 走通
const binaryLoader: BinaryContentLoader<Blob | string | ArrayBuffer> = async (
  source,
  onProgress,
  signal,
) => {
  if (typeof source === "string") {
    const response = await fetch(source, { signal });
    if (!response.ok) {
      throw new Error(`请求失败：HTTP ${response.status}`);
    }
    onProgress?.(0, Number.NaN);
    return response.arrayBuffer();
  }

  if (source instanceof ArrayBuffer) {
    return source;
  }

  return source.arrayBuffer();
};
</script>

<template>
  <Story
    title="XmindViewer 思维导图预览"
    :layout="{ type: 'single' }"
    group="document"
  >
    <Variant :title="`示例文件`">
      <div>
        <xmind-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="first.source as string"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="透传查看器构造配置（viewerOptions）">
      <div>
        <xmind-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="first.source as string"
          :viewer-options="{
            region: 'cn',
            isPitchModeDisabled: true,
          }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div>
        <xmind-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="first.source as string"
          :content-loader="binaryLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="隐藏加载遮罩（showLoading=false）">
      <div>
        <xmind-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="first.source as string"
          :show-loading="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="加载指示器尺寸（loadingSize=medium）">
      <div>
        <xmind-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="first.source as string"
          loading-size="medium"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="加载失败（error 事件）">
      <div>
        <xmind-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="brokenXmind"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @module-load-failed="onModuleLoadFailed"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div>
        <xmind-viewer
          class="pangju-wh-100"
          style="height: 500px"
          :source="''"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="logEvent('empty-source')"
        />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# XmindViewer 思维导图预览

基于 [`xmind-embed-viewer`](https://www.npmjs.com/package/xmind-embed-viewer) 通过内嵌 iframe 渲染 XMind 思维导图，支持加载遮罩、指示器尺寸、查看器构造配置透传与自定义内容加载器，并透传就绪、加载进度、错误与模块加载失败事件。

## 基本用法

```vue
<xmind-viewer
  source="https://example.com/mindmap.xmind"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<xmind-viewer
  :source="arrayBuffer"
  :viewer-options="{ region: 'global' }"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## Props

`viewerOptions` 为非响应式选项：在查看器实例化阶段读取，运行时变更不会自动应用到已渲染的查看器。

| 属性            | 类型                                                 | 默认值    | 说明                                                                                                      |
| --------------- | ---------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------- |
| `source`        | `Blob \| string \| ArrayBuffer`                      | —         | XMind 文件来源：本地 `Blob`、`ArrayBuffer` 或资源地址（`string`）                                         |
| `showLoading`   | `boolean`                                            | `true`    | 是否在预览区显示加载遮罩                                                                                  |
| `loadingSize`   | `"small" \| "medium" \| "large" \| number`           | `"large"` | 加载指示器尺寸，可选尺寸档位或像素数值                                                                    |
| `contentLoader` | `BinaryContentLoader<Blob \| string \| ArrayBuffer>` | —         | 自定义内容加载器：根据来源读取并返回二进制内容（`ArrayBuffer`），缺省走内置读取逻辑                       |
| `viewerOptions` | `{ isPitchModeDisabled?, region? }`                  | 内置默认  | 透传给 `xmind-embed-viewer` 的构造配置，详见 [官方文档](https://www.npmjs.com/package/xmind-embed-viewer) |
| `contentClass`  | `string`                                             | —         | 预览内容容器的自定义类名，缺省不附加                                                            |
| `contentStyle`  | `CSSProperties \| string`                            | —         | 预览内容容器的自定义内联样式，可为 CSS 属性对象或样式字符串，缺省不附加                          |

## Events

| 事件                 | 载荷                                                    | 说明                                                                                                                                                                                                                   |
| -------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ready`              | —                                                       | 思维导图渲染完成后发出，同一来源仅触发一次                                                                                                                                                                             |
| `error`              | `error: Error \| FetchResponseError`                    | 文件加载或载入失败，`error` 为错误对象或响应描述                                                                                                                                                                       |
| `progress`           | `(phase: "fetch" \| "render", loadingProgress: number)` | 加载进度；`phase` 为当前阶段，`loadingProgress` 为进度百分比（0~100）。`fetch` 为文件地址（URL）下载阶段，传入本地 `Blob`/`ArrayBuffer` 时不触发；`render` 为思维导图渲染阶段，拿不到分段进度，以 `0` 开始、`100` 结束 |
| `empty-source`       | —                                                       | 来源为空，未进入加载流程                                                                                                                                                                                               |
| `module-load-failed` | `(moduleName: string, error?: unknown)`                 | `xmind-embed-viewer` 依赖模块加载失败，`moduleName` 为模块标识                                                                                                                                                         |
</docs>
