<script lang="ts" setup>
import { computed, ref, shallowRef, watch } from "vue";
import type { PdfViewerProps } from "@/types/options.ts";
import type { Config, ErrorEvent, FileType } from "@onlyoffice/doceditor-types";
import { nanoid } from "nanoid";
import { isNotBlankString } from "@pangju666/utils/predicate";
import {
  isArrayBuffer,
  isBlob,
  isFile,
  isNil,
  isNotNil,
  isPlainObject,
  isString,
  isBoolean,
  isError,
} from "es-toolkit/predicate";
import { getExtensionByMimeType, isEmptyBinarySource } from "@/utils/utils.ts";
import type { FetchResponseError, PdfViewerSource } from "@/types/common.ts";
import { getExtensionSync } from "@pangju666/utils/file";
import {
  ONLY_OFFICE_SUPPORTED_PDF_EXTENSIONS,
  ONLY_OFFICE_SUPPORTED_PDF_MIME_TYPES,
  PDFJS_VIEWER_CN_CDN_OPTIONS,
  PDFJS_VIEWER_CN_LOCALE,
} from "@/utils/constants.ts";
import type {
  PdfjsViewerElement,
  PdfViewerApplication,
} from "@missing-elements/pdfjs-viewer";
import "@/assets/css/pangju.css";
import { omit, toKebabCaseKeys } from "es-toolkit/object";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";

const UNKNOWN_FILE_TYPE = "unknown";

const DEFAULT_ONLY_OFFICE_LANG = "zh";

const DEFAULT_ONLY_OFFICE_REGION = "zh-CN";

const DEFAULT_ONLY_OFFICE_ID = "only-office-pdf-editor";

const props = withDefaults(defineProps<PdfViewerProps>(), {
  mode: "pdfjs",
  onlyOfficeOptions: undefined,
  pdfjsViewerAttributes: () => ({
    locale: PDFJS_VIEWER_CN_LOCALE,
    ...PDFJS_VIEWER_CN_CDN_OPTIONS,
  }),
});

