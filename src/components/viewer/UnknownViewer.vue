<script lang="ts" setup>
import { nextTick, onMounted, watch } from "vue";
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";
import type { UnknownViewerProps } from "@/types/options.ts";

const props = withDefaults(
  defineProps<
    UnknownViewerProps & {
      /** 文件名，展示在占位描述区 */
      filename?: string;
      /** 文件地址，展示为可访问链接 */
      src?: string;
      /** 文件 MIME 类型，展示在描述区 */
      mimeType?: string;
    }
  >(),
  {
    title: "不支持预览该文件",
    filename: undefined,
    src: undefined,
    mimeType: undefined,
    status: "warning",
  },
);

const emits = defineEmits<{
  /** 未知类型占位组件已渲染 */
  (e: "ready"): void;
}>();

watch(
  [() => props.filename, () => props.mimeType, () => props.src],
  () => emits("ready"),
  { flush: "post" },
);

onMounted(() => {
  nextTick(() => emits("ready"));
});
</script>

<template>
  <error-viewer
    :reason="title"
    :status="status"
    :filename="filename"
    :src="src"
    :mime-type="mimeType"
  />
</template>
