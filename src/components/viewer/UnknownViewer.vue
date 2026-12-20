<script lang="ts" setup>
import { nextTick, onMounted, watch } from "vue";
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";
import type { UnknownViewerProps } from "@/types/options.ts";

const props = withDefaults(
  defineProps<
    UnknownViewerProps & {
      filename?: string;
      src?: string;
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
