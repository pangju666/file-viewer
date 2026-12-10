<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import { JsonViewer as VueJsonViewer } from "vue3-json-viewer";
import "vue3-json-viewer/dist/vue3-json-viewer.css";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";
import type { UrlWithFileEncoding } from "@/types/file.ts";
import type { JsonPreviewOptions } from "@/types/options.ts";
import { isFunction, isNil, isNotNil, isPromise } from "es-toolkit/predicate";

const props = withDefaults(
  defineProps<
    JsonPreviewOptions & {
      src: UrlWithFileEncoding | string;
    }
  >(),
  {
    jsonViewerProps: () => ({
      copyable: true,
      expanded: true,
      expandDepth: 10,
    }),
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
    content.value = {};
    getContent(newVal);
  },
  { deep: true },
);

const bindVueJsonViewerProps = computed(() => {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { value, ...options } = props.jsonViewerProps ?? {};
  return options;
});

const content = ref<Record<string, unknown>>({});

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
        content.value = await response.json();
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
  <div class="json-viewer">
    <vue-json-viewer v-bind="bindVueJsonViewerProps" :value="content" />
  </div>
</template>

<style scoped lang="less">
.json-viewer {
  overflow: auto;
}
</style>
