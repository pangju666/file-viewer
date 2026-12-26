<script lang="ts" setup>
import { onUnmounted, ref, watch } from "vue";
import "@/assets/css/pangju.css";
import type { SphereImageViewerProps } from "@/types/options.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { isNil, isNotNil, isPlainObject } from "es-toolkit/predicate";
import { type Viewer as SphereViewer } from "@photo-sphere-viewer/core";
import type { SphereImageViewerSource } from "@/types/common.ts";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";

const props = withDefaults(defineProps<SphereImageViewerProps>(), {
  showTitle: true,
  viewerOptions: undefined,
});

const emits = defineEmits<{
  /** 图片预览就绪 */
  (e: "ready"): void;
  /** 图片加载出错 */
  (e: "error", error?: Error): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

const { isCurrent, result } = useSourceLoader<
  SphereImageViewerSource | string,
  SphereImageViewerSource
>({
  source: () => props.source,
  isEmptySource: (source) => {
    if (isPlainObject(source)) {
      return isNil(source.panorama);
    }
    return !isNotBlankString(source);
  },
  onEmptySource: () => {
    if (isCurrent()) {
      emits("empty-source");
    }
  },
  onReset: () => {
    try {
      viewer?.destroy();
      viewer = null;
    } catch (e) {
      console.warn("旧的 SphereViewer 实例销毁失败", e);
    }
  },
  onMounted: async () => {
    try {
      ViewerClass = (await import("@photo-sphere-viewer/core")).Viewer;
      await import("@photo-sphere-viewer/core/index.css");
      return true;
    } catch (e) {
      emits("module-load-failed", "@photo-sphere-viewer/core", e);
      return false;
    }
  },
  load: (src) => {
    if (isNotBlankString(src)) {
      return { panorama: src };
    }
    return src;
  },
  onReady: (src) => {
    if (isCurrent() && isNil(viewer)) {
      initViewer(src);
    }
  },
});

onUnmounted(() => {
  viewer?.destroy();
  viewer = null;
});

let ViewerClass: typeof SphereViewer | undefined;

let viewer: SphereViewer | null = null;

const sphereViewerContainerRef = ref<HTMLElement>();

watch(
  () => sphereViewerContainerRef.value,
  () => {
    if (isCurrent() && isNil(viewer) && isNotNil(result.value)) {
      initViewer(result.value);
    }
  },
  { immediate: true },
);

function initViewer(source: SphereImageViewerSource) {
  if (isNotNil(ViewerClass) && isNotNil(sphereViewerContainerRef.value)) {
    viewer = new ViewerClass({
      ...(props.viewerOptions ?? {}),
      adapter: source?.adapter,
      container: sphereViewerContainerRef.value,
      panorama: source.panorama,
      caption:
        props.showTitle && isNotBlankString(source?.title)
          ? source?.title
          : undefined,
    });

    viewer.addEventListener(
      "ready",
      () => {
        if (!isCurrent()) {
          return;
        }

        emits("ready");
      },
      { once: true },
    );

    viewer.addEventListener("panorama-error", (event) => {
      if (isCurrent() && isNotNil(event.error)) {
        emits("error", event.error);
      }
    });
  }
}
</script>

<template>
  <div>
    <div ref="sphereViewerContainerRef" class="pangju-wh-100"></div>
  </div>
</template>
