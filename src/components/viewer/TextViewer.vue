<script lang="ts" setup>
import { onMounted, ref, watch } from "vue";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";
import type { UrlWithFileEncoding } from "@/types/file.ts";
import type { TextPreviewOptions } from "@/types/options.ts";
import { isFunction, isNil, isNotNil, isPromise } from "es-toolkit/predicate";

const props = withDefaults(
  defineProps<
    TextPreviewOptions & {
      src: UrlWithFileEncoding | string;
    }
  >(),
  {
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
  getContent(props.src);
});
</script>

<template>
  <div class="plain-text-viewer">
    <pre>{{ content }}</pre>
  </div>
</template>

<style scoped lang="less">
.plain-text-viewer {
  overflow: hidden auto;
  padding: 15px;
  font-size: 16px;
  color: #000;

  > pre {
    white-space: pre-wrap; /* 保留原始换行 + 允许自动换行 */
    overflow-wrap: break-word;
  }
}
</style>
