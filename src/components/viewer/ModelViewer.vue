<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import "@babylonjs/viewer";
import type { UrlWithMimeType } from "@/types/file.ts";
import type { ModelPreviewOptions } from "@/types/options.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { isNil, isNumber, isPlainObject } from "es-toolkit/predicate";
import { isString } from "es-toolkit";
import { type HTML3DElement } from "@babylonjs/viewer";

const props = withDefaults(
  defineProps<
    ModelPreviewOptions & {
      src: UrlWithMimeType | string;
    }
  >(),
  {
    showProgressBar: true,
    babylonViewerAttributes: undefined,
  },
);

const emits = defineEmits<{
  (e: "ready"): void;
  (e: "progress", loadingProgress: number): void;
  (e: "error", error?: Error, errorMessage?: string): void;
}>();

watch(
  () => props.src,
  (newVal) => {
    if (isString(newVal) && isNotBlankString(newVal)) {
      source.value = newVal;
      extension.value = undefined;
    } else if (isPlainObject(newVal) && isNotBlankString(newVal?.url)) {
      source.value = newVal?.url;
      extension.value = getExtension(newVal?.mimeType);
    } else {
      source.value = undefined;
      extension.value = undefined;

      emits("error", undefined, "模型地址为空");
    }
  },
  { deep: true },
);

const bindBabylonViewerAttributes = computed(() => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { source, extension, ...options } = props.babylonViewerAttributes ?? {};
  return options;
});

const viewerRef = ref<HTML3DElement>();

const source = ref<string>();
const extension = ref<string>();

const getExtension = (mimeType?: string) => {
  switch (mimeType) {
    case "model/gltf-binary":
      return ".glb";
    case "model/gltf+json":
      return ".gltf";
    case "model/obj":
      return ".obj";
    case "model/x.stl-binary":
      return ".stl";
    default:
      return undefined;
  }
};

const handleModelError = (error: ErrorEvent) => {
  emits("error", error?.error, error.message);
};

const handleLoadingProgressChange = () => {
  const element = viewerRef.value;
  if (isNil(element)) {
    return;
  }

  if (isNumber(element.loadingProgress)) {
    emits("progress", element.loadingProgress);
  }
};

const handleModelChange = (e: CustomEvent) => {
  if (e.detail) {
    emits("ready");
  }
};

const handleViewerReady = () => {
  if (isString(props.src) && isNotBlankString(props.src)) {
    source.value = props.src;
  } else if (isPlainObject(props.src) && isNotBlankString(props.src?.url)) {
    source.value = props.src?.url;
  } else {
    emits("error", new Error("模型地址为空"));
  }
};

onMounted(() => {
  if (isPlainObject(props.src) && isNotBlankString(props.src?.mimeType)) {
    extension.value = getExtension(props.src.mimeType);
  }
});
</script>

<template>
  <babylon-viewer
    ref="viewerRef"
    v-bind="bindBabylonViewerAttributes"
    :source="source"
    :extension="extension"
    @loadingprogresschange="handleLoadingProgressChange"
    @modelerror="handleModelError"
    @viewerready="handleViewerReady"
    @modelchange="handleModelChange"
  >
    <!-- eslint-disable-next-line vue/no-deprecated-slot-attribute -->
    <div v-if="!showProgressBar" slot="progress-bar"></div>
  </babylon-viewer>
</template>
