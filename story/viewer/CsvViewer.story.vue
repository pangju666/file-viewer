<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import CsvViewer from "@/components/viewer/CsvViewer.vue";
import type {
  CsvViewerSource,
  FetchResponseError,
  FileItem,
  TextLinesProcessor,
} from "@/types/common.ts";
import { csvFixtures } from "../fixtures/csv.ts";

// 无效地址，用于演示 error 分支
const brokenCsv: string = "https://example.invalid/broken.csv";

const fixtures = [...csvFixtures];
fixtures.pop();

const toCsvSource = (item: FileItem): CsvViewerSource => ({
  source: item.source as string,
  hasHeader: item?.csv?.hasHeader,
  separator: item?.csv?.separator,
});

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (processedSize: number, totalSize: number): void =>
  logEvent("progress", { processedSize, totalSize });
const onEmptySource = (): void => logEvent("empty-source", undefined);

// 自定义行批处理器：读取来源文本后按行切分，分批经 onBatch 推回，验证 processor 走通
const csvProcessor: TextLinesProcessor<CsvViewerSource> = async (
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
      return resolveText((src as CsvViewerSource).source);
    }
    return new TextDecoder(fileEncoding).decode(src as ArrayBuffer);
  };

  const lines = (await resolveText(source)).split(/\r\n|\r|\n/);
  onBatch(lines, 0, lines.length);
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

// 内联 CSV 文本，通过 `content` 直接传入，无需 `source` 或网络请求
const inlineCsvText =
  "名称,部门,职位,城市\n赵六,设计部,UI 设计师,广州\n孙七,市场部,运营专员,深圳";

// 横向虚拟滚动：10 列内联内容，配合固定列宽触发横向滚动
const wideColumns = Array.from({ length: 10 }, (_, i) => `列${i + 1}`);
const wideRow = wideColumns.map((_, i) => `数据-${i + 1}`).join(",");
const wideCsvContent = `${wideColumns.join(",")}\n${wideRow}\n${wideRow}`;

// 省略示例：长文本单元格，配合固定列宽与 ellipsis 截断
const ellipsisCsvContent =
  "名称,备注\n张三,这是一段非常长的单元格文本，用于演示开启省略后超出列宽的内容被截断并显示省略号，悬浮 tooltip 可查看完整内容\n李四,简短备注";

// 固定高度示例：多行数据，超出 maxHeight 后表格内部滚动
const heightRows = Array.from(
  { length: 12 },
  (_, i) => `第 ${i + 1} 行,备注 ${i + 1}`,
).join("\n");
const heightCsvContent = `名称,备注\n${heightRows}`;

// 万行样本，用于演示虚拟滚动
const largeCsv = csvFixtures[csvFixtures.length - 1];

// 按行返回行高（隔行交替），配合纵向虚拟滚动演示 heightForRow
const rowHeight = (_rowData: object, index: number): number =>
  index % 2 === 0 ? 56 : 40;
</script>

