<script lang="ts" setup>
import type { TextViewerProps } from "@/types/options.ts";
import type { FetchResponseError, TextViewerSource } from "@/types/common.ts";
import { NProgress, NP, NH1 } from "naive-ui";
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
  depth: undefined,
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

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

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
    <!--    <div class="text-content pangju-wh-100">
      <pre>{{ content }}</pre>
    </div>-->
    <n-h1 v-if="isNotBlankString(title) && showTitle">{{ title }}</n-h1>
    <n-p :depth="depth" class="text-content pangju-wh-100">
      {{ content }}
    </n-p>
  </div>
</template>

<style scoped lang="less">
.text-viewer {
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
