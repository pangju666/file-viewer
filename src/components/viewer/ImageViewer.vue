<script lang="ts" setup>
import { computed, onUnmounted, ref, watch } from "vue";
import "@/assets/css/pangju.css";
import type { ImageViewerProps } from "@/types/options.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import {
  isFunction,
  isNil,
  isNotNil,
  isPlainObject,
  isError,
  isBoolean,
} from "es-toolkit/predicate";
import { type ImageRenderToolbarProps, NImagePreview } from "naive-ui";
import type Viewer from "viewerjs";
import { type Viewer as SphereViewer } from "@photo-sphere-viewer/core";
import { getFileUrl } from "@/utils/utils.ts";
import type { ImageViewerSource } from "@/types/common.ts";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";

const props = withDefaults(defineProps<ImageViewerProps>(), {
  showTitle: true,
  enableSphere: true,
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
  sphereViewerOptions: undefined,
  defaultViewerOptions: undefined,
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
  isEmptySource: (src) => isNil(getFileUrl(src)),
  onEmptySource: () => emits("empty-source"),
  onReset: () => {
    destroyViewers();
    pendingSource = undefined;
  },
  onMounted: async () => {
    if (props.enableSphere) {
      try {
        SphereViewerClass = (await import("@photo-sphere-viewer/core")).Viewer;
        await import("@photo-sphere-viewer/core/index.css");

        hasPhotoSphereViewer.value = true;
      } catch (e) {
        hasPhotoSphereViewer.value = false;
        emits("module-load-failed", "@photo-sphere-viewer/core", e);
      }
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
    pendingSource = src;
    ensureViewer();

    if (isNotNil(viewer) || isNotNil(sphereViewer)) {
      pendingSource = undefined;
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

let SphereViewerClass: typeof SphereViewer | undefined;

let sphereViewer: SphereViewer | null = null;

let pendingSource: ImageViewerSource | string | undefined;

const sphereViewerContainerRef = ref<HTMLElement>();

const source = computed(() => getFileUrl(props.source));

const usePhotoSphereViewer = computed(() => {
  if (props.enableSphere && hasPhotoSphereViewer.value === true) {
    if (isPlainObject(props.source)) {
      return (
        props.source?.sphere === true ||
        (isNotNil(props.source?.sphere) && !isBoolean(props.source?.sphere))
      );
    }
  }
  return false;
});

const useViewerJs = computed(
  () => hasViewerJs.value === true && !usePhotoSphereViewer.value,
);

const isDefault = computed(
  () => hasViewerJs.value === false && !usePhotoSphereViewer.value,
);

function destroyViewers() {
  viewer?.destroy();
  viewer = null;

  sphereViewer?.destroy();
  sphereViewer = null;
}

function ensureViewer() {
  if (usePhotoSphereViewer.value) {
    if (isNotNil(sphereViewerContainerRef.value)) {
      initSphereViewer(props.source);
    }
  } else if (useViewerJs.value) {
    if (isNotNil(imageRef.value)) {
      initViewer();
    }
  }
}

watch(
  () => [imageRef.value, sphereViewerContainerRef.value],
  () => {
    if (isNil(pendingSource)) {
      return;
    }

    ensureViewer();

    if (isNotNil(viewer) || isNotNil(sphereViewer)) {
      pendingSource = undefined;
    }
  },
  { immediate: true },
);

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
  if (isNil(SphereViewerClass)) {
    return;
  }

  const element = sphereViewerContainerRef.value;
  if (isNil(element)) {
    return;
  }

  if (isPlainObject(source)) {
    sphereViewer = new SphereViewerClass({
      ...(props.sphereViewerOptions ?? {}),
      adapter: isPlainObject(source?.sphere)
        ? source.sphere?.adapter
        : undefined,
      container: element,
      panorama: isPlainObject(source?.sphere)
        ? source.sphere?.panorama
        : source.url,
      caption:
        props.showTitle &&
        isPlainObject(props.source) &&
        isNotBlankString(props.source?.title)
          ? props.source?.title
          : undefined,
    });
  } else {
    sphereViewer = new SphereViewerClass({
      ...(props.sphereViewerOptions ?? {}),
      adapter: undefined,
      container: element,
      panorama: source,
      caption:
        isPlainObject(props.source) && isNotBlankString(props.source?.title)
          ? props.source?.title
          : undefined,
    });
  }

  sphereViewer.addEventListener(
    "ready",
    () => {
      if (!isCurrent()) {
        return;
      }

      emits("ready");
    },
    { once: true },
  );

  sphereViewer.addEventListener("panorama-error", (event) => {
    if (!isCurrent()) {
      return;
    }

    const error = event?.error;
    emits("error", isError(error) ? error : new Error(String(error)));
  });
}

function handleImageError(e: Event) {
  if (e?.type === "error" && isNotBlankString(source.value)) {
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
    <div
      v-if="usePhotoSphereViewer"
      ref="sphereViewerContainerRef"
      class="pangju-wh-100"
    ></div>
    <div v-else-if="useViewerJs" class="pangju-wh-100">
      <img
        ref="imageRef"
        style="display: none"
        :src="source"
        @error="handleImageError"
      />
    </div>
    <n-image-preview
      v-else-if="isDefault"
      :render-toolbar="renderToolbar"
      default-show
      :src="source"
      @error="handleImageError"
    />
  </div>
</template>
