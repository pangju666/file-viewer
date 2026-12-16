<script lang="ts" setup>
import { ref, watch, computed, onMounted, onUnmounted } from "vue";
import {
  supportedImageMimeTypes,
  supportedModelMimeTypes,
  dxfMimeType,
  supportedVideoMimeTypes,
  markdownMimType,
  supportedOfficeMimeTypes,
  pdfMimeType,
  supportedAudioMimeTypes,
  jsonMimeType,
  utf8Charset,
  markdownExtensions,
  m3u8MimeType,
  textMimeTypePrefix,
  gltfMimeTypes,
  textExtensions,
  supportedModelExtensions,
} from "@/utils/constants.ts";
import type {
  FileItem,
  ModelUrl,
  OfficeUrl,
  PdfUrl,
  UrlWithFileEncoding,
  UrlWithMimeType,
} from "@/types/common.ts";
import { isNotEmptyArray } from "@pangju666/utils/predicate";
import {
  getExtension,
  getMimeType,
  OCTET_STREAM_MIME_TYPE,
  getMimeTypeCharset,
} from "@pangju666/utils/file";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import ModelViewer from "@/components/viewer/ModelViewer.vue";
import UnknownViewer from "@/components/viewer/UnknownViewer.vue";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";
import TextViewer from "@/components/viewer/TextViewer.vue";
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import type { FilePreviewOptions } from "@/types/options.ts";
import { nanoid } from "nanoid";
import "@/assets/css/pangju.css";
import {
  isFunction,
  isNil,
  isBlob,
  isFile,
  isPromise,
  isNotNil,
} from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import {
  getExtensionByMimeType,
  isAnyMimeType,
  isMimeType,
} from "@/utils/utils.ts";

type MediaErrorMessages = {
  network: string;
  decode: string;
  srcNotSupported: string;
};

const AUDIO_ERROR_MESSAGES: MediaErrorMessages = {
  network: "音频加载失败，请检查网络后重试",
  decode: "音频文件损坏或格式不支持",
  srcNotSupported: "无效的音频链接或格式不支持",
};

const VIDEO_ERROR_MESSAGES: MediaErrorMessages = {
  network: "视频加载失败，请检查网络后重试",
  decode: "视频文件损坏或格式不支持",
  srcNotSupported: "无效的视频链接或格式不支持",
};

const props = withDefaults(
  defineProps<
    FilePreviewOptions & {
      file: FileItem;
    }
  >(),
  {
    enableError: true,
    enableImage: true,
    enableVideo: true,
    enableAudio: true,
    enablePdf: true,
    enableOffice: true,
    enableModel: true,
    enableMarkdown: true,
    enableText: true,
    enableJson: true,
    enableDxf: true,
    customViewerMatcher: undefined,
    viewerOptions: undefined,
    preloadModules: true,
    autoDetectType: true,
    detectFileType: undefined,
  },
);

const emits = defineEmits<{
  (e: "module-loading-start", moduleName: string): void;
  (e: "module-loading-end", moduleName: string): void;
  (e: "loading-start"): void;
  (e: "loading-end"): void;
  (e: "loading-error", error: unknown, reason?: string): void;
  (e: "file-type-detected", mimeType: string): void;
}>();

watch(
  () => props.file,
  (newVal, oldVal) => {
    if (isNotBlankString(responseBlobUrl.value)) {
      try {
        URL.revokeObjectURL(responseBlobUrl.value);
      } catch (e) {
        console.warn("释放 Object URL 失败:", e);
      }
    } else if (isBlob(oldVal?.source) && isNotBlankString(fileUrl.value)) {
      try {
        URL.revokeObjectURL(fileUrl.value);
      } catch (e) {
        console.warn("释放 Object URL 失败:", e);
      }
    }

    hasError.value = false;
    errorReason.value = undefined;
    viewerError.value = undefined;

    isSupported.value = false;
    isModuleReady.value = false;

    responseBlobUrl.value = undefined;

    fileUrl.value = undefined;
    mimeType.value = undefined;
    extension.value = undefined;
    fileEncoding.value = undefined;

    loadFile(newVal);
  },
);

const isSupported = ref(false);
const isModuleReady = ref(false);

