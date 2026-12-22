<script lang="ts" setup>
import type { TextViewerProps } from "@/types/options.ts";
import type { FetchResponseError } from "@/types/common.ts";
import { NProgress, NP, NH1 } from "naive-ui";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { computed, ref } from "vue";
import { isPlainObject } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import "@/assets/css/pangju.css";

const props = withDefaults(defineProps<TextViewerProps>(), {
  showProgressBar: true,
  showTitle: true,
  progressBarHeight: undefined,
  contentLoader: undefined,
  loadingText: "下载中...",
  depth: undefined,
});

const emits = defineEmits<{
  /** 文本预览就绪 */
  (e: "ready"): void;
  /** 文本加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error?: unknown | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 读取进度，`processedSize`/`totalSize` 为已读取与总大小（字节） */
  (e: "progress", processedSize: number, totalSize: number): void;
}>();

/* 进度条状态：加载中为 `default`，完成 / 出错等分别置 `success` / `error` 等 */
const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

/* 文本标题：来源对象携带非空 `title` 时取之，否则不展示标题 */
const title = computed(() =>
  isPlainObject(props.source) && isNotBlankString(props.source?.title)
    ? props.source?.title
    : undefined,
);

const { content, loading, currentProgress } = useTextContentLoader({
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
