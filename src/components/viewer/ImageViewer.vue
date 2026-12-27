<script lang="ts" setup>
import { onUnmounted, ref, watch } from "vue";
import "@/assets/css/pangju.css";
import type { ImageViewerProps } from "@/types/options.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import {
  isFunction,
  isNil,
  isNotNil,
  isPlainObject,
} from "es-toolkit/predicate";
import { type ImageRenderToolbarProps, NImagePreview } from "naive-ui";
import type Viewer from "viewerjs";
import { hasFileUrl, getFileUrl } from "@/utils/utils.ts";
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
});

const emits = defineEmits<{
  /** 图片预览就绪 */
  (e: "ready"): void;
  /** 图片加载出错 */
  (e: "error"): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

const { isCurrent, result } = useSourceLoader<
  ImageViewerSource | string,
  string
>({
  source: () => props.source,
  isEmptySource: (src) => !hasFileUrl(src),
  onEmptySource: () => {
    if (isCurrent()) {
      emits("empty-source");
    }
  },
  onReset: () => {
    viewer?.destroy();
    viewer = null;
  },
  onMounted: async () => {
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
  load: (src) => getFileUrl(src) as string,
  onReady: () => {
    if (isNil(ViewerClass)) {
      emits("ready");
    } else {
      if (isCurrent() && isNil(viewer)) {
        initViewer();
      }
    }
  },
});

onUnmounted(() => {
  viewer?.destroy();
  viewer = null;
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

let ViewerClass: typeof Viewer | undefined;

let viewer: Viewer | null = null;

const imageRef = ref<HTMLImageElement>();

const hasViewerJs = ref<boolean | undefined>(undefined);

function initViewer() {
  if (isNotNil(ViewerClass) && isNotNil(imageRef.value)) {
    const element = imageRef.value;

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
}

watch(
  () => imageRef.value,
  () => {
    if (isCurrent() && isNil(viewer)) {
      initViewer();
    }
  },
  { immediate: true },
);

function handleImageError(e: Event) {
  if (e?.type === "error" && isNotNil(result.value) && isCurrent()) {
    emits("error");
  }
}

function renderToolbar({ nodes }: ImageRenderToolbarProps) {
  return [
    nodes.rotateCounterclockwise,
    nodes.rotateClockwise,
    nodes.resizeToOriginalSize,
    nodes.zoomOut,
    nodes.zoomIn,
    nodes.download,
  ];
}
</script>

<template>
  <div>
    <div v-if="hasViewerJs === true" class="pangju-wh-100">
      <img
        ref="imageRef"
        style="display: none"
        :src="result"
        @error="handleImageError"
      />
    </div>
    <n-image-preview
      v-else-if="hasViewerJs === false"
      :render-toolbar="renderToolbar"
      default-show
      :src="result"
      @error="handleImageError"
    />
  </div>
</template>