const fileUrl = ref<string>();
const mimeType = ref<string>();
const extension = ref<string | undefined>();
const fileEncoding = ref<string>();

const responseBlobUrl = ref<string>();

const hasError = ref(false);
const errorReason = ref<string | undefined>(undefined);
const viewerError = ref<unknown>();

const previewFlag = computed(
  () =>
    isNotBlankString(fileUrl.value) &&
    isNotBlankString(mimeType.value) &&
    isModuleReady.value &&
    !hasError.value,
);

const fileUrlWithMimeType = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      mimeType: mimeType.value,
    }) as UrlWithMimeType,
);

const fileUrlWithFileEncoding = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      fileEncoding: fileEncoding.value,
    }) as UrlWithFileEncoding,
);

const imageUrl = computed(() => responseBlobUrl.value ?? fileUrl.value);

const textUrl = computed(() => {
  if (isNotBlankString(responseBlobUrl.value)) {
    return responseBlobUrl.value;
  } else if (isBlob(props.file?.source) || fileUrl.value?.startsWith("blob:")) {
    return props.file.source;
  }
  return fileUrlWithFileEncoding.value;
});

const officeUrl = computed(
  () =>
    ({
      url:
        props.viewerOptions?.office?.mode === "onlyOffice"
          ? (responseBlobUrl.value ?? fileUrl.value)
          : fileUrl.value,
      mimeType: mimeType.value,
      key:
        props.viewerOptions?.office?.mode === "onlyOffice"
          ? (props.file?.id ?? nanoid())
          : undefined,
    }) as OfficeUrl,
);

const pdfUrl = computed(
  () =>
    ({
      url:
        props.viewerOptions?.pdf?.mode === "onlyOffice"
          ? (responseBlobUrl.value ?? fileUrl.value)
          : fileUrl.value,
      key:
        props.viewerOptions?.pdf?.mode === "onlyOffice"
          ? (props.file?.id ?? nanoid())
          : undefined,
    }) as PdfUrl,
);

const modelUrl = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      mimeType: mimeType.value?.startsWith(textMimeTypePrefix)
        ? undefined
        : mimeType.value,
      extension: extension.value,
    }) as ModelUrl,
);

const isAudio = computed(
  () =>
    isAnyMimeType(mimeType.value ?? "", supportedAudioMimeTypes) &&
    props.enableAudio &&
    isSupported.value,
);

const isDxf = computed(
  () =>
    (isMimeType(mimeType.value ?? "", dxfMimeType) ||
      extension.value === "dxf") &&
    props.enableDxf &&
    isSupported.value,
);

const isImage = computed(
  () =>
    isAnyMimeType(mimeType.value ?? "", supportedImageMimeTypes) &&
    props.enableImage &&
    isSupported.value,
);

const isJson = computed(
  () =>
    (isMimeType(mimeType.value ?? "", jsonMimeType) ||
      extension.value === "json") &&
    props.enableJson &&
    isSupported.value,
);

const isMarkdown = computed(
  () =>
    (isMimeType(mimeType.value ?? "", markdownMimType) ||
      markdownExtensions.includes(extension.value ?? "")) &&
    props.enableMarkdown &&
    isSupported.value,
);

const isOffice = computed(
  () =>
    isAnyMimeType(mimeType.value ?? "", supportedOfficeMimeTypes) &&
    props.enableOffice &&
    isSupported.value,
);

const isPdf = computed(
  () =>
    isMimeType(mimeType.value ?? "", pdfMimeType) &&
    props.enablePdf &&
    isSupported.value,
);

const isText = computed(
  () =>
    (mimeType.value?.startsWith(textMimeTypePrefix) ||
      textExtensions.includes(extension.value ?? "")) &&
    props.enableText &&
    isSupported.value,
);

const isVideo = computed(
  () =>
    isAnyMimeType(mimeType.value ?? "", supportedVideoMimeTypes) &&
    props.enableVideo &&
    isSupported.value,
);

const isModel = computed(
  () =>
    (isAnyMimeType(mimeType.value ?? "", supportedModelMimeTypes) ||
      supportedModelExtensions.includes(extension.value ?? "")) &&
    props.enableModel &&
    isSupported.value,
);

