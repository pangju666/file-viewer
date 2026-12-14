<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import type { OnlyOfficeUrl } from "@/types/common.ts";
import type { OfficePreviewOptions } from "@/types/options.ts";
import {
  type Config,
  type ErrorEvent,
  type Lang,
  type Region,
} from "@onlyoffice/doceditor-types";
import { nanoid } from "nanoid";
import { getFileUrl, hasFileUrl } from "@/utils/utils.ts";
import { isNil, isNotNil, isPlainObject } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";

const props = withDefaults(
  defineProps<
    OfficePreviewOptions & {
      src: OnlyOfficeUrl | string;
      title?: string;
    }
  >(),
  {
    token: undefined,
    title: undefined,
    id: "only-office-editor",
    region: "zh-CN",
    lang: "zh",
    mode: "microsoft",
    onlyOfficeServerUrl: undefined,
    //microsoftViewBaseUrl: "https://view.officeapps.live.com/op/view.aspx",
    microsoftViewBaseUrl: "https://view.officeapps.live.com/op/embed.aspx",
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

const microsoftViewUrl = computed(() => {
  const fileUrl = getFileUrl(props.src);
  if (isNil(fileUrl)) {
    return undefined;
  }
  return `${props.microsoftViewBaseUrl}?src=${encodeURIComponent(fileUrl)}`;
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

const documentType = computed(() => {
  if (isPlainObject(props.src) && isNotBlankString(props.src?.mimeType)) {
    switch (props.src?.mimeType) {
      case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      case "application/msword":
        return "word";
      case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      case "application/vnd.ms-excel":
        return "cell";
      case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      case "application/vnd.ms-powerpoint":
        return "slide";
    }
  }
  return undefined;
});

const fileType = computed(() => {
  if (isPlainObject(props.src) && isNotBlankString(props.src?.mimeType)) {
    switch (props.src?.mimeType) {
      case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        return "docx";
      case "application/msword":
        return "doc";
      case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
        return "xlsx";
      case "application/vnd.ms-excel":
        return "xls";
      case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
        return "pptx";
      case "application/vnd.ms-powerpoint":
        return "ppt";
    }
  }
  return undefined;
});

const onlyOfficeConfig = computed<Config>(() => ({
  documentType: documentType.value,
  token: isNotBlankString(props.token) ? props.token : undefined,
  type: "embedded",
  document: {
    fileType: fileType.value,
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
}));

onMounted(async () => {
  if (props.mode === "onlyOffice") {
    if (!isNotBlankString(props.onlyOfficeServerUrl)) {
      console.warn(
        "[OfficeViewer] 未配置 OnlyOffice 服务器地址 (onlyOfficeServerUrl)。",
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
      v-else-if="mode === 'microsoft' && microsoftViewUrl"
      :src="microsoftViewUrl"
      width="100%"
      height="100%"
      style="padding: 0; margin: 0; border: none"
      @load="$emit('ready')"
    />
  </div>
</template>
