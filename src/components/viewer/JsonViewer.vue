<script lang="ts" setup>
import { computed, ref, shallowRef } from "vue";
import type { JsonViewerProps } from "@/types/options.ts";
import { omit } from "es-toolkit/object";
import type { FetchResponseError } from "@/types/common.ts";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { NProgress } from "naive-ui";
import "@/assets/css/pangju.css";
import { isNotBlankString } from "@pangju666/utils/predicate";

const props = withDefaults(defineProps<JsonViewerProps>(), {
  showProgressBar: true,
  progressBarHeight: undefined,
  loadingText: "加载中...",
  viewerProps: () => ({
    copyable: true,
    expanded: true,
    expandDepth: 10,
  }),
  contentLoader: undefined,
});

const emits = defineEmits<{
  /** JSON 预览就绪 */
  (e: "ready"): void;
  /** 内容加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error: Error | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
  /** 读取进度，`processedSize`/`totalSize` 为已读取与总大小（字节） */
  (e: "progress", processedSize: number, totalSize: number): void;
}>();

const { loading, currentProgress, isCurrent } = useTextContentLoader({
  source: () => props.source,
  contentLoader: props.contentLoader,
  onReady: (result) => {
    if (isCurrent()) {
      if (isNotBlankString(result)) {
        content.value = JSON.parse(result);
      } else if (isNotBlankString(result?.content)) {
        content.value = JSON.parse(result?.content);
      } else {
        content.value = {};
      }
      emits("ready");
    }
  },
  onReset: () => {
    content.value = {};
    progressStatus.value = "default";
  },
  onError: (error) => {
    if (isCurrent()) {
      progressStatus.value = "error";
      content.value = {};
      emits("error", error);
    }
  },
  onEmptySource: () => {
    if (isCurrent()) {
      content.value = {};
      emits("empty-source");
    }
  },
  onMounted: async () => {
    try {
      Vue3JsonViewer.value = (await import("vue3-json-viewer")).JsonViewer;
      await import("vue3-json-viewer/dist/vue3-json-viewer.css");
      return true;
    } catch (e) {
      emits("module-load-failed", "vue3-json-viewer", e);
      return false;
    }
  },
  onProgress: (processedSize, totalSize) => {
    if (isCurrent()) {
      emits("progress", processedSize, totalSize);
    }
  },
});

const Vue3JsonViewer = shallowRef<unknown>();

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

const content = ref<unknown>({});

const vueJsonViewerProps = computed(() =>
  omit(props.viewerProps ?? {}, ["value" as never]),
);
</script>

<template>
  <div>
    <div v-if="showProgressBar" style="position: relative">
      <n-progress
        v-show="loading"
        class="pangju-progress-bar"
        type="line"
        :percentage="currentProgress"
        indicator-placement="inside"
        :height="progressBarHeight"
        :status="progressStatus"
        :processing="progressStatus === 'default'"
      >
        {{ loadingText }}
      </n-progress>
    </div>
    <div class="json-viewer pangju-wh-100">
      <component
        :is="Vue3JsonViewer"
        v-if="Vue3JsonViewer"
        v-bind="vueJsonViewerProps"
        :value="content"
      ></component>
    </div>
  </div>
</template>

<style scoped lang="less">
.json-viewer {
  overflow: auto;
}
</style>
