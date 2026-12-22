<script lang="ts" setup>
import { computed, nextTick, ref } from "vue";
import { isNumber } from "es-toolkit/predicate";
import type { MarkdownViewerProps } from "@/types/options.ts";
import { omit } from "es-toolkit/object";
import { isNotBlankString } from "@pangju666/utils/predicate";
import type { FetchResponseError } from "@/types/common.ts";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { NProgress } from "naive-ui";
import "@/assets/css/pangju.css";

/* 文章目录默认宽度（px）。 */
const DEFAULT_CATALOG_WIDTH = 350 as const;

const props = withDefaults(defineProps<MarkdownViewerProps>(), {
  viewerProps: undefined,
  showCatalog: true,
  catalogWidth: DEFAULT_CATALOG_WIDTH,
  loadingText: "下载中...",
  contentLoader: undefined,
  showProgressBar: true,
  progressBarHeight: undefined,
});

const emits = defineEmits<{
  /** Markdown 预览就绪 */
  (e: "ready"): void;
  /** 文档加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error?: unknown | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
  /** 读取进度，`processedSize`/`totalSize` 为已读取与总大小（字节） */
  (e: "progress", processedSize: number, totalSize: number): void;
}>();

/* 动态加载的 md-editor-v3 编辑器组件，加载前为 `undefined` */
const MdEditor = ref<unknown>();

/* 编辑器实例引用，用于切换预览模式与目录 */
const editorRef = ref();

/* 进度条状态：加载中为 `default`，完成 / 出错等分别置 `success` / `error` 等 */
const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

/* 透传给编辑器的属性（剔除由组件单独控制的受控属性） */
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

/* 目录宽度的 CSS 取值：数字补 `px`，非空字符串原样使用，否则回退默认宽度 */
const catalogWidthValue = computed(() => {
  if (isNumber(props.catalogWidth)) {
    return `${props.catalogWidth}px`;
  } else if (isNotBlankString(props.catalogWidth)) {
    return props.catalogWidth;
  } else {
    return `${DEFAULT_CATALOG_WIDTH}px`;
  }
});

const { content, loading, currentProgress } = useTextContentLoader({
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
  beforeMount: async () => {
    try {
      MdEditor.value = (await import("md-editor-v3")).MdEditor;
      await import("md-editor-v3/lib/style.css");
    } catch (e) {
      emits("module-load-failed", "md-editor-v3", e);
      return false;
    }

    await nextTick(() => {
      editorRef.value?.togglePreviewOnly(true);
      if (props.showCatalog) {
        editorRef.value?.toggleCatalog(true);
      }
    });
    return true;
  },
  onProgress: (processedSize, totalSize) =>
    emits("progress", processedSize, totalSize),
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
