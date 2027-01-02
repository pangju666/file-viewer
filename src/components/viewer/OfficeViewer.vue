<script lang="ts" setup>
import { computed, onMounted, ref, shallowRef, watch } from "vue";
import type { OfficeViewerProps } from "@/types/options.ts";
import type {
  Config,
  ErrorEvent,
  DocumentType,
  FileType,
} from "@onlyoffice/doceditor-types";
import { nanoid } from "nanoid";
import {
  getExtensionByMimeType,
  getFileUrl,
  hasFileUrl,
} from "@/utils/utils.ts";
import { getExtensionSync } from "@pangju666/utils/file";
import { isNil, isNotNil, isPlainObject } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import type { OfficeViewerSource } from "@/types/common.ts";
import {
  MICROSOFT_OFFICE_EXTENSIONS,
  ONLY_OFFICE_SUPPORTED_CELL_MIME_TYPES,
  ONLY_OFFICE_SUPPORTED_DIAGRAM_MIME_TYPES,
  ONLY_OFFICE_SUPPORTED_OFFICE_EXTENSIONS,
  ONLY_OFFICE_SUPPORTED_SLIDE_MIME_TYPES,
  ONLY_OFFICE_SUPPORTED_WORD_MIME_TYPES,
} from "@/utils/constants.ts";

const UNKNOWN_FILE_TYPE = "unknown";

const DEFAULT_ONLY_OFFICE_LANG = "zh";

const DEFAULT_ONLY_OFFICE_REGION = "zh-CN";

const DEFAULT_ONLY_OFFICE_ID = "only-office-document-editor";

const props = withDefaults(defineProps<OfficeViewerProps>(), {
  mode: "microsoft",
  //microsoftViewBaseUrl: "https://view.officeapps.live.com/op/view.aspx",
  microsoftViewBaseUrl: "https://view.officeapps.live.com/op/embed.aspx",
  onlyOfficeOptions: undefined,
});

const emits = defineEmits<{
  /** Office 文档预览就绪 */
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
    documentType.value = undefined;
    fileType.value = undefined;

    if (!hasFileUrl(newVal)) {
      emits("empty-source");
      return;
    }

    fileType.value = getFileType(newVal);

    if (props.mode === "onlyOffice") {
      documentType.value = getDocumentType(newVal);
      if (isNil(fileType.value) && isNil(documentType.value)) {
        emits("unsupported-type");
        return;
      }
    } else {
      if (fileType.value === UNKNOWN_FILE_TYPE) {
        emits("unsupported-type");
        return;
      }
    }
  },
  { deep: true },
);

onMounted(async () => {
  if (!hasFileUrl(props.source)) {
    emits("empty-source");
  }

  if (props.mode === "onlyOffice") {
    if (!isNotBlankString(props.onlyOfficeOptions?.onlyOfficeServerUrl)) {
      console.error(
        "[OfficeViewer] 未配置 OnlyOffice 服务器地址 (onlyOfficeServerUrl)。",
      );
      emits("error", "未配置文档预览服务地址，无法加载文档");
      return;
    }

    if (isNotNil(props.source)) {
      documentType.value = getDocumentType(props.source);
      fileType.value = getFileType(props.source);

      if (isNil(fileType.value) && isNil(documentType.value)) {
        emits("unsupported-type");
        return;
      }
    }

    try {
      DocumentEditor.value = (
        await import("@onlyoffice/document-editor-vue")
      ).DocumentEditor;
    } catch (e) {
      emits("module-load-failed", "@onlyoffice/document-editor-vue", e);
      return;
    }
  }
});

const DocumentEditor = shallowRef<unknown>();

const fileType = ref<string>();

const documentType = ref<DocumentType | undefined>();

const microsoftViewUrl = computed(() => {
  const fileUrl = getFileUrl(props.source);
  if (isNil(fileUrl)) {
    return undefined;
  }
  return `${props.microsoftViewBaseUrl}?src=${encodeURIComponent(fileUrl)}`;
});

const onlyOfficeMode = computed(
  () =>
    props.mode === "onlyOffice" &&
    hasFileUrl(props.source) &&
    (isNotNil(fileType.value) || isNotNil(documentType.value)),
);

