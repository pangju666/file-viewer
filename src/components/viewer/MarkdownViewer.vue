<script lang="ts" setup>
import { MdEditor } from "md-editor-v3";
import "md-editor-v3/lib/style.css";
import { computed, onMounted, ref, watch } from "vue";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";
import type { UrlWithFileEncoding } from "@/types/file.ts";
import type { MarkdownPreviewOptions } from "@/types/options.ts";
import { isFunction, isNil, isNotNil, isPromise } from "es-toolkit/predicate";

const props = withDefaults(
  defineProps<
    MarkdownPreviewOptions & {
      src: UrlWithFileEncoding | string;
    }
  >(),
  {
    mdPreviewProps: undefined,
    showCatalog: true,
    catalogWidth: 350,
    contentLoader: undefined,
  },
);

const emits = defineEmits<{
  (e: "ready"): void;
  (e: "error", error: Error): void;
}>();

watch(
  () => props.src,
  (newVal: UrlWithFileEncoding | string) => {
    content.value = "";
    getContent(newVal);
  },
  { deep: true },
);

const bindMdEditorProps = computed(() => {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { toolbars, modelValue, footers, ...options } =
    props.mdPreviewProps ?? {};
  return options;
});

const editorRef = ref();
const content = ref<string>();

async function getContent(src: UrlWithFileEncoding | string) {
  const fileUrl: string | null = getFileUrl(src);
  if (isNil(fileUrl)) {
    emits("error", new Error("文件地址为空"));
    return;
  }
  const fileEncoding = getFileEncoding(src);
  try {
    if (isFunction(props.contentLoader)) {
      const result = props.contentLoader(fileUrl, fileEncoding);
      content.value = isPromise(result) ? await result : result;
      emits("ready");
    } else {
      const response = await fetch(fileUrl);
      if (response.ok) {
        content.value = await response.text();
        emits("ready");
      } else {
        emits("error", new Error(response.text()));
      }
    }
  } catch (error) {
    if (isNotNil(error)) {
      emits("error", error instanceof Error ? error : new Error(String(error)));
    }
  }
}

onMounted(() => {
  editorRef.value?.togglePreviewOnly(true);
  if (props.showCatalog) {
    editorRef.value?.toggleCatalog(true);
  }

  getContent(props.src);
});
</script>

<template>
  <div>
    <md-editor
      v-bind="bindMdEditorProps"
      ref="editorRef"
      style="width: 100%; height: 100%"
      :model-value="content"
      :toolbars="[]"
      :footers="[]"
      @remount="$emit('ready')"
    ></md-editor>
  </div>
</template>

<style>
.md-editor-catalog-editor {
  width: v-bind(catalogWidth) px;
}
</style>
