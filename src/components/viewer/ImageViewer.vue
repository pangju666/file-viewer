<script lang="ts" setup>
import { computed, nextTick, onUnmounted, ref } from "vue";
import "@/assets/css/pangju.css";
import type { ImageViewerProps } from "@/types/options.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import {
  isFunction,
  isNil,
  isNotNil,
  isPlainObject,
} from "es-toolkit/predicate";
import { NImagePreview } from "naive-ui";
import type Viewer from "viewerjs";
import type { Viewer as SphereViewer } from "@photo-sphere-viewer/core";
import { getFileUrl } from "@/utils/utils.ts";
import type { ImageViewerSource } from "@/types/common.ts";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";

const props = withDefaults(defineProps<ImageViewerProps>(), {
  showTitle: true,
  viewerOptions: () => ({
    toolbar: {
      flipHorizontal: true,
      flipVertical: true,
      next: false,
      oneToOne: true,
      play: false,
      prev: false,
      reset: true,
      rotateLeft: true,
      rotateRight: true,
      zoomIn: true,
      zoomOut: true,
    },
  }),
  sphereViewerOptions: () => ({
    loadingImg:
      "https://photo-sphere-viewer-data.netlify.app/assets/loader.gif",
    touchmoveTwoFingers: true,
    mousewheelCtrlKey: true,
  }),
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

const { isCurrent } = useSourceLoader<ImageViewerSource | string, void>({
  source: () => props.source,
  watchDeep: true,
  isEmptySource: (src) => isNil(getFileUrl(src)),
  onEmptySource: () => emits("empty-source"),
  onReset: () => {
    destroyViewers();
  },
  beforeMount: async () => {
    try {
      SpereViewerClass = (await import("@photo-sphere-viewer/core")).Viewer;
      await import("@photo-sphere-viewer/core/index.css");

      hasPhotoSphereViewer.value = true;
    } catch (e) {
      hasPhotoSphereViewer.value = false;
      emits("module-load-failed", "@photo-sphere-viewer/core", e);
    }

    try {
      ViewerClass = (await import("viewerjs")).default;
      await import("viewerjs/dist/viewer.css");

      hasViewerJs.value = true;
    } catch (e) {
      hasViewerJs.value = false;
      emits("module-load-failed", "viewerjs", e);
    }

    return true;
  },
  load: async (src) => {
    await nextTick();

    if (
      hasPhotoSphereViewer.value &&
      isPlainObject(src) &&
      src?.sphere === true
    ) {
      initSphereViewer(src);
    } else if (hasViewerJs.value === true) {
      initViewer();
    }
  },
  onError: (error) => {
    emits("error", error instanceof Error ? error : new Error(String(error)));
  },
});

onUnmounted(() => {
  destroyViewers();
});

const defaultTitleRenderer = (
  _image: HTMLImageElement,
  imageData: Record<string, unknown>,
) => {
  if (isPlainObject(props.source) && isNotBlankString(props.source?.title)) {
    return `(${props.source?.title} ${imageData.naturalWidth} × ${imageData.naturalHeight})`;
  }
  return `(${imageData.naturalWidth} × ${imageData.naturalHeight})`;
};

const hasViewerJs = ref<boolean | undefined>(undefined);

let ViewerClass: typeof Viewer | undefined;

let viewer: Viewer | null = null;

const imageRef = ref<HTMLImageElement>();

const hasPhotoSphereViewer = ref<boolean | undefined>(undefined);

let SpereViewerClass: typeof SphereViewer | undefined;

let sphereViewer: SphereViewer | null = null;

const spereViewerContainerRef = ref<HTMLElement>();

const source = computed(() => getFileUrl(props.source));

const usePhotoSphereViewer = computed(
  () =>
    hasPhotoSphereViewer.value === true &&
    isPlainObject(props.source) &&
    props.source?.sphere === true,
);

const useViewerJs = computed(
  () =>
    hasViewerJs.value === true &&
    (hasPhotoSphereViewer.value === false ||
      !isPlainObject(props.source) ||
      !props.source?.sphere),
);

const isDefault = computed(
  () =>
    hasViewerJs.value === false &&
    (hasPhotoSphereViewer.value === false ||
      !isPlainObject(props.source) ||
      !props.source?.sphere),
);

function destroyViewers() {
  viewer?.destroy();
  viewer = null;

  sphereViewer?.destroy();
  sphereViewer = null;
}

function initViewer() {
  if (isNil(ViewerClass)) {
    return;
  }

  const element = imageRef.value;
  if (isNil(element)) {
    return;
  }

  viewer = new ViewerClass(element, {
    ...(props.viewerOptions ?? {}),
    inline: true,
    navbar: false,
    button: false,
    title: props.showTitle
      ? isNotNil(props.viewerOptions?.title)
        ? props.viewerOptions?.title
        : defaultTitleRenderer
      : null,
    viewed: (event: CustomEvent) => {
      /* 旧代际的查看事件直接丢弃，不覆盖新代就绪状态 */
      if (!isCurrent()) {
        return;
      }

      if (isFunction(props.viewerOptions?.viewed)) {
        props.viewerOptions.viewed(event);
      }

      emits("ready");
    },
  });
}

function initSphereViewer(source: ImageViewerSource | string) {
  if (isNil(SpereViewerClass)) {
    return;
  }

  const element = spereViewerContainerRef.value;
  if (isNil(element)) {
    return;
  }

  if (isPlainObject(source)) {
    sphereViewer = new SpereViewerClass({
      ...(props.sphereViewerOptions ?? {}),
      adapter: isNotNil(source?.sphereAdapter)
        ? source.sphereAdapter
        : undefined,
      container: element,
      panorama: isNotNil(source?.spherePanorama)
        ? source.spherePanorama
        : source.url,
      caption:
        props.showTitle &&
        isPlainObject(props.source) &&
        isNotBlankString(props.source?.title)
          ? props.source?.title
          : undefined,
    });
  } else {
    sphereViewer = new SpereViewerClass({
      ...(props.sphereViewerOptions ?? {}),
      adapter: undefined,
      container: element,
      panorama: source,
      caption:
        isPlainObject(props.source) && isNotBlankString(props.source?.title)
          ? props.source?.title
          : undefined,
    });

    sphereViewer.addEventListener(
      "ready",
      () => {
        /* 旧代际的就绪回调直接丢弃，不覆盖新代就绪状态 */
        if (!isCurrent()) {
          return;
        }

        emits("ready");
      },
      { once: true },
    );
  }
}

function handleImageError(e: Event) {
  if (e?.type === "error") {
    emits("error");
  }
}
</script>

<template>
  <div>
    <div
      v-if="usePhotoSphereViewer"
      ref="spereViewerContainerRef"
      class="pangju-wh-100"
    ></div>
    <img
      v-else-if="useViewerJs"
      ref="imageRef"
      style="display: none"
      :src="source"
      @error="handleImageError"
    />
    <n-image-preview
      v-else-if="isDefault"
      default-show
      :src="source"
      @error="handleImageError"
    />
  </div>
</template>