const emits = defineEmits<{
  /** PDF 预览就绪 */
  (e: "ready"): void;
  /**
   * 文档加载出错，`error` 为错误载荷，可能为：
   * - `Error`：加载或初始化阶段抛出的普通错误；
   * - 对象：OnlyOffice 回传错误，`errorDescription` 为可读描述，`errorCode` 为错误码。
   */
  (
    e: "error",
    error?: Error | { errorDescription?: string; errorCode?: number },
  ): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 文件类型不被当前预览方式支持 */
  (e: "unsupported-type"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

const { isCurrent, result } = useSourceLoader<
  PdfViewerSource | Blob | File | ArrayBuffer | string,
  Omit<PdfViewerSource, "mimeType" | "extension"> & { fileType?: string }
>({
  source: () => props.source,
  isEmptySource: isEmptyBinarySource,
  onEmptySource: () => {
    if (isCurrent()) {
      emits("empty-source");
    }
  },
  onReset: () => {
    if (isNotNil(blobUrl.value)) {
      try {
        URL.revokeObjectURL(blobUrl.value);
      } catch (e) {
        console.warn("释放 Object URL 失败:", e);
      }
    }
    blobUrl.value = undefined;
    onlyOfficeConfig.value = {};
    pdfjsViewer?.open({
      url: "",
    });
  },
  onMounted: async () => {
    if (props.mode === "onlyOffice") {
      if (!isNotBlankString(props.onlyOfficeOptions?.onlyOfficeServerUrl)) {
        emits("error", new Error("未配置文档预览服务地址，无法加载文档"));
        return false;
      }

      try {
        DocumentEditor.value = (
          await import("@onlyoffice/document-editor-vue")
        ).DocumentEditor;
        hasOnlyOffice.value = true;

        return true;
      } catch (e) {
        hasOnlyOffice.value = false;

        emits("module-load-failed", "@onlyoffice/document-editor-vue", e);

        return false;
      }
    } else {
      try {
        await import("@missing-elements/pdfjs-viewer");
        hasPdfjs.value = true;

        return true;
      } catch (e) {
        hasPdfjs.value = false;

        emits("module-load-failed", "@missing-elements/pdfjs-viewer", e);

        return false;
      }
    }
  },
  load: async (source) => {
    if (isString(source)) {
      return {
        source: source,
        key: props.mode === "onlyOffice" ? nanoid() : undefined,
        fileType: getFileType(source),
      };
    } else if (isBlob(source)) {
      return {
        source: source,
        key: props.mode === "onlyOffice" ? nanoid() : undefined,
        fileType: getFileType(source, source.type, undefined),
      };
    } else if (isArrayBuffer(source)) {
      return {
        source: source,
        key: props.mode === "onlyOffice" ? nanoid() : undefined,
        fileType: undefined,
      };
    } else {
      return {
        source: source.source,
        key: isNotBlankString(source?.key) ? source.key : nanoid(),
        fileType: getFileType(
          isArrayBuffer(source.source) ? undefined : source.source,
          source.mimeType,
          source.extension,
        ),
        title: isNotBlankString(source?.title) ? source?.title : undefined,
        password: isNotBlankString(source?.password)
          ? source?.password
          : undefined,
        httpHeaders: isPlainObject(source?.httpHeaders)
          ? source?.httpHeaders
          : undefined,
        withCredentials: isBoolean(source?.withCredentials)
          ? source?.withCredentials
          : undefined,
      };
    }
  },
  onReady: async (result, _source, isCurrent) => {
    if (props.mode === "pdfjs") {
      if (isNil(pdfjsViewer)) {
        return;
      }

      if (
        isNotNil(result.fileType) &&
        result.fileType !== "pdf" &&
        isCurrent()
      ) {
        emits("unsupported-type");
        return Promise.reject();
      }

      if (isCurrent()) {
        if (isString(result.source)) {
          if (isCurrent()) {
            await pdfjsViewer.open({
              url: result.source,
              password: result.password,
              httpHeaders: result.httpHeaders,
              withCredentials: result.withCredentials,
            });
          }
        } else if (isBlob(result.source)) {
          const data = await result.source.arrayBuffer();
          if (isCurrent()) {
            await pdfjsViewer.open({
              data: data,
              password: result.password,
            });
          }
        } else if (isArrayBuffer(result.source)) {
          if (isCurrent()) {
            await pdfjsViewer.open({
              data: result.source,
              password: result.password,
            });
          }
        }

        if (isCurrent()) {
          emits("ready");
        }
      }
    } else if (props.mode === "onlyOffice" && isCurrent()) {
      if (result.fileType === UNKNOWN_FILE_TYPE) {
        emits("unsupported-type");
        return Promise.reject();
      }

      if (isBlob(result.source)) {
        try {
          blobUrl.value = URL.createObjectURL(result.source);
        } catch (e) {
          console.error("创建 Object URL 失败:", e);
          throw new Error("创建文档地址失败", { cause: e });
        }
      } else if (isArrayBuffer(result.source)) {
        try {
          blobUrl.value = URL.createObjectURL(new Blob([result.source]));
        } catch (e) {
          console.error("创建 Object URL 失败:", e);
          throw new Error("创建文档地址失败", { cause: e });
        }
      }

      if (isCurrent()) {
        onlyOfficeConfig.value = {
          documentType: "pdf",
          token: isNotBlankString(props.onlyOfficeOptions?.token)
            ? props.onlyOfficeOptions.token
            : undefined,
          type: "embedded",
          document: {
            fileType: result.fileType as FileType,
            key: result.key as string,
            title: result.title,
            url: isString(result.source)
              ? result.source
              : (blobUrl.value as string),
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
            region:
              props.onlyOfficeOptions?.region ?? DEFAULT_ONLY_OFFICE_REGION,
            mode: "view",
          },
          events: {
            onAppReady: () => {
              if (isCurrent()) {
                emits("ready");
              }
            },
            onError: (e: ErrorEvent) => {
              if (isNotNil(e?.data) && isCurrent()) {
                emits("error", {
                  errorDescription: e.data?.errorDescription,
                  errorCode: e.data?.errorCode,
                });
              }
            },
          },
        };
      }
    }
  },
  onError: (error) => {
    if (isCurrent() && isError(error)) {
      emits("error", error);
    }
  },
});

const hasOnlyOffice = ref<boolean>(false);

const hasPdfjs = ref<boolean>(false);

const pdfjsViewerElementRef = ref<PdfjsViewerElement>();

let pdfjsViewer: PdfViewerApplication | undefined;

const DocumentEditor = shallowRef<unknown>();

const onlyOfficeConfig = ref<Config>({});

const blobUrl = ref<string | undefined>(undefined);

watch(
  () => pdfjsViewerElementRef.value,
  async (val) => {
    if (isNotNil(val) && isNotNil(val.initPromise)) {
      const { viewerApp } = await val.initPromise;
      pdfjsViewer = viewerApp;

      if (isNotNil(result.value) && isNotNil(pdfjsViewer)) {
        if (
          isNotNil(result.value.fileType) &&
          result.value.fileType !== "pdf" &&
          isCurrent()
        ) {
          emits("unsupported-type");
          return;
        }

        try {
          if (isString(result.value.source) && isCurrent()) {
            await pdfjsViewer.open({
              url: result.value.source,
              password: result.value.password,
              httpHeaders: result.value.httpHeaders,
              withCredentials: result.value.withCredentials,
            });
            emits("ready");
          } else if (isBlob(result.value.source) && isCurrent()) {
            const data = await result.value.source.arrayBuffer();
            if (isCurrent()) {
              await pdfjsViewer.open({
                data: data,
                password: result.value.password,
              });
              emits("ready");
            }
          } else if (isArrayBuffer(result.value.source) && isCurrent()) {
            await pdfjsViewer.open({
              data: result.value.source,
              password: result.value.password,
            });
            emits("ready");
          }
        } catch (e) {
          if (isCurrent()) {
            if (isError(e)) {
              emits("error", e);
            } else if (typeof e === "object" && isNotNil(e) && "message" in e) {
              emits("error", new Error(e?.message as string, { cause: e }));
            }
          }
        }
      }
    }
  },
  { immediate: true },
);

const pdfjsMode = computed(
  () => props.mode === "pdfjs" && hasPdfjs.value === true,
);

const pdfjsViewerElementAttributes = computed(() => {
  return toKebabCaseKeys(
    omit(props.pdfjsViewerAttributes ?? {}, ["src" as never]),
  );
});

const onlyOfficeMode = computed(
  () =>
    props.mode === "onlyOffice" &&
    isNotBlankString(props.onlyOfficeOptions?.onlyOfficeServerUrl) &&
    hasOnlyOffice.value === true,
);

const onlyOfficeDocumentId = computed(() =>
  isNotBlankString(props.onlyOfficeOptions?.id)
    ? (props.onlyOfficeOptions?.id as string)
    : DEFAULT_ONLY_OFFICE_ID,
);

function getFileType(
  source?: string | Blob,
  mimeType?: string,
  extension?: string,
) {
  if (isNotBlankString(mimeType)) {
    if (ONLY_OFFICE_SUPPORTED_PDF_MIME_TYPES.includes(mimeType)) {
      return getExtensionByMimeType(mimeType);
    } else {
      return "unknown";
    }
  } else if (isNotBlankString(extension)) {
    return ONLY_OFFICE_SUPPORTED_PDF_EXTENSIONS.includes(extension)
      ? extension
      : "unknown";
  } else if (isNotNil(source)) {
    if (isString(source)) {
      const extension = getExtensionSync(source);
      return ONLY_OFFICE_SUPPORTED_PDF_EXTENSIONS.includes(extension ?? "")
        ? extension
        : isNotNil(extension)
          ? "unknown"
          : undefined;
    } else if (isFile(source)) {
      const extension = getExtensionSync(source.name);
      return ONLY_OFFICE_SUPPORTED_PDF_EXTENSIONS.includes(extension ?? "")
        ? extension
        : isNotNil(extension)
          ? "unknown"
          : undefined;
    }
  }
  return undefined;
}
</script>

<template>
  <div>
    <component
      :is="DocumentEditor"
      v-if="onlyOfficeMode"
      :id="onlyOfficeDocumentId"
      :document-server-url="onlyOfficeOptions?.onlyOfficeServerUrl"
      :config="onlyOfficeConfig"
      class="pangju-wh-100"
    />
    <pdfjs-viewer-element
      v-else-if="pdfjsMode"
      ref="pdfjsViewerElementRef"
      v-bind="pdfjsViewerElementAttributes"
      class="pangju-wh-100"
    >
    </pdfjs-viewer-element>
  </div>
</template>
