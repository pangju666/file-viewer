<script lang="ts" setup>
import type { TextViewerProps } from "@/types/options.ts";
import type { FetchResponseError, TextViewerSource } from "@/types/common.ts";
import { NProgress, NP, NCode } from "naive-ui";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { computed, ref } from "vue";
import { isNotNil, isString } from "es-toolkit/predicate";
import "@/assets/css/pangju.css";
import type { HLJSApi } from "highlight.js";

const props = withDefaults(defineProps<TextViewerProps>(), {
  showProgressBar: true,
  progressBarHeight: undefined,
  contentLoader: undefined,
  loadingText: "加载中...",
  depth: undefined,
  showCodeLineNumbers: true,
  trimCode: true,
  hljsMode: "all",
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
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

const { result, loading, currentProgress } =
  useTextContentLoader<TextViewerSource>({
    source: () => props.source,
    contentLoader: props.contentLoader,
    onMounted: async () => {
      try {
        if (props.hljsMode === "register") {
          hljs = (await import("highlight.js/lib/core")).default;
        } else {
          hljs = (await import("highlight.js")).default;
        }
      } catch (e) {
        emits("module-load-failed", "highlight.js", e);
      }
      return true;
    },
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

let hljs: HLJSApi | undefined;

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

const content = computed(() => {
  if (isString(result.value)) {
    return result.value;
  }
  return result.value?.content;
});

const language = computed(() => {
  if (isString(result.value)) {
    return undefined;
  }
  return result.value?.source?.language;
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
    <div class="text-content pangju-wh-100">
      <n-code
        v-if="isNotNil(hljs) && isNotNil(language)"
        :code="content"
        :hljs="hljs"
        :show-line-numbers="showCodeLineNumbers"
        :trim="trimCode"
        :language="language"
      >
      </n-code>
      <n-p v-else :depth="depth">
        {{ content }}
      </n-p>
    </div>
  </div>
</template>

<style scoped lang="less">
.text-viewer {
  .text-content {
    overflow: auto;

    //> pre {
    //  white-space: pre-wrap;
    //  overflow-wrap: break-word;
    //}
  }
}
</style>
