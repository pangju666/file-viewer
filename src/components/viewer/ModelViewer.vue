<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import type { ModelViewerProps } from "@/types/options.ts";
import { isNil, isNotNil, isNumber, isPlainObject } from "es-toolkit/predicate";
import { type HTML3DElement } from "@babylonjs/viewer";
import { getExtensionByMimeType, getFileUrl } from "@/utils/utils.ts";
import "@/assets/css/pangju.css";
import { omit } from "es-toolkit/object";
import type { ModelViewerSource } from "@/types/common.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { getExtensionSync } from "@pangju666/utils/file";

const props = withDefaults(defineProps<ModelViewerProps>(), {
  showProgressBar: true,
  showToolBar: true,
  babylonjsEngine: "full",
  viewerAttributes: undefined,
});

const emits = defineEmits<{
  /** 模型预览就绪 */
  (e: "ready"): void;
  /** 模型加载进度，`loadingProgress` 为进度值（0~1） */
  (e: "progress", loadingProgress: number): void;
  /** 模型或引擎加载出错，`error` 为错误对象，`message` 为错误信息 */
  (e: "error", error?: unknown, message?: string): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

onMounted(async () => {
  if (props.babylonjsEngine === "lite") {
    try {
      await import("@babylonjs/lite");
    } catch (e) {
      emits("module-load-failed", "@babylonjs/lite", e);
      return;
    }

    try {
      await import("@babylonjs/viewer/lite");

      hasBabylonJs.value = true;
    } catch (e) {
      hasBabylonJs.value = false;
      emits("module-load-failed", "@babylonjs/viewer/lite", e);
    }
  } else {
    try {
      await import("@babylonjs/core");
    } catch (e) {
      hasBabylonJs.value = false;
      emits("module-load-failed", "@babylonjs/core", e);
      return;
    }

    try {
      await import("@babylonjs/loaders");
    } catch (e) {
      hasBabylonJs.value = false;
      emits("module-load-failed", "@babylonjs/loaders", e);
      return;
    }

    try {
      await import("@babylonjs/viewer");

      hasBabylonJs.value = true;
    } catch (e) {
      hasBabylonJs.value = false;
      emits("module-load-failed", "@babylonjs/viewer", e);
    }
  }
});

const hasBabylonJs = ref(false);

const viewerRef = ref<HTML3DElement>();

const isReady = ref(false);
const source = ref<string>();
const extension = ref<string>();

watch(
  () => props.source,
  (newVal) => {
    const fileUrl = getFileUrl(newVal);
    if (isNil(fileUrl)) {
      emits("empty-source");
      return;
    }

    const modelExtension = parseExtension(newVal);
    extension.value = isNotNil(modelExtension)
      ? "." + modelExtension
      : undefined;

    source.value = isReady.value ? fileUrl : undefined;
  },
  { deep: true, immediate: true },
);

const babylonViewerAttributes = computed(() => {
  if (props.babylonjsEngine === "lite") {
    return omit(props.viewerAttributes ?? {}, [
      "source" as never,
      "extension" as never,
      "engine" as never,
    ]);
  }
  return omit(props.viewerAttributes ?? {}, [
    "source" as never,
    "extension" as never,
  ]);
});

function handleEnvironmentError(error: ErrorEvent) {
  emits("error", error?.error, error.message);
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
  isReady.value = true;
  const fileUrl = getFileUrl(props.source);

  if (isNil(fileUrl)) {
    emits("empty-source");
  } else {
    source.value = fileUrl;
  }
}

function parseExtension(source: ModelViewerSource | string) {
  let extension;

  if (isPlainObject(source)) {
    extension = getExtensionByMimeType(source?.mimeType);

    if (isNil(extension) && isNotBlankString(source?.extension)) {
      extension = source?.extension.startsWith(".")
        ? source?.extension.substring(1, source?.extension.length).toLowerCase()
        : source.extension.toLowerCase();
    }

    if (isNil(extension) && isNotBlankString(source?.url)) {
      extension = getExtensionSync(source?.url);
    }
  } else if (isNotBlankString(source)) {
    extension = getExtensionSync(source);
  }

  return extension;
}
</script>

<template>
  <div>
    <babylon-viewer
      v-if="hasBabylonJs"
      ref="viewerRef"
      class="pangju-wh-100"
      v-bind="babylonViewerAttributes"
      :source="source"
      :extension="extension"
      @loadingprogresschange="handleLoadingProgressChange"
      @environmenterror="handleEnvironmentError"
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