const isCustom = computed(() => {
  if (isFunction(props.customViewerMatcher)) {
    return props.customViewerMatcher(props.file);
  } else if (isNotEmptyArray(props.customViewerMatcher)) {
    return isAnyMimeType(mimeType.value ?? "", props.customViewerMatcher);
  } else {
    return false;
  }
});

const audioViewerOptions = computed(() => props.viewerOptions?.audio ?? {});

const dxfViewerOptions = computed(() => props.viewerOptions?.dxf ?? {});

const imageViewerOptions = computed(() => props.viewerOptions?.image ?? {});

const jsonViewerOptions = computed(() => props.viewerOptions?.json ?? {});

const textViewerOptions = computed(() => props.viewerOptions?.text ?? {});

const markdownViewerOptions = computed(
  () => props.viewerOptions?.markdown ?? {},
);

const modelViewerOptions = computed(() => props.viewerOptions?.model ?? {});

const officeViewerOptions = computed(() => props.viewerOptions?.office ?? {});

const pdfViewerOptions = computed(() => props.viewerOptions?.pdf ?? {});

const videoViewerOptions = computed(() => props.viewerOptions?.video ?? {});

function handleViewerReady() {
  emits("loading-end");
}

function setError(reason?: string, error?: unknown) {
  errorReason.value = reason;
  viewerError.value = error;
  hasError.value = true;

  emits("loading-error", viewerError.value, errorReason.value);
}

function handleViewerError(e?: unknown) {
  setError(undefined, e);
}

function handleMediaViewerError(
  error: MediaError | Error,
  messages: MediaErrorMessages,
) {
  if (!("code" in error) || isNil(error.code)) {
    setError(undefined, error);
    return;
  }

  switch (error.code) {
    case MediaError.MEDIA_ERR_NETWORK:
      setError(messages.network, undefined);
      break;
    case MediaError.MEDIA_ERR_DECODE:
      setError(messages.decode, undefined);
      break;
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      setError(messages.srcNotSupported, undefined);
      break;
    default:
      break;
  }
}

function handleAudioViewerError(error: MediaError | Error) {
  handleMediaViewerError(error, AUDIO_ERROR_MESSAGES);
}

function handleVideoViewerError(error: MediaError | Error) {
  handleMediaViewerError(error, VIDEO_ERROR_MESSAGES);
}

function handleDocumentViewerError(errorDescription?: string) {
  setError(errorDescription, undefined);
}

async function loadFile(file: FileItem) {
  if (isNotBlankString(file?.source)) {
    fileUrl.value = file.source;
  } else if (isBlob(file?.source)) {
    try {
      fileUrl.value = URL.createObjectURL(file.source);
    } catch (e) {
      setError("文件读取失败", e);
      return;
    }
  } else {
    setError("未定义文件链接", null);
    return;
  }

  if (isNotBlankString(file?.mimeType)) {
    mimeType.value = file.mimeType;
  } else if (props.autoDetectType) {
    try {
      if (isFunction(props.detectFileType)) {
        const result = props.detectFileType(file);
        mimeType.value = isPromise(result) ? await result : result;
      } else {
        if (isBlob(file?.source)) {
          mimeType.value = await getMimeType(file.source);
        } else {
          try {
            const response = await fetch(file.source, { redirect: "error" });
            if (response.ok) {
              const responseBlob = await response.blob();

              try {
                responseBlobUrl.value = URL.createObjectURL(responseBlob);
              } catch (e) {
                setError("文件读取失败", e);
                return;
              }

              let responseMimeType = await getMimeType(responseBlob);
              if (responseMimeType === OCTET_STREAM_MIME_TYPE) {
                const contentType = response.headers.get("Content-Type");
                if (isNotBlankString(contentType)) {
                  responseMimeType = contentType;
                }
              }

              mimeType.value = isNotBlankString(responseMimeType)
                ? responseMimeType
                : OCTET_STREAM_MIME_TYPE;
            } else {
              const reason = await response.text();
              setError(
                `文件下载失败：HTTP ${response.status}`,
                new Error(reason),
              );
              return;
            }
          } catch (e) {
            if (isNotNil(e)) {
              setError(
                "文件下载失败",
                e instanceof Error ? e : new Error(String(e)),
              );
            }
            return;
          }
        }
      }

      emits("file-type-detected", mimeType.value ?? OCTET_STREAM_MIME_TYPE);
    } catch (e) {
      setError("解析文件MIME类型失败", e);
      return;
    }
  } else {
    setError("未定义文件MIME类型", null);
    return;
  }

  extension.value = await parseExtension(mimeType.value, file);
  fileEncoding.value = await parseFileEncoding(mimeType.value, file);

  await loadModule(mimeType.value, extension.value);
  isModuleReady.value = true;

  emits("loading-start");
}

