<script lang="ts" setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import {
  isBlob,
  isFunction,
  isNil,
  isNumber,
  isPromise,
} from "es-toolkit/predicate";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";
import type { MarkdownViewerProps } from "@/types/options.ts";
import { omit } from "es-toolkit/object";
import { utf8Charset } from "@/utils/constants.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import type {
  FetchResponseError,
  UrlWithFileEncodingSource,
} from "@/types/common.ts";

/** 文章目录默认宽度（px）。 */
const DEFAULT_CATALOG_WIDTH = 350 as const;

const props = withDefaults(defineProps<MarkdownViewerProps>(), {
  viewerProps: undefined,
  showCatalog: true,
  catalogWidth: DEFAULT_CATALOG_WIDTH,
  contentLoader: undefined,
});

const emits = defineEmits<{
  /** Markdown 预览就绪 */
  (e: "ready"): void;
  /** 文档加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error?: unknown | FetchResponseError): void;
  /** 文件来源地址为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

watch(
  () => props.source,
  (newVal) => {
    generation += 1;
    content.value = "";

    fetchController?.abort();
    fetchController = new AbortController();

    getContent(newVal, fetchController.signal);
  },
  { deep: true },
);

onMounted(async () => {
  try {
    MdEditor.value = (await import("md-editor-v3")).MdEditor;
    await import("md-editor-v3/lib/style.css");
  } catch (e) {
    emits("module-load-failed", "md-editor-v3", e);
    return;
  }

  await nextTick(() => {
    editorRef.value?.togglePreviewOnly(true);
    if (props.showCatalog) {
      editorRef.value?.toggleCatalog(true);
    }
  });

  fetchController = new AbortController();
  await getContent(props.source, fetchController.signal);
});

onUnmounted(() => {
  generation += 1;
  fetchController?.abort();
});

/** 动态加载的 md-editor-v3 编辑器组件，加载前为 `undefined` */
const MdEditor = ref<unknown>();

/** 编辑器实例引用，用于切换预览模式与目录 */
const editorRef = ref();

/** 解析后的 Markdown 文本内容，加载前为 `undefined` */
const content = ref<string>();

/** 加载代际序号：每次切换来源递增，在途旧代据此丢弃过期结果 */
let generation = 0;

/** 当前代际的 fetch 控制器，切换来源或卸载时中断旧请求 */
let fetchController: AbortController | undefined;

/** 透传给编辑器的属性（剔除由组件单独控制的受控属性） */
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

/** 目录宽度的 CSS 取值：数字补 `px`，非空字符串原样使用，否则回退默认宽度 */
const catalogWidthValue = computed(() => {
  if (isNumber(props.catalogWidth)) {
    return `${props.catalogWidth}px`;
  } else if (isNotBlankString(props.catalogWidth)) {
    return props.catalogWidth;
  } else {
    return `${DEFAULT_CATALOG_WIDTH}px`;
  }
});

/** 读取并解析来源内容：Blob 直接读取，URL 按编码 fetch；失败时抛出交由外层捕获 */
async function getContent(
  src: UrlWithFileEncodingSource | string | Blob,
  signal?: AbortSignal,
) {
  const gen = generation;
  try {
    if (isBlob(src)) {
      let text: string;
      if (isFunction(props.contentLoader)) {
        const result = props.contentLoader(src, utf8Charset);
        text = (isPromise(result) ? await result : result) ?? "";
      } else {
        text = (await src.text()) ?? "";
      }
      if (gen !== generation) return;
      content.value = text;
      emits("ready");
      return;
    }

    const fileUrl: string | undefined = getFileUrl(src);
    if (isNil(fileUrl)) {
      emits("empty-source");
      return;
    }

    const fileEncoding = getFileEncoding(src);

    if (isFunction(props.contentLoader)) {
      const result = props.contentLoader(fileUrl, fileEncoding);
      const text = (isPromise(result) ? await result : result) ?? "";
      if (gen !== generation) return;
      content.value = text;
      emits("ready");
    } else {
      const response = await fetch(fileUrl, { redirect: "error", signal });

      if (response.ok) {
        if (fileEncoding === utf8Charset) {
          content.value = (await response.text()) ?? "";
        } else {
          const decoder = new TextDecoder(fileEncoding);
          content.value = decoder.decode(await response.arrayBuffer());
        }
        if (gen === generation) emits("ready");
      } else if (gen === generation) {
        emits("error", {
          status: response.status,
          text: await response.text(),
        });
      }
    }
  } catch (e) {
    if (gen === generation && !signal?.aborted) {
      emits("error", e);
    }
  }
}
</script>

<template>
  <div class="markdown-viewer">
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
.markdown-viewer {
  .md-editor-catalog-editor {
    width: v-bind(catalogWidthValue);
  }
}
</style>
