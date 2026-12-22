<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import type { PdfViewerProps } from "@/types/options.ts";
import type {
  Config,
  ErrorEvent,
  FileType,
  Lang,
  Region,
} from "@onlyoffice/doceditor-types";
import { nanoid } from "nanoid";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { isNil, isNotNil, isPlainObject } from "es-toolkit/predicate";
import { getFileUrl, hasFileUrl, parseExtension } from "@/utils/utils.ts";
import { pdfExtension } from "@/utils/constants.ts";

/* OnlyOffice 模式下按扩展名支持的清单 */
const onlyOfficeSupportedExtensions = [
  pdfExtension,
  "djvu",
  "ofd",
  "oxps",
  "pdf",
  "xps",
];

const props = withDefaults(defineProps<PdfViewerProps>(), {
  token: undefined,
  id: "only-office-pdf-editor",
  region: "zh-CN",
  lang: "zh",
  mode: "pdfjs",
  showTitle: true,
  onlyOfficeServerUrl: undefined,
  pdfjsViewBaseUrl: "https://mozilla.github.io/pdf.js/web/viewer.html",
});

const emits = defineEmits<{
  /** PDF 预览就绪 */
  (e: "ready"): void;
  /** 文档加载出错，`errorDescription` 为可读错误描述，`errorCode` 为错误码 */
  (e: "error", errorDescription?: string, errorCode?: number): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 文件类型不被当前预览方式支持 */
  (e: "unsupported-type"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

watch(
  () => props.source,
  (newVal) => {
    fileType.value = undefined;

    if (!hasFileUrl(newVal)) {
      emits("empty-source");
      return;
    }

    fileType.value = parseExtension(newVal);
    if (
      isNil(fileType.value) ||
      !onlyOfficeSupportedExtensions.includes(fileType.value)
    ) {
      emits("unsupported-type");
    }
  },
  { deep: true },
);

onMounted(async () => {
  if (props.mode === "onlyOffice") {
    if (!isNotBlankString(props.onlyOfficeServerUrl)) {
      console.warn(
        "[PdfViewer] 未配置 OnlyOffice 服务器地址 (onlyOfficeServerUrl)。",
      );
      emits("error", "未配置文档预览服务地址，无法加载文档");
      return;
    }

    fileType.value = parseExtension(props.source);
    if (
      isNil(fileType.value) ||
      !onlyOfficeSupportedExtensions.includes(fileType.value)
    ) {
      emits("unsupported-type");
      return;
    }

    try {
      DocumentEditor.value = (
        await import("@onlyoffice/document-editor-vue")
      ).DocumentEditor;
    } catch (e) {
      emits("module-load-failed", "@onlyoffice/document-editor-vue", e);
      return;
    }

    if (!hasFileUrl(props.source)) {
      emits("empty-source");
    }
  }
});

/* 动态加载的 OnlyOffice 编辑器组件，加载前为 `undefined` */
const DocumentEditor = ref<unknown>();

/* 解析出的扩展名（无有效来源时为 `undefined`） */
const fileType = ref<string>();

/* pdfjs 查看器拼接后的 iframe 地址（携带 `file` 参数），无有效来源时为 `undefined` */
const pdfjsViewUrl = computed(() => {
  const fileUrl = getFileUrl(props.source);
  if (isNil(fileUrl)) {
    return undefined;
  }
  return `${props.pdfjsViewBaseUrl}?file=${encodeURIComponent(fileUrl)}`;
});

/* 是否进入 OnlyOffice 服务端预览模式：`mode=onlyOffice` 且已配置服务器地址且来源有效 */
const onlyOfficeMode = computed(
  () =>
    props.mode === "onlyOffice" &&
    isNotBlankString(props.onlyOfficeServerUrl) &&
    hasFileUrl(props.source),
);

/* 从来源对象中取出的文档 `key`，非对象来源或无 key 时为 `undefined` */
const fileKey = computed(() => {
  if (isPlainObject(props.source) && isNotBlankString(props.source?.key)) {
    return props.source?.key;
  }
  return undefined;
});

/* OnlyOffice 编辑器配置（PDF 文档类型、权限、语言/区域、事件回调） */
const onlyOfficeConfig = computed<Config>(() => {
  return {
    //documentType: "pdf",
    token: isNotBlankString(props.token) ? props.token : undefined,
    type: "embedded",
    document: {
      fileType: fileType.value as FileType,
      key: fileKey.value ?? nanoid(),
      title:
        props.showTitle &&
        isPlainObject(props.source) &&
        isNotBlankString(props.source?.title)
          ? props.source?.title
          : undefined,
      url: getFileUrl(props.source) ?? "",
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
      v-else-if="mode !== 'onlyOffice' && pdfjsViewUrl"
      :src="pdfjsViewUrl"
      width="100%"
      height="100%"
      style="padding: 0; margin: 0; border: none"
      @load="$emit('ready')"
    />
  </div>
</template>
