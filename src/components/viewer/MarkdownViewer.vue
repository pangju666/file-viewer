<script lang="ts" setup>
import { computed, ref, shallowRef, watch } from "vue";
import { isNotNil, isNumber, isString } from "es-toolkit/predicate";
import type { MarkdownViewerProps } from "@/types/options.ts";
import { omit } from "es-toolkit/object";
import { isNotBlankString } from "@pangju666/utils/predicate";
import type { FetchResponseError } from "@/types/common.ts";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { NProgress } from "naive-ui";
import "@/assets/css/pangju.css";

const DEFAULT_CATALOG_WIDTH = 350 as const;

const props = withDefaults(defineProps<MarkdownViewerProps>(), {
  viewerProps: undefined,
  showCatalog: true,
  catalogWidth: DEFAULT_CATALOG_WIDTH,
  loadingText: "加载中...",
  contentLoader: undefined,
  showProgressBar: true,
  progressBarHeight: undefined,
});

const emits = defineEmits<{
  /** Markdown 预览就绪 */
  (e: "ready"): void;
  /** 文档加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error: Error | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
  /** 读取进度，`processedSize`/`totalSize` 为已读取与总大小（字节） */
  (e: "progress", processedSize: number, totalSize: number): void;
}>();

const MdEditor = shallowRef<unknown>();

const editorRef = ref();

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

const mdEditorProps = computed(() =>
  omit(props.viewerProps ?? {}, [
    "modelValue" as never,
    "pageFullscreen" as never,
    "preview" as never,
    "htmlPreview" as never,
    "toolbarsExclude" as never,
    "floatingToolbars" as never,
    "noPrettier" as never,
    "tabWidth" as never,
    "tableShape" as never,
    "placeholder" as never,
    "scrollAuto" as never,
    "noUploadImg" as never,
    "autoFocus" as never,
    "disabled" as never,
    "readOnly" as never,
    "maxLength" as never,
    "autoDetectCode" as never,
    "completions" as never,
    "showToolbarName" as never,
    "inputBoxWidth" as never,
    "transformImgUrl" as never,
    "catalogLayout" as never,
    "catalogMaxDepth" as never,
  ]),
);

const catalogWidthValue = computed(() => {
  if (isNumber(props.catalogWidth)) {
    return `${props.catalogWidth}px`;
  } else if (isNotBlankString(props.catalogWidth)) {
    return props.catalogWidth;
  } else {
    return `${DEFAULT_CATALOG_WIDTH}px`;
  }
});

const { result, loading, currentProgress } = useTextContentLoader({
  source: () => props.source,
  contentLoader: props.contentLoader,
  onReady: () => emits("ready"),
  onReset: () => {
    progressStatus.value = "default";
  },
  onError: (error) => {
    progressStatus.value = "error";
    emits("error", error);
  },
  onEmptySource: () => emits("empty-source"),
  onMounted: async () => {
    try {
      MdEditor.value = (await import("md-editor-v3")).MdEditor;
      await import("md-editor-v3/lib/style.css");
    } catch (e) {
      emits("module-load-failed", "md-editor-v3", e);
      return false;
    }
    return true;
  },
  onProgress: (processedSize, totalSize) =>
    emits("progress", processedSize, totalSize),
});

watch(
  () => editorRef.value,
  (editor) => {
    if (isNotNil(editor)) {
      editor?.togglePreviewOnly(true);
      editor?.toggleCatalog(props.showCatalog);
    }
  },
  { immediate: true },
);

watch(
  () => props.showCatalog,
  (val) => {
    if (isNotNil(editorRef.value)) {
      editorRef.value?.toggleCatalog(val);
    }
  },
);

const content = computed(() => {
  if (isString(result.value)) {
    return result.value;
  }
  return result.value?.content;
});
</script>

<template>
  <div class="pangju-markdown-viewer">
    <div v-if="showProgressBar" style="position: relative">
      <n-progress
        v-show="loading"
        class="pangju-progress-bar"
        type="line"
        :percentage="currentProgress"
        indicator-placement="inside"
        :height="progressBarHeight"
        :border-radius="0"
        processing
        :status="progressStatus"
      >
        {{ loadingText }}
      </n-progress>
    </div>
    <component
      :is="MdEditor"
      v-if="MdEditor"
      v-bind="mdEditorProps"
      ref="editorRef"
      style="width: 100%; height: 100%"
      :model-value="content"
      catalog-layout="flat"
      :toolbars="[]"
      :footers="[]"
    ></component>
  </div>
</template>

<style>
.pangju-markdown-viewer {
  .md-editor-catalog-editor {
    width: v-bind(catalogWidthValue);
  }
}
</style>
