<script lang="ts" setup>
import { computed, ref, shallowRef } from "vue";
import type { JsonViewerProps } from "@/types/options.ts";
import { omit } from "es-toolkit/object";
import type { FetchResponseError } from "@/types/common.ts";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { NSpin } from "naive-ui";
import "@/assets/css/pangju.css";
import { isFiniteNumber, isNotBlankString } from "@pangju666/utils/predicate";

const props = withDefaults(defineProps<JsonViewerProps>(), {
  showLoading: true,
  loadingSize: "large",
  viewerProps: () => ({
    copyable: true,
    expanded: true,
    expandDepth: 10,
  }),
  contentLoader: undefined,
  contentClass: undefined,
  contentStyle: undefined,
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
  /**
   * 读取进度。`phase` 为加载阶段：`fetch` 文件加载（下载/读取）、`parse` JSON 解析；
   * `loadingProgress` 为该阶段进度：`fetch` 为连续读取百分比，`parse` 仅在阶段开始与结束上报 `0` 与 `100`。
   */
  (e: "progress", phase: "fetch" | "parse", loadingProgress: number): void;
}>();

const { loading, isCurrent } = useTextContentLoader({
  source: () => props.source,
  contentLoader: props.contentLoader,
  onReady: (result) => {
    if (!isCurrent()) {
      return;
    }

    let json: Record<string, unknown>;
    try {
      if (isCurrent()) {
        reportProgress("parse", 0);
        json = JSON.parse(result);
      } else {
        return;
      }
    } catch (e) {
      throw new Error("JSON解析失败", { cause: e });
    }

    if (isCurrent()) {
      jsonData.value = json;
      isReady.value = true;

      reportProgress("parse", 100);

      emits("ready");
    }
  },
  onReset: () => {
    jsonData.value = {};
    isReady.value = false;
  },
  onError: (error) => {
    if (isCurrent()) {
      isReady.value = true;
      jsonData.value = {};

      emits("error", error);
    }
  },
  onEmptySource: () => {
    if (isCurrent()) {
      isReady.value = true;
      jsonData.value = {};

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
  onProgress: handleFetchProgress,
});

const Vue3JsonViewer = shallowRef<unknown>();

const loadingText = ref<string>();

const isReady = ref<boolean>(false);

const jsonData = ref<unknown>({});

const vueJsonViewerProps = computed(() =>
  omit(props.viewerProps ?? {}, ["value" as never]),
);

const spinContentClass = computed(
  () =>
    `pangju-wh-100 "${isNotBlankString(props.contentClass) ? props.contentClass : ""}`,
);

function reportProgress(phase: "fetch" | "parse", loadingProgress: number) {
  if (!isCurrent()) {
    return;
  }

  switch (phase) {
    case "fetch":
      loadingText.value = `正在加载文件 ${loadingProgress}%`;
      emits("progress", "fetch", loadingProgress);
      break;
    case "parse":
      loadingText.value = "正在解析文件...";
      emits("progress", "parse", loadingProgress);
      break;
  }
}

function handleFetchProgress(processedSize: number, totalSize: number) {
  if (isFiniteNumber(totalSize) && totalSize > 0) {
    reportProgress(
      "fetch",
      Math.min(Math.floor((processedSize / totalSize) * 100), 100),
    );
  }
}
</script>

<template>
  <div>
    <n-spin
      v-if="showLoading"
      :size="loadingSize"
      class="pangju-wh-100"
      :description="loadingText"
      :content-class="spinContentClass"
      :content-style="contentStyle"
      :show="loading || !isReady"
    >
      <div class="json-viewer pangju-wh-100">
        <component
          :is="Vue3JsonViewer"
          v-if="Vue3JsonViewer"
          v-bind="vueJsonViewerProps"
          :value="jsonData"
        ></component>
      </div>
    </n-spin>
    <div v-else class="json-viewer pangju-wh-100">
      <component
        :is="Vue3JsonViewer"
        v-if="Vue3JsonViewer"
        v-bind="vueJsonViewerProps"
        :value="jsonData"
      ></component>
    </div>
  </div>
</template>

<style scoped lang="less">
.json-viewer {
  overflow: auto;
}
</style>
