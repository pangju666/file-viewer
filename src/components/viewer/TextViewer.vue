<script lang="ts" setup>
import type { TextViewerProps } from "@/types/options.ts";
import type { FetchResponseError, TextSource } from "@/types/common.ts";
import { NProgress, NLog, NTooltip, NIcon, NFloatButton } from "naive-ui";
import { ref } from "vue";
import { isFunction, isNotNil } from "es-toolkit/predicate";
import "@/assets/css/pangju.css";
import type { HLJSApi } from "highlight.js";
import { CopyOutline } from "@vicons/ionicons5";
import { copyToClipboard } from "@pangju666/utils/dom";
import { message } from "@/utils/constants.ts";
import { useTextLinesLoader } from "@/hooks/useTextLinesLoader";
import { delay } from "es-toolkit/promise";

const props = withDefaults(defineProps<TextViewerProps>(), {
  showProgressBar: true,
  progressBarHeight: undefined,
  trim: true,
  showCopy: true,
  copyIcon: CopyOutline,
  onCopySuccess: undefined,
  copyButtonRight: 16,
  copyButtonTop: 16,
  copyButtonBottom: undefined,
  copyButtonLeft: undefined,
  linesProcessor: undefined,
  batchSize: 100,
  delayMs: 500,
  hljsMode: "none",
  language: "Plaintext",
  fontSize: 16,
  lineHeight: 1.5,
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

const { loading, currentProgress, isCurrent } = useTextLinesLoader<TextSource>({
  source: () => props.source,
  processor: props.linesProcessor,
  batchSize: props.batchSize,
  respectQuotes: false,
  onMounted: async () => {
    try {
      if (props.hljsMode === "register") {
        hljs = (await import("highlight.js/lib/core")).default;
      } else if (props.hljsMode === "all") {
        hljs = (await import("highlight.js")).default;
      }
      hasHlJs.value = true;
    } catch (e) {
      hasHlJs.value = false;

      emits("module-load-failed", "highlight.js", e);
    }
    return true;
  },
  onBatch: async ({ lines }, _source, signal, isCurrent) => {
    if (isCurrent()) {
      try {
        await delay(props.delayMs, { signal });
      } catch {
        return;
      }

      if (isCurrent()) {
        contentLines.value.push(...lines);
      }
    }
  },
  onReady: (_result, _source, isCurrent) => {
    if (isCurrent()) {
      emits("ready");
    }
  },
  onReset: () => {
    contentLines.value = [];
    progressStatus.value = "default";
  },
  onError: (error) => {
    if (isCurrent()) {
      progressStatus.value = "error";
      emits("error", error);
    }
  },
  onEmptySource: () => {
    if (isCurrent()) {
      emits("empty-source");
    }
  },
  onProgress: (processedSize, totalSize) => {
    if (isCurrent()) {
      emits("progress", processedSize, totalSize);
    }
  },
});

let hljs: HLJSApi | undefined;

const hasHlJs = ref<boolean | undefined>();

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

const contentLines = ref<string[]>([]);

async function handleCopyButtonClick() {
  if (contentLines.value.length > 0) {
    let content = "";
    for (let contentLine of contentLines.value) {
      content += contentLine + "\n";
    }

    if (await copyToClipboard(content)) {
      if (isFunction(props.onCopySuccess)) {
        props.onCopySuccess();
      } else {
        message.success("复制成功", { closable: true });
      }
    }
  }
}
</script>

<template>
  <div class="text-viewer">
    <n-progress
      v-if="showProgressBar"
      v-show="loading"
      class="pangju-progress-bar"
      type="line"
      :percentage="currentProgress"
      indicator-placement="inside"
      :height="progressBarHeight"
      :processing="progressStatus === 'default'"
      :status="progressStatus"
    >
    </n-progress>
    <n-float-button
      v-if="showCopy"
      position="absolute"
      :right="copyButtonRight"
      :top="copyButtonTop"
      :bottom="copyButtonBottom"
      :left="copyButtonLeft"
      style="z-index: 9998"
      @click="handleCopyButtonClick"
    >
      <n-tooltip trigger="hover">
        <template #trigger>
          <n-icon :component="copyIcon" />
        </template>
        复制
      </n-tooltip>
    </n-float-button>
    <n-log
      v-if="isNotNil(hasHlJs)"
      ref="logInstRef"
      style="width: 100%; height: 100%"
      :rows="batchSize"
      :lines="contentLines"
      :language="language"
      :line-height="lineHeight"
      :hljs="hljs"
      :trim="trim"
      :font-size="fontSize"
    />
  </div>
</template>
