<script lang="ts" setup>
import type { CsvViewerProps } from "@/types/options.ts";
import type { CsvViewerSource, FetchResponseError } from "@/types/common.ts";
import { NDataTable, type DataTableColumn, NProgress } from "naive-ui";
import { useTextLinesLoader } from "@/hooks/useTextLinesLoader.ts";
import { computed, ref } from "vue";
import "@/assets/css/pangju.css";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { isNil, isNotNil, isPlainObject } from "es-toolkit/predicate";
import { getProgressPercentage, parseCsvLine } from "@/utils/utils.ts";

const defaultColumnWidth = 100 as const;

const props = withDefaults(defineProps<CsvViewerProps>(), {
  showProgressBar: true,
  progressBarHeight: undefined,
  linesProcessor: undefined,
  batchSize: 100,
  striped: undefined,
  bordered: undefined,
  singleColumn: undefined,
  singleLine: undefined,
  size: undefined,
  columnWidth: undefined,
  ellipsis: true,
  virtualScroll: false,
  virtualScrollX: false,
  minRowHeight: 48,
  heightForRow: undefined,
  virtualScrollHeader: false,
  headerHeight: 48,
  maxHeight: undefined,
  minHeight: undefined,
  flexHeight: true,
});

const emits = defineEmits<{
  /** CSV 头部数据解析完成 */
  (e: "ready"): void;
  /** 内容加载或解析出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error: Error | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 读取进度，`processedSize`/`totalSize` 为已读取与总大小（字节） */
  (e: "progress", processedSize: number, totalSize: number): void;
}>();

const { loading, currentProgress, isCurrent } =
  useTextLinesLoader<CsvViewerSource>({
    source: () => props.source,
    processor: props.linesProcessor,
    batchSize: props.batchSize,
    respectQuotes: true,
    onBatch: ({ lines }, source, _signal, isCurrent) => {
      let hasHeader = false;
      let separator = ",";
      if (isPlainObject(source)) {
        if ("separator" in source) {
          separator = source?.separator ?? ",";
        }
        if ("hasHeader" in source) {
          hasHeader = source?.hasHeader ?? false;
        }
      }

      if (isCurrent()) {
        let headerFlag = false;

        if (columns.value.length === 0) {
          const firstLine = lines.find((item) => isNotBlankString(item));
          const firstLineValues = parseCsvLine(firstLine ?? "", separator);

          if (hasHeader) {
            if (isNil(firstLine)) {
              return;
            }

            columns.value = firstLineValues.map((title, index) => {
              return {
                title: title,
                key: `col-${index}`,
                ellipsis: props.ellipsis ? { tooltip: true } : false,
                width: isNotNil(props.columnWidth)
                  ? props.columnWidth
                  : props.virtualScrollX
                    ? defaultColumnWidth
                    : undefined,
              };
            });
            headerFlag = true;
          } else {
            const headerRowData = [];
            for (let i = 0; i < firstLineValues.length; i++) {
              headerRowData.push({
                title: `第${i + 1}列`,
                key: `col-${i}`,
                ellipsis: props.ellipsis ? { tooltip: true } : false,
                width: isNotNil(props.columnWidth)
                  ? props.columnWidth
                  : props.virtualScrollX
                    ? defaultColumnWidth
                    : undefined,
              });
            }
            columns.value = headerRowData;
          }

          emits("ready");
        }

        if (columns.value.length > 0) {
          const rowsData = lines
            .filter((line) => isNotBlankString(line))
            .map((line) => {
              const rowData: Record<string, string> = {};
              parseCsvLine(line, separator).forEach((value, index) => {
                rowData[`col-${index}`] = value;
              });
              return rowData;
            });
          if (headerFlag) {
            rowsData.shift();
          }

          tableData.value.push(...rowsData);
        }
      }
    },
    onReady: (_result, _source, isCurrent) => {
      if (isCurrent()) {
        progressStatus.value = "success";
      }
    },
    onReset: () => {
      columns.value = [];
      tableData.value = [];
      progressStatus.value = "default";
    },
    onError: (error) => {
      if (isCurrent()) {
        columns.value = [];
        tableData.value = [];
        progressStatus.value = "error";

        emits("error", error);
      }
    },
    onEmptySource: () => {
      if (isCurrent()) {
        emits("empty-source");
      }
    },
    onProgress: handleProgress,
  });

const columns = ref<DataTableColumn[]>([]);

const tableData = ref<Record<string, unknown>[]>([]);

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

const scrollX = computed(() => {
  if (columns.value.length > 0) {
    if (isNotNil(props.columnWidth)) {
      return props.columnWidth * columns.value.length;
    } else if (props.virtualScrollX) {
      return defaultColumnWidth * columns.value.length;
    }
  }
  return undefined;
});

const tableMaxHeight = computed(() =>
  props.flexHeight ? undefined : props.maxHeight,
);

const tableMinHeight = computed(() =>
  props.flexHeight ? undefined : props.minHeight,
);

const dataTableClass = computed(() => (props.flexHeight ? "pangju-h-100" : ""));

function handleProgress(processedSize: number, totalSize: number) {
  const percentage = getProgressPercentage(processedSize, totalSize);
  if (!Number.isNaN(percentage) && isCurrent()) {
    currentProgress.value = percentage;
    emits("progress", processedSize, totalSize);
  }
}
</script>

<template>
  <div ref="containerRef">
    <div v-if="showProgressBar" style="position: absolute">
      <n-progress
        v-show="loading"
        class="pangju-progress-bar"
        type="line"
        :percentage="currentProgress"
        indicator-placement="inside"
        :height="progressBarHeight"
        :processing="progressStatus === 'default'"
        :status="progressStatus"
      />
    </div>
    <slot :columns="columns" :data="tableData">
      <n-data-table
        :class="dataTableClass"
        :columns="columns"
        :data="tableData"
        :striped="striped"
        :virtual-scroll="virtualScroll"
        :virtual-scroll-x="virtualScrollX"
        :bordered="bordered"
        :size="size"
        :single-column="singleColumn"
        :single-line="singleLine"
        :scroll-x="scrollX"
        :min-row-height="minRowHeight"
        :height-for-row="heightForRow"
        :virtual-scroll-header="virtualScrollHeader"
        :header-height="headerHeight"
        :flex-height="flexHeight"
        :max-height="tableMaxHeight"
        :min-height="tableMinHeight"
      />
    </slot>
  </div>
</template>
