<script lang="ts" setup>
import { computed, ref, shallowRef, watch } from "vue";
import { isNotNil, isNumber } from "es-toolkit/predicate";
import type { MarkdownViewerProps } from "@/types/options.ts";
import { omit } from "es-toolkit/object";
import type { FetchResponseError } from "@/types/common.ts";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { NSpin } from "naive-ui";
import "@/assets/css/pangju.css";
import { isFiniteNumber, isNotBlankString } from "@pangju666/utils/predicate";

const props = withDefaults(defineProps<MarkdownViewerProps>(), {
  viewerProps: undefined,
  showCatalog: true,
  catalogWidth: 350,
  contentLoader: undefined,
  showLoading: true,
  loadingSize: "large",
  contentClass: undefined,
  contentStyle: undefined,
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
  /**
   * 读取进度。`phase` 为加载阶段：`fetch` 文件加载（下载/读取）、`render` 文档渲染；
   * `loadingProgress` 为该阶段进度：`fetch` 为连续读取百分比，`render` 仅在阶段开始与结束上报 `0` 与 `100`。
   */
  (e: "progress", phase: "fetch" | "render", loadingProgress: number): void;
}>();

watch(
  () => props.showCatalog,
  (val) => {
    if (isNotNil(editorRef.value)) {
      editorRef.value?.toggleCatalog(val);
    }
  },
);

const { loading, isCurrent } = useTextContentLoader({
  source: () => props.source,
  contentLoader: props.contentLoader,
  onReset: () => {
    content.value = "";
    isReady.value = false;
  },
  onError: (error) => {
    if (isCurrent()) {
      isReady.value = true;
      content.value = "";

      emits("error", error);
    }
  },
  onReady: (result) => {
    if (isCurrent()) {
      content.value = result;

      reportProgress("render", 0);
    }
  },
  onEmptySource: () => {
    if (isCurrent()) {
      content.value = "";
      isReady.value = true;

      emits("empty-source");
    }
  },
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
  onProgress: handleFetchProgress,
});

const MdEditor = shallowRef<unknown>();

const editorRef = ref();

const loadingText = ref<string>();

const isReady = ref<boolean>(false);

const content = ref<string>("");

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

const catalogWidth = computed(() => {
  if (isNumber(props.catalogWidth)) {
    return `${props.catalogWidth}px`;
  }
  return props.catalogWidth;
});

const spinContentClass = computed(
  () =>
    `pangju-wh-100 "${isNotBlankString(props.contentClass) ? props.contentClass : ""}`,
);

function handleMdEditorChange() {
  if (isCurrent()) {
    isReady.value = true;
    reportProgress("render", 100);
    emits("ready");
  }
}

function reportProgress(phase: "fetch" | "render", loadingProgress: number) {
  if (!isCurrent()) {
    return;
  }

  switch (phase) {
    case "fetch":
      loadingText.value = `正在加载文件 ${loadingProgress}%`;
      emits("progress", "fetch", loadingProgress);
      break;
    case "render":
      loadingText.value = "正在渲染文档...";
      emits("progress", "render", loadingProgress);
      break;
  }
}

function handleFetchProgress(processedSize: number, totalSize: number) {
  if (isFiniteNumber(totalSize) && totalSize > 0) {
    reportProgress(
      "fetch",
      Math.min(Math.floor((processedSize / totalSize) * 100), 100),
    );
  }
}
</script>

<template>
  <div>
    <n-spin
      v-if="showLoading"
      :size="loadingSize"
      class="pangju-wh-100"
      :description="loadingText"
      :content-class="spinContentClass"
      :content-style="contentStyle"
      :show="loading || !isReady"
    >
      <div class="markdown-viewer pangju-wh-100">
        <component
          :is="MdEditor"
          v-if="MdEditor"
          v-bind="mdEditorProps"
          ref="editorRef"
          :model-value="content"
          catalog-layout="flat"
          :toolbars="[]"
          :footers="[]"
          :on-change="handleMdEditorChange"
        ></component>
      </div>
    </n-spin>
    <div v-else class="markdown-viewer pangju-wh-100">
      <component
        :is="MdEditor"
        v-if="MdEditor"
        v-bind="mdEditorProps"
        ref="editorRef"
        :model-value="content"
        catalog-layout="flat"
        :toolbars="[]"
        :footers="[]"
        :on-change="handleMdEditorChange"
      ></component>
    </div>
  </div>
</template>

<style>
.markdown-viewer {
  .md-editor {
    width: 100%;
    height: 100%;
  }

  .md-editor-catalog-editor {
    width: v-bind(catalogWidth);
  }
}
</style>
