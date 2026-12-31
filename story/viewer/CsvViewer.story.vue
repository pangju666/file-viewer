<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import CsvViewer from "@/components/viewer/CsvViewer.vue";
import type {
  CsvViewerSource,
  FetchResponseError,
  TextContentLoader,
} from "@/types/common.ts";
import { csvFixtures } from "../fixtures/csv.ts";

// 无效地址，用于演示 error 分支
const brokenCsv: string = "https://example.invalid/broken.csv";

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (phase: "fetch" | "parse", loadingProgress: number): void =>
  logEvent("progress", { phase, loadingProgress });
const onEmptySource = (): void => logEvent("empty-source", undefined);

// 自定义加载器：读取来源文本后原样返回，验证 contentLoader 走通
const csvLoader: TextContentLoader<CsvViewerSource> = async (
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
      return resolveText((src as CsvViewerSource).source);
    }
    return new TextDecoder(fileEncoding).decode(src as ArrayBuffer);
  };

  return await resolveText(source);
};

// 本地 CSV 内容，直接传入无需发起网络请求（逗号分隔）
const localCsvBlob = new Blob(
  [
    "名称,部门,职位,城市\n张三,研发部,前端工程师,西安\n李四,研发部,后端工程师,北京\n王五,产品部,产品经理,上海",
  ],
  { type: "text/csv; charset=utf-8" },
);

// 本地 TSV 内容，使用制表符分隔，需配合 separator="\t"
const localTsvBlob = new Blob(
  [
    "名称\t部门\t职位\t城市\n张三\t研发部\t前端工程师\t西安\n李四\t研发部\t后端工程师\t北京",
  ],
  { type: "text/tab-separated-values; charset=utf-8" },
);
</script>

<template>
  <Story
    title="CsvViewer CSV 表格预览"
    :layout="{ type: 'single' }"
    group="data"
  >
    <Variant
      v-for="(item, i) in csvFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}`"
    >
      <div>
        <csv-viewer
          class="pangju-wh-100"
          :source="item.source as string"
          style="height: 500px"
          :max-height="500"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="本地 CSV（逗号分隔）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 420px"
          :source="localCsvBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title='制表符分隔（separator="\\t"，TSV）'>
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 420px"
          :source="{ source: localTsvBlob, separator: '\t' }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="指定文件编码（fileEncoding=utf-8）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 420px"
          :source="{ source: localCsvBlob, fileEncoding: 'utf-8' }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 420px"
          :source="localCsvBlob"
          :content-loader="csvLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="小尺寸加载指示器（loadingSize=small）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="localCsvBlob"
          loading-size="small"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏加载遮罩（showLoading=false）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          :source="localCsvBlob"
          :show-loading="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 200px"
          :source="''"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 200px"
          :source="brokenCsv"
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
# CsvViewer CSV 表格预览

基于 naive-ui `n-data-table` 的 CSV 表格预览组件：解析首行作为表头，其余行作为数据，支持自定义列分隔符、文件编码与内容加载器，并透传就绪、加载进度、错误与空来源事件。

## 基本用法

```vue
<csv-viewer
  source="https://example.com/data.csv"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<csv-viewer
  :source="{ source: 'https://example.com/data.csv', separator: ',' }"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为地址字符串、本地 `Blob`/`ArrayBuffer`，或 CSV 来源对象 `CsvViewerSource`。

| 字段           | 类型                            | 说明                                                                                |
| -------------- | ------------------------------- | ----------------------------------------------------------------------------------- |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：资源地址（`string`）、本地 `Blob` 或 `ArrayBuffer`；与 `content` 二选一   |
| `content`      | `string`                        | 内联文本内容；传入后直接作为预览文本，不再读取 `source`；与 `source` 二选一         |
| `fileEncoding` | `string`                        | 文本解码编码，仅对 `source`（地址 / `Blob` / `ArrayBuffer`）生效；缺省按 UTF-8 解析 |
| `separator`    | `string`                        | 列分隔符，缺省 `","`；制表符分隔的 TSV 传 `"\t"`                                    |

## Props

| 属性            | 类型                                               | 默认值    | 说明                                                                                                                                                                    |
| --------------- | -------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`        | `string \| Blob \| ArrayBuffer \| CsvViewerSource` | —         | CSV 来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或来源对象（字段见「来源 `source`」）                                                                                  |
| `showLoading`   | `boolean`                                          | `true`    | 是否在预览区显示加载遮罩                                                                                                                                                |
| `loadingSize`   | `"small" \| "medium" \| "large" \| number`         | `"large"` | 加载指示器尺寸，可选尺寸档位或像素数值                                                                                                                                  |
| `contentLoader` | `TextContentLoader<CsvViewerSource>`               | —         | 自定义内容加载器：根据来源与编码读取并返回 CSV 文本，缺省走内置读取逻辑；来源附加字段（`fileEncoding`、`separator`、`hasHeader`）从传入的 `source` 读取，不由返回值携带 |

## 事件

| 事件           | 载荷                                                   | 说明                                                                                                                                                                                  |
| -------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ready`        | —                                                      | 表格渲染完成后发出，同一来源仅触发一次                                                                                                                                                |
| `error`        | `error: Error \| FetchResponseError`                   | 内容加载或解析失败，`error` 为错误对象或响应描述                                                                                                                                      |
| `progress`     | `(phase: "fetch" \| "parse", loadingProgress: number)` | 读取进度；`phase` 为当前阶段（`fetch` 读取文件 / `parse` 解析表格），`loadingProgress` 为该阶段百分比（0~100）；`fetch` 为连续读取百分比，`parse` 仅在阶段开始与结束上报 `0` 与 `100` |
| `empty-source` | —                                                      | 来源为空，未进入加载流程                                                                                                                                                              |
</docs>
