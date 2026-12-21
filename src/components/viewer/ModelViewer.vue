<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import type { ModelViewerProps } from "@/types/options.ts";
import { isNil, isNotNil, isNumber } from "es-toolkit/predicate";
import { type HTML3DElement } from "@babylonjs/viewer";
import { getFileUrl, parseExtension } from "@/utils/utils.ts";
import "@/assets/css/pangju.css";
import { omit } from "es-toolkit/object";

const props = withDefaults(defineProps<ModelViewerProps>(), {
  showProgressBar: true,
  showToolBar: true,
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
  try {
    await import("@babylonjs/lite");

    isBabylonJsLite.value = true;

    try {
      await import("@babylonjs/viewer/lite");

      hasBabylonJs.value = true;
    } catch (e) {
      hasBabylonJs.value = false;
      emits("module-load-failed", "@babylonjs/viewer", e);
    }
  } catch {
    isBabylonJsLite.value = false;

    try {
      await import("@babylonjs/core");
    } catch (e) {
      emits("module-load-failed", "@babylonjs/core", e);
      return;
    }

    try {
      await import("@babylonjs/loaders");
    } catch (e) {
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

/* Babylon.js 运行时是否已加载 */
const hasBabylonJs = ref(false);
/* 是否为 Lite 模式（轻量运行时，无完整渲染引擎） */
const isBabylonJsLite = ref(false);

/* `babylon-viewer` 元素引用 */
const viewerRef = ref<HTML3DElement>();

/* 模型与引擎是否就绪 */
const isReady = ref(false);
/* 可访问的模型地址，就绪后才赋值给元素 */
const source = ref<string>();
/* 模型扩展名（带前导点） */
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

/* 渲染引擎选择；Lite 模式不使用引擎，否则取 `viewerAttributes.engine` */
const engine = computed(() =>
  isBabylonJsLite.value
    ? undefined
    : (props.viewerAttributes?.engine ?? undefined),
);

/* 透传给 `babylon-viewer` 的原生属性（剔除单独处理的 `engine`、`source`、`extension`） */
const babylonViewerAttributes = computed(() => {
  return omit(props.viewerAttributes ?? {}, [
    "engine" as never,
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
