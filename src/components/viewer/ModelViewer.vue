<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import type { ModelUrl } from "@/types/common.ts";
import type { ModelPreviewOptions } from "@/types/options.ts";
import { isNil, isNotNil, isNumber, isPlainObject } from "es-toolkit/predicate";
import { type HTML3DElement } from "@babylonjs/viewer";
import { getExtensionByMimeType, getFileUrl } from "@/utils/utils.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import "@/assets/css/pangju.css";

const props = withDefaults(
  defineProps<
    ModelPreviewOptions & {
      src: ModelUrl | string;
    }
  >(),
  {
    showProgressBar: true,
    showToolBar: true,
    viewerAttributes: undefined,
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
    if (!hasBabylonJs.value) {
      return;
    }

    const fileUrl = getFileUrl(props.src);
    if (isNil(fileUrl)) {
      emits("error", new Error("文件地址为空"));
    } else {
      const modelExtension = getModelExtension(newVal);
      if (
        isNotNil(modelExtension) &&
        modelExtension !== ".glb" &&
        modelExtension !== ".gltf" &&
        isBabylonJsLite.value
      ) {
        console.error("缺少 @babylonjs/core 和 @babylonjs/loaders 模块");
      }

      source.value = fileUrl;
      extension.value = modelExtension;
    }
  },
  { deep: true },
);

const hasBabylonJs = ref(false);
const isBabylonJsLite = ref(false);

const viewerRef = ref<HTML3DElement>();

const source = ref<string>();
const extension = ref<string>();

const engine = computed(() =>
  isBabylonJsLite.value
    ? "WebGPU"
    : (props.viewerAttributes?.engine ?? undefined),
);

const babylonViewerAttributes = computed(() => {
  const { engine, ...attributes } = props.viewerAttributes ?? {};
  return attributes;
});

function getModelExtension(source: ModelUrl | string) {
  if (isPlainObject(source)) {
    const extension = getExtensionByMimeType(source?.mimeType);
    if (isNotNil(extension)) {
      return "." + extension;
    } else if (isNotBlankString(source?.extension)) {
      return source?.extension?.startsWith(".")
        ? source?.extension?.toLowerCase()
        : "." + source?.extension?.toLowerCase();
    }
  }
  return undefined;
}

function handleModelError(error: ErrorEvent) {
  emits("error", error?.error, error.message);
}

function handleLoadingProgressChange() {
  const element = viewerRef.value;
  if (isNil(element)) {
    return;
  }

  if (
    isNumber(element.loadingProgress) &&
    Number.isFinite(element.loadingProgress)
  ) {
    emits("progress", element.loadingProgress);
  }
}

function handleModelChange(e: CustomEvent) {
  if (e.detail) {
    emits("ready");
  }
}

function handleViewerReady() {
  const fileUrl = getFileUrl(props.src);
  if (isNil(fileUrl)) {
    emits("error", new Error("文件地址为空"));
  } else {
    source.value = fileUrl;
  }
}

onMounted(async () => {
  try {
    await import("@babylonjs/core");
    await import("@babylonjs/loaders");

    isBabylonJsLite.value = false;
  } catch {
    try {
      await import("@babylonjs/lite");

      isBabylonJsLite.value = true;
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      console.error(
        "缺少 @babylonjs/core + @babylonjs/loaders 或 @babylonjs/lite 模块",
        error,
      );
    }
  }

  extension.value = getModelExtension(props.src);
  if (
    isNotNil(extension.value) &&
    extension.value !== ".glb" &&
    extension.value !== ".gltf" &&
    isBabylonJsLite.value
  ) {
    console.error("缺少 @babylonjs/core 和 @babylonjs/loaders 模块");
  }

  try {
    await import("@babylonjs/viewer");

    hasBabylonJs.value = true;
  } catch (e) {
    hasBabylonJs.value = false;

    const error = e instanceof Error ? e : new Error(String(e));
    console.error("@babylonjs/viewer 模块加载失败", error);
  }
});
</script>

<template>
  <div>
    <babylon-viewer
      v-if="hasBabylonJs"
      ref="viewerRef"
      class="pangju-wh-100"
      v-bind="babylonViewerAttributes"
      :engine="engine"
      :source="source"
      :extension="extension"
      @loadingprogresschange="handleLoadingProgressChange"
      @modelerror="handleModelError"
      @viewerready="handleViewerReady"
      @modelchange="handleModelChange"
    >
      <!-- eslint-disable-next-line vue/no-deprecated-slot-attribute -->
      <div v-if="!showProgressBar" slot="progress-bar"></div>
      <!-- eslint-disable-next-line vue/no-deprecated-slot-attribute -->
      <div v-if="!showToolBar" slot="tool-bar"></div>
    </babylon-viewer>
  </div>
</template>
