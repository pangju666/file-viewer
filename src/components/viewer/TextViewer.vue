<script lang="ts" setup>
import { onMounted, ref, watch } from "vue";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";
import type { TextViewerProps } from "@/types/options.ts";
import { isBlob, isFunction, isNil, isPromise } from "es-toolkit/predicate";
import { utf8Charset } from "@/utils/constants.ts";
import type {
  FetchResponseError,
  UrlWithFileEncodingSource,
} from "@/types/common.ts";

const props = withDefaults(defineProps<TextViewerProps>(), {
  contentLoader: undefined,
});

const emits = defineEmits<{
  /** 文本预览就绪 */
  (e: "ready"): void;
  /** 文本加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error?: unknown | FetchResponseError): void;
  /** 文件来源地址为空，未进入加载流程 */
  (e: "empty-source"): void;
}>();

watch(
  () => props.source,
  (newVal) => {
    content.value = "";
    getContent(newVal);
  },
  { deep: true },
);

onMounted(() => {
  getContent(props.source);
});

/** 解析后的纯文本内容，加载前为 `undefined` */
const content = ref<string>();

/** 读取并解析来源内容：Blob 直接读取，URL 按编码 fetch；失败时抛出交由外层捕获 */
async function getContent(src: UrlWithFileEncodingSource | string | Blob) {
  try {
    if (isBlob(src)) {
      if (isFunction(props.contentLoader)) {
        const result = props.contentLoader(src, utf8Charset);
        content.value = (isPromise(result) ? await result : result) ?? "";
      } else {
        content.value = (await src.text()) ?? "";
      }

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
        emits("error", {
          status: response.status,
          text: await response.text(),
        });
      }
    }
  } catch (e) {
    emits("error", e);
  }
}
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