<template>
  <Story
    title="CsvViewer CSV 表格预览"
    :layout="{ type: 'single' }"
    group="data"
  >
    <Variant
      v-for="item in fixtures"
      :key="item.originalName"
      :title="item.name"
    >
      <div class="pangju-wh-100">
        <csv-viewer
          style="height: 500px"
          class="pangju-wh-100"
          :column-width="120"
          :source="toCsvSource(item)"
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
          style="height: 320px"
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
          style="height: 320px"
          :source="{ source: localTsvBlob, separator: '\t' }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="首行作为表头（hasHeader=true）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="{ source: localCsvBlob, hasHeader: true } as CsvViewerSource"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="内联文本（content）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="{ content: inlineCsvText }"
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

    <Variant title="自定义行批处理器（linesProcessor）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 420px"
          :source="localCsvBlob"
          :lines-processor="csvProcessor"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义表格渲染（default 插槽）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="localCsvBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        >
          <template #default="{ columns, data }">
            <div style="padding: 12px">
              <p>共 {{ data.length }} 行，{{ columns.length }} 列</p>
            </div>
          </template>
        </csv-viewer>
      </div>
    </Variant>

    <Variant title="隐藏进度条（showProgressBar=false）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="localCsvBlob"
          :show-progress-bar="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义进度条高度（progressBarHeight）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="localCsvBlob"
          :progress-bar-height="6"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="表格样式（striped + bordered + size=small）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="localCsvBlob"
          striped
          bordered
          size="small"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏行 / 列分割线（singleColumn + singleLine）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="localCsvBlob"
          :single-column="true"
          :single-line="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="分批大小（batchSize=20）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="{ content: inlineCsvText }"
          :batch-size="20"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="固定列宽（columnWidth=160）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="localCsvBlob"
          :column-width="160"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="横向虚拟滚动（virtualScrollX + columnWidth）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="{ content: wideCsvContent }"
          :virtual-scroll-x="true"
          :column-width="120"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="单元格省略（ellipsis=true，固定列宽）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 240px"
          :source="{ content: ellipsisCsvContent }"
          :column-width="160"
          :ellipsis="true"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="纵向虚拟滚动（virtualScroll=true，固定表头与行高）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 420px"
          :source="toCsvSource(largeCsv)"
          :virtual-scroll="true"
          :virtual-scroll-header="true"
          :header-height="48"
          :min-row-height="48"
          :height-for-row="rowHeight"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant
      title="双向虚拟滚动（virtualScroll + virtualScrollX，万行 × 10 列）"
    >
      <div>
        <csv-viewer
          class="pangju-wh-100"
          style="height: 420px"
          :source="toCsvSource(largeCsv)"
          :virtual-scroll="true"
          :virtual-scroll-x="true"
          :column-width="120"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="固定高度（flexHeight=false + maxHeight/minHeight）">
      <div>
        <csv-viewer
          class="pangju-wh-100"
          :source="{ content: heightCsvContent }"
          :flex-height="false"
          :max-height="240"
          :min-height="120"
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

基于 naive-ui `n-data-table` 的 CSV 表格预览组件：按列分隔符解析为表格，`hasHeader=true` 时首行作为表头，其余行作为数据；支持自定义列分隔符、表头开关、文件编码、表格样式与虚拟滚动、自定义行批处理器（`linesProcessor`），并透传就绪、加载进度、错误与空来源事件。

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

| 字段           | 类型                            | 说明                                                                                            |
| -------------- | ------------------------------- | ----------------------------------------------------------------------------------------------- |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：资源地址（`string`）、本地 `Blob` 或 `ArrayBuffer`；与 `content` 二选一               |
| `content`      | `string`                        | 内联文本内容；传入后直接作为预览文本，不再读取 `source`；与 `source` 二选一                     |
| `fileEncoding` | `string`                        | 文本解码编码，仅对 `source`（地址 / `Blob` / `ArrayBuffer`）生效；缺省按 UTF-8 解析             |
| `separator`    | `string`                        | 列分隔符，缺省 `","`；制表符分隔的 TSV 传 `"\t"`                                                |
| `hasHeader`    | `boolean`                       | 首行是否作为表头，缺省 `false`（列名按"第 N 列"生成）；为 `true` 时首行作为表头并从数据行中剔除 |

## Props

