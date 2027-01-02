<script lang="ts" setup>
import { onUnmounted, ref, watch } from "vue";
import type { XmindViewerProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isError, isNil, isNotNil } from "es-toolkit/predicate";
import type { FetchResponseError } from "@/types/common.ts";
import { useBinaryContentLoader } from "@/hooks/useBinaryContentLoader.ts";
import type { XMindEmbedViewer } from "xmind-embed-viewer";
import { NSpin } from "naive-ui";
import { isFiniteNumber } from "@pangju666/utils/predicate";

const props = withDefaults(defineProps<XmindViewerProps>(), {
  showLoading: true,
  loadingSize: "large",
  contentLoader: undefined,
  viewerOptions: () => ({
    region: "cn",
  }),
});

const emits = defineEmits<{
  /** 思维导图预览就绪 */
  (e: "ready"): void;
  /** 加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error: Error | FetchResponseError): void;
  /**
   * 思维导图加载进度，`phase` 为当前阶段，`loadingProgress` 为进度百分比（0~100）。
   *
   * - `fetch`：文件地址下载阶段，上报分块连续进度；传入本地 `Blob`/`ArrayBuffer` 时不触发；
   * - `render`：思维导图渲染阶段，拿不到分段进度，以 `0` 开始、`100` 结束。
   */
  (e: "progress", phase: "fetch" | "render", loadingProgress: number): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

const { isCurrent, loading, result } = useBinaryContentLoader({
  watchDeep: false,
  source: () => props.source,
  onEmptySource: () => {
    viewerReady.value = true;
    if (isCurrent()) {
      emits("empty-source");
    }
  },
  contentLoader: props.contentLoader,
  onReset: () => {
    viewerReady.value = false;
    loadingText.value = "";
  },
  onMounted: async () => {
    try {
      XMindEmbedViewerClass = (await import("xmind-embed-viewer"))
        .XMindEmbedViewer;

      if (isNil(viewer)) {
        initViewer();
      }

      return true;
    } catch (e) {
      viewerReady.value = true;

      emits("module-load-failed", "xmind-embed-viewer", e);
      return false;
    }
  },
  onProgress: handleFetchProgress,
  onReady: (result, _source, isCurrent) => {
    if (isNil(containerRef.value)) {
      return;
    }

    if (isNil(viewer)) {
      initViewer();
    }

    if (isCurrent()) {
      viewerReady.value = true;
      loadFile(result);
    }
  },
  onError: (error) => {
    viewerReady.value = true;
    if (isCurrent()) {
      emits("error", error);
    }
  },
});

onUnmounted(() => {
  viewer?.removeEventListener("map-ready", handleViewerMapReady);
  viewer = undefined;
});

let XMindEmbedViewerClass: typeof XMindEmbedViewer | undefined;

let viewer: XMindEmbedViewer | undefined;

const containerRef = ref<HTMLDivElement>();

watch(
  () => containerRef.value,
  () => {
    try {
      if (isNil(viewer)) {
        initViewer();
      }
    } catch (e) {
      if (isError(e)) {
        emits("error", e);
      }
    }

    try {
      if (isNotNil(result.value) && isCurrent()) {
        loadFile(result.value);
      }
    } catch (e) {
      if (isError(e) && isCurrent()) {
        emits("error", e);
      }
    }
  },
  { immediate: true },
);

const loadingText = ref<string>("");
const viewerReady = ref<boolean>(false);

const handleViewerMapReady = () => {
  if (isCurrent()) {
    reportProgress("render", 100);
    viewerReady.value = true;
    emits("ready");
  }
};

function loadFile(buffer: ArrayBuffer) {
  if (isNotNil(viewer)) {
    reportProgress("render", 0);
    viewer.load(buffer);
  }
}

function reportProgress(phase: "fetch" | "render", progressPercentage: number) {
  switch (phase) {
    case "fetch":
      loadingText.value = `正在加载文件 ${progressPercentage}%`;
      emits("progress", "fetch", progressPercentage);
      break;
    case "render":
      loadingText.value = `正在渲染文件...`;
      emits("progress", "render", progressPercentage);
      break;
  }
}

function handleFetchProgress(processedSize: number, totalSize: number) {
  if (isFiniteNumber(totalSize) && totalSize > 0 && isCurrent()) {
    reportProgress(
      "fetch",
      Math.min(Math.floor((processedSize / totalSize) * 100), 100),
    );
  }
}

function initViewer() {
  if (isNil(XMindEmbedViewerClass) || isNil(containerRef.value)) {
    return;
  }

  viewer = new XMindEmbedViewerClass({
    el: containerRef.value,
    region: props.viewerOptions?.region,
    styles: {
      width: "100%",
      height: "100%",
    },
    isPitchModeDisabled: props.viewerOptions?.isPitchModeDisabled,
  });

  viewer.addEventListener("map-ready", handleViewerMapReady);
}
</script>

<template>
  <div>
    <n-spin
      v-if="showLoading"
      :size="loadingSize"
      class="pangju-wh-100"
      :description="loadingText"
      content-class="pangju-wh-100"
      :show="loading || !viewerReady"
    >
      <div ref="containerRef" class="pangju-wh-100"></div>
    </n-spin>
    <div v-else class="pangju-wh-100">
      <div ref="containerRef" class="pangju-wh-100"></div>
    </div>
  </div>
</template>