async function loadModule(mimeType?: string, extension?: string) {
  if (
    isAnyMimeType(mimeType ?? "", supportedOfficeMimeTypes) &&
    props.enableOffice
  ) {
    if (props.viewerOptions?.office?.mode === "onlyOffice") {
      emits("module-loading-start", "Office文档");

      try {
        await import("@onlyoffice/document-editor-vue");

        isSupported.value = true;
        emits("module-loading-end", "Office文档");
      } catch (e) {
        isSupported.value = false;
        emits("module-loading-end", "Office文档");

        console.error("@onlyoffice/document-editor-vue 模块加载失败", e);
        return;
      }
    } else {
      isSupported.value = true;
    }
  } else if (isMimeType(mimeType ?? "", pdfMimeType) && props.enablePdf) {
    if (props.viewerOptions?.pdf?.mode === "onlyOffice") {
      emits("module-loading-start", "PDF");

      try {
        await import("@onlyoffice/document-editor-vue");

        isSupported.value = true;
        emits("module-loading-end", "PDF");
      } catch (e) {
        isSupported.value = false;
        emits("module-loading-end", "PDF");

        console.error("@onlyoffice/document-editor-vue 模块加载失败", e);
      }
    } else {
      isSupported.value = true;
    }
  } else if (
    (isMimeType(mimeType ?? "", markdownMimType) ||
      markdownExtensions.includes(extension ?? "")) &&
    props.enableMarkdown
  ) {
    emits("module-loading-start", "MD文档");

    try {
      await import("md-editor-v3");
      await import("md-editor-v3/lib/style.css");

      isSupported.value = true;
      emits("module-loading-end", "MD文档");
    } catch (e) {
      isSupported.value = false;
      emits("module-loading-end", "MD文档");

      console.error("md-editor-v3 模块加载失败", e);
    }
  } else if (
    (isMimeType(mimeType ?? "", jsonMimeType) ||
      (extension ?? "") === "json") &&
    props.enableJson
  ) {
    emits("module-loading-start", "JSON");

    try {
      await import("vue3-json-viewer");
      await import("vue3-json-viewer/dist/vue3-json-viewer.css");

      isSupported.value = true;
      emits("module-loading-end", "JSON");
    } catch (e) {
      isSupported.value = false;
      emits("module-loading-end", "JSON");

      console.error("vue3-json-viewer 模块加载失败", e);
    }
  } else if (
    (isMimeType(mimeType ?? "", dxfMimeType) || (extension ?? "") === "dxf") &&
    props.enableDxf
  ) {
    emits("module-loading-start", "矢量图");

    try {
      await import("three");
    } catch {
      console.warn("three 模块加载失败");
    }

    try {
      await import("dxf-viewer");

      isSupported.value = true;
      emits("module-loading-end", "矢量图");
    } catch (e) {
      isSupported.value = false;
      emits("module-loading-end", "矢量图");

      console.error("dxf-viewer 模块加载失败", e);
      return;
    }
  } else if (
    isAnyMimeType(mimeType ?? "", supportedImageMimeTypes) &&
    props.enableImage
  ) {
    emits("module-loading-start", "图片");

    try {
      await import("viewerjs");
      await import("viewerjs/dist/viewer.css");
    } catch {
      console.warn("viewerjs 模块加载失败");
    } finally {
      isSupported.value = true;
      emits("module-loading-end", "图片");
    }
  } else if (
    isAnyMimeType(mimeType ?? "", supportedAudioMimeTypes) &&
    props.enableAudio
  ) {
    emits("module-loading-start", "音频");

    try {
      await import("@videojs/html/i18n");
      await import("@videojs/html/audio/player");
      await import("@videojs/html/audio/skin");

      if (mimeType === m3u8MimeType) {
        await import("@videojs/html/media/hls-audio");
      }
    } catch {
      console.warn("@videojs/html 模块加载失败");
    } finally {
      isSupported.value = true;
      emits("module-loading-end", "音频");
    }
  } else if (
    isAnyMimeType(mimeType ?? "", supportedVideoMimeTypes) &&
    props.enableVideo
  ) {
    emits("module-loading-start", "视频");

    try {
      await import("@videojs/html/i18n");
      await import("@videojs/html/video/player");
      await import("@videojs/html/video/neutral-skin");

      if (mimeType === m3u8MimeType) {
        await import("@videojs/html/media/hls-video");
      }
    } catch {
      console.warn("@videojs/html 模块加载失败");
    } finally {
      isSupported.value = true;
      emits("module-loading-end", "视频");
    }
  } else if (
    (isAnyMimeType(mimeType ?? "", supportedModelMimeTypes) ||
      supportedModelExtensions.includes(extension ?? "")) &&
    props.enableModel
  ) {
    emits("module-loading-start", "3D模型");

    try {
      await import("@babylonjs/viewer");
    } catch (e) {
      isSupported.value = false;
      emits("module-loading-end", "3D模型");

      console.error("@babylonjs/viewer 模块加载失败", e);
      return;
    }

    try {
      await import("@babylonjs/core");
      await import("@babylonjs/loaders");
    } catch (e) {
      if (isAnyMimeType(mimeType ?? "", gltfMimeTypes)) {
        try {
          import("@babylonjs/lite");
        } catch (e2) {
          isSupported.value = false;
          emits("module-loading-end", "3D模型");

          console.error("@babylonjs/lite 模块加载失败", e2);
          return;
        }
      } else {
        isSupported.value = false;
        emits("module-loading-end", "3D模型");

        console.error("@babylonjs/core + @babylonjs/loaders 模块加载失败", e);
        return;
      }
    }

    isSupported.value = true;
    emits("module-loading-end", "3D模型");
  } else {
    isSupported.value = false;
  }
}

