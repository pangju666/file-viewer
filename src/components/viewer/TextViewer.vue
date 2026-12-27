<script lang="ts" setup>
import type { TextViewerProps } from "@/types/options.ts";
import type { FetchResponseError, TextViewerSource } from "@/types/common.ts";
import { NProgress, NHighlight, NH1, NInput } from "naive-ui";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { computed, ref } from "vue";
import { isPlainObject, isString } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import "@/assets/css/pangju.css";

const props = withDefaults(defineProps<TextViewerProps>(), {
  showProgressBar: true,
  showTitle: true,
  progressBarHeight: undefined,
  contentLoader: undefined,
  loadingText: "加载中...",
  showSearch: true,
  searchPlaceholder: "请输入关键字",
  highlightClass: undefined,
  highlightStyle: undefined,
});

const emits = defineEmits<{
  /** 文本预览就绪 */
  (e: "ready"): void;
  /** 文本加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error: Error | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 读取进度，`processedSize`/`totalSize` 为已读取与总大小（字节） */
  (e: "progress", processedSize: number, totalSize: number): void;
}>();

//todo 补log文件支持
const { result, loading, currentProgress } =
  useTextContentLoader<TextViewerSource>({
    source: () => props.source,
    contentLoader: props.contentLoader,
    onReady: () => emits("ready"),
    onReset: () => {
      progressStatus.value = "default";
    },
    onError: (error) => {
      progressStatus.value = "error";
      emits("error", error);
    },
    onEmptySource: () => emits("empty-source"),
    onProgress: (processedSize, totalSize) =>
      emits("progress", processedSize, totalSize),
  });

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

const keyword = ref<string>();

const title = computed(() => {
  if (
    isPlainObject(result.value) &&
    isPlainObject(result.value?.source) &&
    isNotBlankString(result.value?.source?.title)
  ) {
    return result.value?.source?.title;
  }
  return undefined;
});

const content = computed(() => {
  if (isString(result.value)) {
    return result.value;
  }
  return result.value?.content;
});

const patterns = computed(() =>
  Array.isArray(props.patterns)
    ? props.patterns
    : (keyword.value?.split(/[,|，]/) ?? []),
);
</script>

<template>
  <div class="text-viewer">
    <div v-if="showProgressBar" style="position: relative">
      <n-progress
        v-show="loading"
        class="pangju-progress-bar"
        type="line"
        :percentage="currentProgress"
        indicator-placement="inside"
        :height="progressBarHeight"
        :border-radius="0"
        processing
        :status="progressStatus"
      >
        {{ loadingText }}
      </n-progress>
    </div>
    <slot v-if="showSearch" name="search">
      <n-input
        v-model:value="keyword"
        :placeholder="searchPlaceholder"
        class="search-input"
      />
    </slot>
    <n-h1 v-if="isNotBlankString(title) && showTitle">{{ title }}</n-h1>
    <n-highlight
      :text="content"
      :patterns="patterns"
      class="text-content"
      :highlight-class="highlightClass"
      :highlight-style="highlightStyle"
    />
  </div>
</template>

<style scoped lang="less">
.text-viewer {
  .search-input {
    margin-bottom: 15px;
    width: 100%;
  }

  .text-content {
    overflow: hidden auto;
    //padding: 15px;
    //font-size: 16px;
    //color: #000;

    //> pre {
    //  white-space: pre-wrap;
    //  overflow-wrap: break-word;
    //}
  }
}
</style>
