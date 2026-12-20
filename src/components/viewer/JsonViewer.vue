<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";
import type { JsonViewerProps } from "@/types/options.ts";
import { isBlob, isFunction, isNil, isPromise } from "es-toolkit/predicate";
import { utf8Charset } from "@/utils/constants.ts";
import { omit } from "es-toolkit/object";
import type {
  FetchResponseError,
  UrlWithFileEncodingSource,
} from "@/types/common.ts";

const props = withDefaults(defineProps<JsonViewerProps>(), {
  viewerProps: () => ({
    copyable: true,
    expanded: true,
    expandDepth: 10,
  }),
  contentLoader: undefined,
});

const emits = defineEmits<{
  /** JSON 预览就绪 */
  (e: "ready"): void;
  /** 内容加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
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
    Vue3JsonViewer.value = (await import("vue3-json-viewer")).JsonViewer;
    await import("vue3-json-viewer/dist/vue3-json-viewer.css");
  } catch (e) {
    emits("module-load-failed", "vue3-json-viewer", e);
    return;
  }

  fetchController = new AbortController();
  await getContent(props.source, fetchController.signal);
});

onUnmounted(() => {
  generation += 1;
  fetchController?.abort();
});

/** 动态加载的 vue3-json-viewer 组件，加载前为 `undefined` */
const Vue3JsonViewer = ref<unknown>();

/** 透传给 JSON 查看器的属性（剔除由组件单独控制的 `value`） */
const vueJsonViewerProps = computed(() =>
  omit(props.viewerProps ?? {}, ["value" as never]),
);

/** 解析后的 JSON 文本内容，加载前为 `undefined` */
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
  <div class="json-viewer">
    <component
      :is="Vue3JsonViewer"
      v-if="Vue3JsonViewer"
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
