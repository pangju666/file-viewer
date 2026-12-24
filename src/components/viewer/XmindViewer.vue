<script lang="ts" setup>
import { onUnmounted, ref, watch } from "vue";
import type { XmindViewerProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isNil, isNotNil } from "es-toolkit/predicate";
import type { FetchResponseError } from "@/types/common.ts";
import { useBinaryContentLoader } from "@/hooks/useBinaryContentLoader.ts";
import type { XMindEmbedViewer } from "xmind-embed-viewer";
import { NSpin } from "naive-ui";

const props = withDefaults(defineProps<XmindViewerProps>(), {
  showLoading: true,
  loadingSize: "large",
  viewerOptions: () => ({
    region: "cn",
  }),
});

const emits = defineEmits<{
  /** 思维导图预览就绪 */
  (e: "ready"): void;
  /** 加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error?: unknown | FetchResponseError): void;
  /**
   * 图纸加载进度，`phase` 为当前阶段，`progressPercentage` 为进度百分比（0~100）；
   * `render` 阶段拿不到分段进度，以 `0` 开始、`100` 结束，`fetch`阶段为连续进度。
   */
  (e: "progress", phase: "fetch" | "render", loadingProgress: number): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

const { isCurrent, loading } = useBinaryContentLoader({
  source: () => props.source,
  onEmptySource: () => {
    viewerReady.value = true;
    pendingBuffer = undefined;
    emits("empty-source");
  },
  onReset: () => {
    viewerReady.value = false;
    loadingText.value = "";
    pendingBuffer = undefined;
  },
  onMounted: async () => {
    try {
      XMindEmbedViewerClass = (await import("xmind-embed-viewer"))
        .XMindEmbedViewer;

      hasXMindEmbedViewer.value = true;
      return true;
    } catch (e) {
      hasXMindEmbedViewer.value = false;
      viewerReady.value = true;

      emits("module-load-failed", "xmind-embed-viewer", e);
      return false;
    }
  },
  onProgress: handleFetchProgress,
  onReady: (result) => {
    if (isNil(viewer) || !isCurrent()) {
      pendingBuffer = result;
      return;
    }

    loadFile(result);
  },
  onError: (error) => {
    viewerReady.value = true;
    emits("error", error instanceof Error ? error : new Error(String(error)));
  },
});

onUnmounted(() => {
  viewer?.removeEventListener("map-ready", handleViewerMapReady);
  viewer = undefined;
});

let XMindEmbedViewerClass: typeof XMindEmbedViewer | undefined;

let viewer: XMindEmbedViewer | undefined;

const hasXMindEmbedViewer = ref<boolean>(false);

const containerRef = ref<HTMLDivElement>();

let pendingBuffer: ArrayBuffer | undefined;

watch(
  () => containerRef.value,
  (val) => {
    if (isNil(val)) {
      return;
    }

    initViewer();

    if (isNotNil(pendingBuffer)) {
      const buffer = pendingBuffer;
      pendingBuffer = undefined;
      if (!isCurrent() || isNil(viewer)) {
        return;
      }

      loadFile(buffer);
    }
  },
  { immediate: true },
);

const loadingText = ref<string>("");
const viewerReady = ref<boolean>(false);

const handleViewerMapReady = () => {
  if (!isCurrent()) {
    return;
  }

  reportProgress("render", 100);
  viewerReady.value = true;
  emits("ready");
};

function loadFile(buffer: ArrayBuffer) {
  if (isNil(viewer)) {
    return;
  }

  reportProgress("render", 0);
  try {
    viewer.load(buffer);
  } catch (error) {
    viewerReady.value = true;
    emits("error", error instanceof Error ? error : new Error(String(error)));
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
  if (Number.isFinite(totalSize) && totalSize > 0) {
    reportProgress(
      "fetch",
      Math.min(Math.floor((processedSize / totalSize) * 100), 100),
    );
  }
}

function initViewer() {
  if (
    isNotNil(viewer) ||
    isNil(XMindEmbedViewerClass) ||
    isNil(containerRef.value)
  ) {
    return;
  }

  viewer = new XMindEmbedViewerClass({
    el: containerRef.value,
    region: props.viewerOptions?.region,
    styles: props.viewerOptions?.styles,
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
      <div
        v-if="hasXMindEmbedViewer"
        ref="containerRef"
        class="pangju-wh-100"
      ></div>
    </n-spin>
    <div v-else class="pangju-wh-100">
      <div
        v-if="hasXMindEmbedViewer"
        ref="containerRef"
        class="pangju-wh-100"
      ></div>
    </div>
  </div>
</template>
