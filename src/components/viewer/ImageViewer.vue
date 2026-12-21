<script lang="ts" setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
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
import { getFileUrl, hasFileUrl } from "@/utils/utils.ts";

const props = withDefaults(defineProps<ImageViewerProps>(), {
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

watch(
  () => props.source,
  (newVal) => {
    viewer?.destroy();
    viewer = null;

    if (hasFileUrl(newVal)) {
      nextTick(() => {
        initViewer();
      });
    } else {
      emits("empty-source");
    }
  },
  { deep: true },
);

onMounted(async () => {
  try {
    ViewerClass = (await import("viewerjs")).default;
    await import("viewerjs/dist/viewer.css");

    useViewerJs.value = true;
  } catch (e) {
    useViewerJs.value = false;
    emits("module-load-failed", "viewerjs", e);
  }

  if (hasFileUrl(props.source)) {
    await nextTick(() => {
      initViewer();
    });
  } else {
    emits("empty-source");
  }
});

onUnmounted(() => {
  viewer?.destroy();
  viewer = null;
});

/* 默认标题渲染器：在尺寸文案前附加图片标题（若有） */
const defaultTitleRenderer = (
  _image: HTMLImageElement,
  imageData: Record<string, unknown>,
) => {
  if (isPlainObject(props.source) && isNotBlankString(props.source?.title)) {
    return `(${props.source?.title} ${imageData.naturalWidth} × ${imageData.naturalHeight})`;
  }
  return `(${imageData.naturalWidth} × ${imageData.naturalHeight})`;
};

/* viewerjs 模块加载状态：`undefined` 加载中 / `true` 成功 / `false` 失败 */
const useViewerJs = ref<boolean | undefined>(undefined);

/* 动态加载的 viewerjs 默认导出类 */
let ViewerClass: typeof Viewer | undefined;

/* 当前 viewerjs 实例，切源或卸载时销毁 */
let viewer: Viewer | null = null;

/* 原始图片元素引用，传给 viewerjs 挂载 */
const imageRef = ref<HTMLImageElement>();

/* 文件可访问地址 */
const source = computed(() => getFileUrl(props.source));

/* 初始化 viewerjs 实例；查看器类或元素缺失时直接返回 */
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
    title: isNotNil(props.viewerOptions?.title)
      ? props.viewerOptions?.title
      : defaultTitleRenderer,
    viewed: (event: CustomEvent) => {
      if (isFunction(props.viewerOptions?.viewed)) {
        props.viewerOptions.viewed(event);
      }

      emits("ready");
    },
  });
}

function handleImageError(e: Event) {
  if (e?.type === "error") {
    emits("error");
  }
}
</script>

<template>
  <div>
    <img
      v-if="useViewerJs === true"
      ref="imageRef"
      style="display: none"
      :src="source"
      @error="handleImageError"
    />
    <n-image-preview
      v-else-if="useViewerJs === false"
      default-show
      :src="source"
      @error="handleImageError"
    />
  </div>
</template>