function preloadModules() {
  if (props.enablePdf || props.enableOffice) {
    try {
      import("@onlyoffice/document-editor-vue");
    } catch {
      //...
    }
  }

  if (props.enableMarkdown) {
    try {
      import("md-editor-v3");
      import("md-editor-v3/lib/style.css");
    } catch {
      //...
    }
  }

  if (props.enableJson) {
    try {
      import("vue3-json-viewer");
      import("vue3-json-viewer/dist/vue3-json-viewer.css");
    } catch {
      //...
    }
  }

  if (props.enableDxf) {
    try {
      import("three");
    } catch {
      //...
    }
    try {
      import("dxf-viewer");
    } catch {
      //...
    }
  }

  if (props.enableImage) {
    try {
      import("viewerjs");
      import("viewerjs/dist/viewer.css");
    } catch {
      //...
    }
  }

  if (props.enableAudio || props.enableVideo) {
    try {
      import("@videojs/html/i18n");
      import("@videojs/html/audio/player");
      import("@videojs/html/audio/skin");
      import("@videojs/html/media/hls-audio");
      import("@videojs/html/video/player");
      import("@videojs/html/video/neutral-skin");
      import("@videojs/html/media/hls-video");
    } catch {
      //...
    }
  }

  if (props.enableModel) {
    try {
      import("@babylonjs/viewer");
    } catch {
      //...
    }
    try {
      import("@babylonjs/core");
      import("@babylonjs/loaders");
    } catch {
      //...
    }
    try {
      import("@babylonjs/lite");
    } catch {
      //...
    }
  }
}

async function parseExtension(mimeType: string, file: FileItem) {
  let extension;
  if (!mimeType.startsWith(textMimeTypePrefix)) {
    extension = getExtensionByMimeType(mimeType);
  }
  if (isNil(extension) && isNotBlankString(file?.originalName)) {
    extension = await getExtension(file?.originalName);
  }
  if (isNil(extension) && isNotBlankString(file?.name)) {
    extension = await getExtension(file?.name);
  }
  if (isNil(extension)) {
    if (isFile(file?.source)) {
      extension = await getExtension(file?.source?.name);
    } else if (isNotBlankString(file?.source)) {
      extension = await getExtension(file?.source);
    }
  }
  return extension?.toLowerCase();
}

