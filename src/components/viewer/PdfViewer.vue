<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import type { PdfUrl } from "@/types/common.ts";
import type { PdfPreviewOptions } from "@/types/options.ts";
import {
  type Config,
  type ErrorEvent,
  type Lang,
  type Region,
} from "@onlyoffice/doceditor-types";
import { nanoid } from "nanoid";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { isNil, isNotNil, isPlainObject } from "es-toolkit/predicate";
import { getFileUrl, hasFileUrl } from "@/utils/utils.ts";

const props = withDefaults(
  defineProps<
    PdfPreviewOptions & {
      src: PdfUrl | string;
      title?: string;
    }
  >(),
  {
    token: undefined,
    title: undefined,
    id: "only-office-pdf-editor",
    region: "zh-CN",
    lang: "zh",
    mode: "pdfjs",
    onlyOfficeServerUrl: undefined,
    pdfjsViewBaseUrl: "https://mozilla.github.io/pdf.js/web/viewer.html",
  },
);

const emits = defineEmits<{
  (e: "ready"): void;
  (e: "error", errorDescription?: string, errorCode?: number): void;
}>();

watch(
  () => props.src,
  (newVal) => {
    if (!hasFileUrl(newVal)) {
      emits("error", "文件地址为空");
    }
  },
  { deep: true },
);

const DocumentEditor = ref<unknown>();

const pdfjsViewUrl = computed(() => {
  const fileUrl = getFileUrl(props.src);
  if (isNil(fileUrl)) {
    return undefined;
  }
  return `${props.pdfjsViewBaseUrl}?file=${encodeURIComponent(fileUrl)}`;
});

const onlyOfficeMode = computed(
  () =>
    props.mode === "onlyOffice" &&
    isNotBlankString(props.onlyOfficeServerUrl) &&
    hasFileUrl(props.src),
);

const fileKey = computed(() => {
  if (isPlainObject(props.src) && isNotBlankString(props.src?.key)) {
    return props.src?.key;
  }
  return undefined;
});

const onlyOfficeConfig = computed<Config>(() => {
  const config: Config = {
    documentType: "pdf",
    token: isNotBlankString(props.token) ? props.token : undefined,
    type: "embedded",
    document: {
      fileType: "pdf",
      key: fileKey.value ?? nanoid(),
      title: isNotBlankString(props.title) ? props.title : undefined,
      url: getFileUrl(props.src) ?? "",
      permissions: {
        copy: true,
        download: true,
        print: true,
        chat: false,
        comment: false,
      },
    },
    editorConfig: {
      customization: {
        anonymous: {
          request: false,
        },
        close: {
          visible: false,
        },
      },
      lang: props.lang as Lang,
      region: props.region as Region,
      mode: "view",
    },
    events: {
      onAppReady: () => emits("ready"),
      onError: (e: ErrorEvent) => {
        if (isNotNil(e?.data)) {
          emits("error", e.data?.errorDescription, e.data?.errorCode);
        }
      },
    },
  };
  return config;
});

onMounted(async () => {
  if (props.mode === "onlyOffice") {
    if (!isNotBlankString(props.onlyOfficeServerUrl)) {
      console.warn(
        "[PdfViewer] 未配置 OnlyOffice 服务器地址 (onlyOfficeServerUrl)。",
      );
      emits("error", "无法加载文档，预览服务不可用");
    }

    try {
      DocumentEditor.value = (
        await import("@onlyoffice/document-editor-vue")
      ).DocumentEditor;
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      console.error("@onlyoffice/document-editor-vue 模块加载失败", error);
    }
  }

  if (!hasFileUrl(props.src)) {
    emits("error", "文件地址为空");
  }
});
</script>

<template>
  <div style="overflow: hidden">
    <component
      :is="DocumentEditor"
      v-if="onlyOfficeMode && DocumentEditor"
      :id="id"
      :document-server-url="onlyOfficeServerUrl ?? ''"
      :config="onlyOfficeConfig"
    />
    <iframe
      v-else-if="mode === 'pdfjs' && pdfjsViewUrl"
      :src="pdfjsViewUrl"
      width="100%"
      height="100%"
      style="padding: 0; margin: 0; border: none"
      @load="$emit('ready')"
    />
  </div>
</template>
