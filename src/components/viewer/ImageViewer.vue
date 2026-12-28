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
      if (isNotNil(containerRef.value)) {
        addImage("invalid");

        viewer?.update();
        viewer?.view(0);
      }

      emits("empty-source");
    }
  },
  onMounted: async () => {
    try {
      ViewerClass = (await import("viewerjs")).default;
      await import("viewerjs/dist/viewer.css");

      if (isNotNil(containerRef.value)) {
        viewer = new ViewerClass(
          containerRef.value,
          getViewerOptions(props.viewerOptions),
        );
      }
    } catch (e) {
      useDefault.value = true;
      emits("module-load-failed", "viewerjs", e);
    }

    return true;
  },
  load: (src) => getFileUrl(src) as string,
  onReady: (result) => {
    if (isNil(ViewerClass)) {
      emits("ready");
    } else {
      if (isCurrent()) {
        if (isNotNil(containerRef.value)) {
          addImage(result);

          viewer?.update();
          viewer?.view(0);
        }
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

const containerRef = ref<HTMLElement>();

const useDefault = ref<boolean>(false);

watch(
  () => containerRef.value,
  (val) => {
    if (isNotNil(val)) {
      if (isCurrent() && isNotNil(result.value)) {
        addImage(result.value);
      }

      if (isNotNil(ViewerClass) && isNil(viewer)) {
        viewer = new ViewerClass(val, getViewerOptions(props.viewerOptions));
      }
    }
  },
  { immediate: true },
);

watch(
  () => props.viewerOptions,
  (val) => {
    viewer?.update(getViewerOptions(val));
  },
  { deep: true },
);

function addImage(imageUrl: string) {
  if (isNotNil(containerRef.value)) {
    for (const child of containerRef.value.children) {
      child.remove();
    }

    const img = document.createElement("img");
    img.style.display = "none";
    img.onerror = handleImageError;
    img.src = imageUrl;

    const element = document.createElement("li");
    element.appendChild(img);
    containerRef.value.insertBefore(element, containerRef.value.firstChild);
  }
}

function getViewerOptions(options?: Viewer.Options): Viewer.Options {
  return {
    ...(options ?? {}),
    inline: true,
    navbar: false,
    button: false,
    title: props.showTitle
      ? isNotNil(options?.title)
        ? options?.title
        : defaultTitleRenderer
      : null,
    viewed: (event: CustomEvent) => {
      if (!isCurrent()) {
        return;
      }

      if (isFunction(options?.viewed)) {
        options.viewed(event);
      }

      emits("ready");
    },
  };
}

function handleImageError() {
  if (isNotNil(result.value) && isCurrent()) {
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
    <n-image-preview
      v-if="useDefault"
      :render-toolbar="renderToolbar"
      default-show
      :src="result"
      @error="handleImageError"
    />
    <!--    <img
      v-else
      ref="imageRef"
      style="display: none"
      src=""
      @error="handleImageError"
    />-->
    <ul v-else ref="containerRef" style="display: none"></ul>
  </div>
</template>
