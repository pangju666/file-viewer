<script lang="ts" setup>
import Viewer from "viewerjs";
import "viewerjs/dist/viewer.css";
import { nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import "@/assets/css/pangju.css";
import type { ImagePreviewOptions } from "@/types/options.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { isFunction, isNil, isNotNil } from "es-toolkit/predicate";

const props = withDefaults(
  defineProps<
    ImagePreviewOptions & {
      src: string;
      title?: string;
    }
  >(),
  {
    title: undefined,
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
  },
);

const emits = defineEmits<{
  (e: "ready"): void;
  (e: "error", error: Error | undefined): void;
}>();

watch(
  () => props.src,
  (newVal) => {
    viewer?.destroy();
    viewer = null;

    if (!isNotBlankString(newVal)) {
      emits("error", new Error("文件地址为空"));
      return;
    }

    if (isNotNil(imageRef.value)) {
      nextTick(() => {
        initViewer();
      });
    }
  },
);

let viewer: Viewer | null = null;

const imageRef = ref<HTMLImageElement>();

function initViewer() {
  const element = imageRef.value;
  if (isNil(element)) {
    return;
  }

  viewer = new Viewer(element, {
    ...(props.viewerOptions ?? {}),
    inline: true,
    navbar: false,
    button: false,
    title: isNotNil(props.viewerOptions?.title)
      ? props.viewerOptions?.title
      : (_image: HTMLImageElement, imageData: Record<string, unknown>) =>
          `(${isNotBlankString(props.title) ? `${props.title} ` : ""}${imageData.naturalWidth} × ${imageData.naturalHeight})`,
    viewed: (event: CustomEvent) => {
      if (isFunction(props.viewerOptions?.viewed)) {
        props.viewerOptions.viewed(event);
      }

      emits("ready");
    },
  });
}

onMounted(() => {
  if (!isNotBlankString(props.src)) {
    emits("error", new Error("文件地址为空"));
    return;
  }

  nextTick(() => {
    initViewer();
  });
});

onUnmounted(() => {
  viewer?.destroy();
  viewer = null;
});
</script>

<template>
  <div>
    <img
      v-show="false"
      ref="imageRef"
      :src="isNotBlankString(src) ? src : undefined"
      @error="$emit('error', undefined)"
    />
  </div>
</template>
