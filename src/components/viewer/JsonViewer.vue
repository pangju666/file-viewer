<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";
import type { UrlWithFileEncoding } from "@/types/common.ts";
import type { JsonPreviewOptions } from "@/types/options.ts";
import {
  isBlob,
  isFunction,
  isNil,
  isNotNil,
  isPromise,
} from "es-toolkit/predicate";
import { utf8Charset } from "@/utils/constants.ts";
import { omit } from "es-toolkit/object";

const props = withDefaults(
  defineProps<
    JsonPreviewOptions & {
      src: UrlWithFileEncoding | string | Blob;
    }
  >(),
  {
    viewerProps: () => ({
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
  (newVal: UrlWithFileEncoding | string | Blob) => {
    content.value = "";
    getContent(newVal);
  },
  { deep: true },
);

const VueJsonViewer = ref<unknown>();

const vueJsonViewerProps = computed(() =>
  omit(props.viewerProps ?? {}, ["value" as never]),
);

const content = ref<string>();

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
    if (isNotNil(error)) {
      emits("error", error instanceof Error ? error : new Error(String(error)));
    }
  }
}

onMounted(async () => {
  try {
    VueJsonViewer.value = (await import("vue3-json-viewer")).JsonViewer;
    import("vue3-json-viewer/dist/vue3-json-viewer.css");
  } catch (e) {
    const error = e instanceof Error ? e : new Error(String(e));
    console.error("vue3-json-viewer 模块加载失败", error);
  }

  getContent(props.src);
});
</script>

<template>
  <div class="json-viewer">
    <component
      :is="VueJsonViewer"
      v-if="VueJsonViewer"
      v-bind="vueJsonViewerProps"
      :value="content"
    ></component>
  </div>
</template>

<style scoped lang="less">
.json-viewer {
  overflow: auto;
}
</style>