const onlyOfficeConfig = computed<Config>(() => ({
  documentType: documentType.value,
  token: isNotBlankString(props.onlyOfficeOptions?.token)
    ? props.onlyOfficeOptions.token
    : undefined,
  type: "embedded",
  document: {
    fileType: fileType.value as FileType,
    key:
      isPlainObject(props.source) && isNotBlankString(props.source?.key)
        ? props.source?.key
        : nanoid(),
    title:
      isPlainObject(props.source) && isNotBlankString(props.source?.title)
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
    lang: props.onlyOfficeOptions?.lang ?? DEFAULT_ONLY_OFFICE_LANG,
    region: props.onlyOfficeOptions?.region ?? DEFAULT_ONLY_OFFICE_REGION,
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

const onlyOfficeDocumentId = computed(() =>
  isNotBlankString(props.onlyOfficeOptions?.id)
    ? (props.onlyOfficeOptions?.id as string)
    : DEFAULT_ONLY_OFFICE_ID,
);

function getDocumentType(
  source: OfficeViewerSource | string,
): DocumentType | undefined {
  if (isPlainObject(source) && isNotBlankString(source?.mimeType)) {
    if (ONLY_OFFICE_SUPPORTED_WORD_MIME_TYPES.includes(source?.mimeType)) {
      return "word";
    } else if (
      ONLY_OFFICE_SUPPORTED_CELL_MIME_TYPES.includes(source?.mimeType)
    ) {
      return "cell";
    } else if (
      ONLY_OFFICE_SUPPORTED_SLIDE_MIME_TYPES.includes(source?.mimeType)
    ) {
      return "slide";
    } else if (
      ONLY_OFFICE_SUPPORTED_DIAGRAM_MIME_TYPES.includes(source?.mimeType)
    ) {
      return "diagram";
    }
  }
  return undefined;
}

function getFileType(source: OfficeViewerSource | string): string | undefined {
  if (isNotBlankString(source)) {
    const extension = getExtensionSync(source);
    if (props.mode === "onlyOffice") {
      return ONLY_OFFICE_SUPPORTED_OFFICE_EXTENSIONS.includes(extension ?? "")
        ? extension
        : undefined;
    } else if (isNotNil(extension)) {
      return MICROSOFT_OFFICE_EXTENSIONS.includes(extension)
        ? extension
        : UNKNOWN_FILE_TYPE;
    }
  } else if (isPlainObject(source)) {
    if (isNotBlankString(source?.extension)) {
      if (props.mode === "onlyOffice") {
        return ONLY_OFFICE_SUPPORTED_OFFICE_EXTENSIONS.includes(
          source?.extension,
        )
          ? source?.extension
          : undefined;
      } else if (isNotNil(source?.extension)) {
        return MICROSOFT_OFFICE_EXTENSIONS.includes(source?.extension)
          ? source?.extension
          : UNKNOWN_FILE_TYPE;
      }
    } else if (isNotBlankString(source?.mimeType)) {
      const extension = getExtensionByMimeType(source?.mimeType);
      if (props.mode === "onlyOffice") {
        return ONLY_OFFICE_SUPPORTED_OFFICE_EXTENSIONS.includes(extension ?? "")
          ? extension
          : undefined;
      } else if (isNotNil(extension)) {
        return ONLY_OFFICE_SUPPORTED_OFFICE_EXTENSIONS.includes(extension)
          ? extension
          : UNKNOWN_FILE_TYPE;
      }
    } else if (isNotBlankString(source?.url)) {
      const extension = getExtensionSync(source?.url);
      if (props.mode === "onlyOffice") {
        return ONLY_OFFICE_SUPPORTED_OFFICE_EXTENSIONS.includes(extension ?? "")
          ? extension
          : undefined;
      } else if (isNotNil(extension)) {
        return ONLY_OFFICE_SUPPORTED_OFFICE_EXTENSIONS.includes(extension)
          ? extension
          : UNKNOWN_FILE_TYPE;
      }
    }
  }
  return undefined;
}
</script>

<template>
  <div>
    <component
      :is="DocumentEditor"
      v-if="onlyOfficeMode && DocumentEditor"
      :id="onlyOfficeDocumentId"
      :document-server-url="onlyOfficeOptions?.onlyOfficeServerUrl"
      :config="onlyOfficeConfig"
      class="pangju-wh-100"
    />
    <iframe
      v-else-if="mode !== 'onlyOffice' && microsoftViewUrl"
      :src="microsoftViewUrl"
      width="100%"
      height="100%"
      style="padding: 0; margin: 0; border: none"
      @load="$emit('ready')"
    />
  </div>
</template>