async function parseFileEncoding(mimeType: string, file: FileItem) {
  if (isNotBlankString(file?.encoding)) {
    return file?.encoding;
  } else if (!isNotBlankString(mimeType)) {
    return utf8Charset;
  } else {
    return await getMimeTypeCharset(mimeType);
  }
}

onMounted(() => {
  if (props.preloadModules) {
    preloadModules();
  }

  loadFile(props.file);
});

onUnmounted(() => {
  if (isNotBlankString(responseBlobUrl.value)) {
    try {
      URL.revokeObjectURL(responseBlobUrl.value);
    } catch (e) {
      console.warn("释放 Object URL 失败:", e);
    }
  } else if (isBlob(props.file?.source) && isNotBlankString(fileUrl.value)) {
    try {
      URL.revokeObjectURL(fileUrl.value);
    } catch (e) {
      console.warn("释放 Object URL 失败:", e);
    }
  }
});

defineExpose({
  setError,
});
</script>

<template>
  <div class="pangju-wh-100">
    <slot
      v-if="hasError && enableError"
      name="error"
      :extension="extension"
      :file-url="fileUrl"
      :mime-type="mimeType"
      :file-encoding="fileEncoding"
      :reason="errorReason"
      :error="viewerError"
    >
      <error-viewer
        class="pangju-wh-100"
        :reason="errorReason"
        :filename="props.file?.name"
        :src="fileUrl"
        :mime-type="mimeType"
      />
    </slot>
    <div v-if="previewFlag" class="pangju-wh-100">
      <slot
        v-if="isCustom"
        name="custom"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <unknown-viewer
          class="pangju-wh-100"
          :filename="props.file?.name"
          :src="fileUrl"
          :mime-type="mimeType"
          @ready="handleViewerReady"
        />
      </slot>
      <slot
        v-else-if="isAudio"
        name="audio"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <audio-viewer
          v-bind="audioViewerOptions"
          class="pangju-wh-100"
          :src="fileUrlWithMimeType"
          :title="file?.name"
          :cover="file?.cover"
          @ready="handleViewerReady"
          @error="handleAudioViewerError"
        />
      </slot>
      <slot
        v-else-if="isImage"
        name="image"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <image-viewer
          v-bind="imageViewerOptions"
          class="pangju-wh-100"
          :src="imageUrl as string"
          :title="file?.name"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="isVideo"
        name="video"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <video-viewer
          v-bind="videoViewerOptions"
          :src="fileUrlWithMimeType"
          :poster="file.cover"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleVideoViewerError"
        />
      </slot>
      <slot
        v-else-if="isModel"
        name="model"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <model-viewer
          v-bind="modelViewerOptions"
          :src="modelUrl"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="isOffice"
        name="office"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <office-viewer
          v-bind="officeViewerOptions"
          :src="officeUrl"
          :title="file?.name"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleDocumentViewerError"
        />
      </slot>
      <slot
        v-else-if="isMarkdown"
        name="markdown"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <markdown-viewer
          v-bind="markdownViewerOptions"
          :src="textUrl"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="isDxf"
        name="dxf"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <dxf-viewer
          v-bind="dxfViewerOptions"
          :src="fileUrlWithFileEncoding"
          :file-encoding="fileEncoding"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="isPdf"
        name="pdf"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <pdf-viewer
          v-bind="pdfViewerOptions"
          :src="pdfUrl"
          :title="file?.name"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleDocumentViewerError"
        />
      </slot>
      <slot
        v-else-if="isJson"
        name="json"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <json-viewer
          v-bind="jsonViewerOptions"
          class="pangju-wh-100"
          :src="textUrl"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="isText"
        name="text"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <text-viewer
          v-bind="textViewerOptions"
          class="pangju-wh-100"
          :src="textUrl"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="!isSupported"
        name="unknown"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <unknown-viewer
          class="pangju-wh-100"
          :filename="props.file?.name"
          :src="fileUrl"
          :mime-type="mimeType"
          @ready="handleViewerReady"
        />
      </slot>
    </div>
  </div>
</template>
