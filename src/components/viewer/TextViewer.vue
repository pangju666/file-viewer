<script lang="ts" setup>
import { onMounted, onUnmounted, ref, watch } from "vue";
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
    generation += 1;
    content.value = "";

    fetchController?.abort();
    fetchController = new AbortController();

    getContent(newVal, fetchController.signal);
  },
  { deep: true },
);

onMounted(() => {
  fetchController = new AbortController();
  getContent(props.source, fetchController.signal);
});

onUnmounted(() => {
  generation += 1;
  fetchController?.abort();
});

/** 解析后的纯文本内容，加载前为 `undefined` */
const content = ref<string>();

/** 加载代际序号：每次切换来源递增，在途旧代据此丢弃过期结果 */
let generation = 0;

/** 当前代际的 fetch 控制器，切换来源或卸载时中断旧请求 */
let fetchController: AbortController | undefined;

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