| 属性                  | 类型                                               | 默认值                                | 说明                                                                                                                                                                                                             |
| --------------------- | -------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `source`              | `string \| Blob \| ArrayBuffer \| CsvViewerSource` | —                                     | CSV 来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或来源对象（字段见「来源 `source`」）                                                                                                                           |
| `showProgressBar`     | `boolean`                                          | `true`                                | 是否显示加载进度条                                                                                                                                                                                               |
| `progressBarHeight`   | `number`                                           | 未设置                                | 进度条高度（单位 px）                                                                                                                                                                                            |
| `batchSize`           | `number`                                           | `100`                                 | 分批读取解析的行数，即每批推送到表格的数据量                                                                                                                                                                     |
| `linesProcessor`      | `TextLinesProcessor<CsvViewerSource>`              | —                                     | 自定义行批处理器：读取来源并经回调按批推送行内容，第二参携带编码、批次与引号识别配置；缺省走内置读取逻辑                                                                                                         |
| `striped`             | `boolean`                                          | 缺省 undefined（naive 默认 `false`）  | 是否显示斑马纹间隔行                                                                                                                                                                                             |
| `bordered`            | `boolean`                                          | 缺省 undefined（naive 默认 `true`）   | 是否显示表格边框                                                                                                                                                                                                 |
| `singleColumn`        | `boolean`                                          | 缺省 undefined（naive 默认 `false`）  | 是否隐藏行与行之间的横分割线（单元格 `border-bottom`）                                                                                                                                                           |
| `singleLine`          | `boolean`                                          | 缺省 undefined（naive 默认 `true`）   | 是否隐藏列与列之间的竖分割线（单元格 `border-right`）                                                                                                                                                            |
| `size`                | `"small" \| "medium" \| "large"`                   | 缺省 undefined（naive 默认 `medium`） | 表格尺寸档位                                                                                                                                                                                                     |
| `virtualScroll`       | `boolean`                                          | `false`                               | 是否启用纵向行虚拟滚动；开启后需通过 CSS 为组件设置固定容器高度，否则虚拟列表无法正确计算可视区，详见 [Naive UI 纵向虚拟滚动](https://www.naiveui.com/zh-CN/components/data-table#virtual.vue)                   |
| `virtualScrollX`      | `boolean`                                          | `false`                               | 是否启用横向虚拟滚动，透传给 naive-ui；未设置 `columnWidth` 时列宽兜底 `100` 并按 `100 × 列数` 计算横向滚动宽度，详见 [Naive UI 横向虚拟滚动](https://www.naiveui.com/zh-CN/components/data-table#virtual-x.vue) |
| `columnWidth`         | `number`                                           | 未设置                                | 固定列宽（单位 px）；设置后作为每列宽度，并自动按 `列宽 × 列数` 计算横向滚动宽度；未设置时若 `virtualScrollX` 开启，列宽兜底 `100`                                                                               |
| `minRowHeight`        | `number`                                           | `48`                                  | 虚拟滚动时的最小行高（单位 px）                                                                                                                                                                                  |
| `heightForRow`        | `(rowData: object, index: number) => number`       | —                                     | 虚拟滚动时按行计算行高（单位 px）                                                                                                                                                                                |
| `virtualScrollHeader` | `boolean`                                          | `false`                               | 虚拟滚动时是否固定表头                                                                                                                                                                                           |
| `headerHeight`        | `number`                                           | `48`                                  | 表头高度（单位 px），配合 `virtualScrollHeader` 使用                                                                                                                                                             |
| `maxHeight`           | `number \| string`                                 | 未设置                                | 表格最大高度（单位 px 或 CSS 高度字符串）；仅 `flexHeight` 为 `false` 时生效                                                                                                                                     |
| `flexHeight`          | `boolean`                                          | `true`                                | 表格是否撑满外层容器高度；为 `true` 时 `maxHeight` / `minHeight` 不生效                                                                                                                                          |
| `minHeight`           | `number \| string`                                 | 未设置                                | 表格最小高度（单位 px 或 CSS 高度字符串）；仅 `flexHeight` 为 `false` 时生效                                                                                                                                     |
| `ellipsis`            | `boolean`                                          | `true`                                | 是否开启单元格内容省略；为 `true` 时超出列宽的内容显示省略号并悬浮 tooltip                                                                                                                                       |

## Slots

| 插槽      | 作用域参数                                                      | 说明                                                                                                    |
| --------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `default` | `columns: DataTableColumn[]`、`data: Record<string, unknown>[]` | 整表自定义渲染插槽；传入后替换内置数据表格，`columns` 为列配置，`data` 为当前表格行数据，可据此自行渲染 |

## Events

| 事件           | 载荷                                         | 说明                                                                                     |
| -------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `ready`        | —                                            | CSV头部数据解析完成后发出，同一来源仅触发一次                                            |
| `error`        | `error: Error \| FetchResponseError`         | 内容加载或解析失败，`error` 为错误对象或响应描述                                         |
| `progress`     | `(processedSize: number, totalSize: number)` | 读取进度；`processedSize`/`totalSize` 为已读取与总大小（字节），`totalSize` 未知为 `NaN` |
| `empty-source` | —                                            | 来源为空，未进入加载流程                                                                 |
</docs>
