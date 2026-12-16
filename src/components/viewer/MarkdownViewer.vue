<script lang="ts" setup>
import { computed, nextTick, onMounted, ref, watch } from "vue";
import {
  isBlob,
  isFunction,
  isNil,
  isNumber,
  isPromise,
} from "es-toolkit/predicate";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";
import type { UrlWithFileEncoding } from "@/types/common.ts";
import type { MarkdownPreviewOptions } from "@/types/options.ts";
import { omit } from "es-toolkit/object";
import { utf8Charset } from "@/utils/constants.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";

const DEFAULT_CATALOG_WIDTH = 350 as const;

const props = withDefaults(
  defineProps<
    MarkdownPreviewOptions & {
      src: UrlWithFileEncoding | string | Blob;
    }
  >(),
  {
    viewerProps: undefined,
    showCatalog: true,
    catalogWidth: DEFAULT_CATALOG_WIDTH,
    contentLoader: undefined,
  },
);

const emits = defineEmits<{
  (e: "ready"): void;
  (e: "error", error: Error): void;
}>();

watch(
  () => props.src,
  (newVal: UrlWithFileEncoding | string | Blob) => {
    content.value = "";
    getContent(newVal);
  },
  { deep: true },
);

const MdEditor = ref<unknown>();

const editorRef = ref();
const content = ref<string>();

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

async function getContent(src: UrlWithFileEncoding | string | Blob) {
  try {
    if (isBlob(src)) {
      if (isFunction(props.contentLoader)) {
        const result = props.contentLoader(src, utf8Charset);
        content.value = isPromise(result) ? await result : result;
      } else {
        content.value = (await src.text()) ?? "";
      }

      emits("ready");
      return;
    }

    const fileUrl: string | undefined = getFileUrl(src);
    if (isNil(fileUrl)) {
      emits("error", new Error("文件地址为空"));
      return;
    }

    const fileEncoding = getFileEncoding(src);

    if (isFunction(props.contentLoader)) {
      const result = props.contentLoader(fileUrl, fileEncoding);
      content.value = (isPromise(result) ? await result : result) ?? "";
      emits("ready");
    } else {
      const response = await fetch(fileUrl, { redirect: "error" });

      if (response.ok) {
        if (fileEncoding === utf8Charset) {
          content.value = (await response.text()) ?? "";
        } else {
          const decoder = new TextDecoder(fileEncoding);
          content.value = decoder.decode(await response.arrayBuffer());
        }
        emits("ready");
      } else {
        emits(
          "error",
          new Error(`文件加载失败：${response.status} ${response.statusText}`),
        );
      }
    }
  } catch (error) {
    emits("error", error instanceof Error ? error : new Error(String(error)));
  }
}

onMounted(async () => {
  try {
    MdEditor.value = (await import("md-editor-v3")).MdEditor;
    import("md-editor-v3/lib/style.css");
  } catch (e) {
    const error = e instanceof Error ? e : new Error(String(e));
    console.error("md-editor-v3 模块加载失败", error);
  }

  nextTick(() => {
    editorRef.value?.togglePreviewOnly(true);
    if (props.showCatalog) {
      editorRef.value?.toggleCatalog(true);
    }
  });

  getContent(props.src);
});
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
