<script lang="ts" setup>
import { computed, ref } from "vue";
import type { JsonViewerProps } from "@/types/options.ts";
import { omit } from "es-toolkit/object";
import type { FetchResponseError } from "@/types/common.ts";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { NProgress } from "naive-ui";
import "@/assets/css/pangju.css";

const props = withDefaults(defineProps<JsonViewerProps>(), {
  showProgressBar: true,
  progressBarHeight: undefined,
  loadingText: "下载中...",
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
  (e: "error", error?: unknown | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
  /** 读取进度，`processedSize`/`totalSize` 为已读取与总大小（字节） */
  (e: "progress", processedSize: number, totalSize: number): void;
}>();

/* 动态加载的 vue3-json-viewer 组件，加载前为 `undefined` */
const Vue3JsonViewer = ref<unknown>();

/* 进度条状态：加载中为 `default`，完成 / 出错等分别置 `success` / `error` 等 */
const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

/* 透传给 JSON 查看器的属性（剔除由组件单独控制的 `value`） */
const vueJsonViewerProps = computed(() =>
  omit(props.viewerProps ?? {}, ["value" as never]),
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
  beforeMount: async () => {
    try {
      Vue3JsonViewer.value = (await import("vue3-json-viewer")).JsonViewer;
      await import("vue3-json-viewer/dist/vue3-json-viewer.css");
      return true;
    } catch (e) {
      emits("module-load-failed", "vue3-json-viewer", e);
      return false;
    }
  },
  onProgress: (processedSize, totalSize) =>
    emits("progress", processedSize, totalSize),
});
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
        :border-radius="0"
        processing
        :status="progressStatus"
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
