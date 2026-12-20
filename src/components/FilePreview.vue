<script lang="ts" setup>
import { ref, watch, computed, onMounted, onUnmounted } from "vue";
import {
  supportedImageMimeTypes,
  supportedModelMimeTypes,
  dxfMimeTypes,
  supportedVideoMimeTypes,
  markdownMimTypes,
  supportedOfficeMimeTypes,
  pdfMimeType,
  supportedAudioMimeTypes,
  jsonMimeType,
  utf8Charset,
  markdownExtensions,
  hlsVideoMimeTypes,
  hlsAudioMimeTypes,
  gltfMimeTypes,
  textExtensions,
  supportedModelExtensions,
  supportedAudioExtensions,
  dxfExtension,
  jsonExtension,
  supportedOfficeExtensions,
  pdfExtension,
  supportedVideoExtensions,
  supportedImageExtensions,
  gltfExtensions,
  hlsVideoExtensions,
  hlsMimeTypes,
  hlsExtension,
  supportedCompressionMimeTypes,
  supportedCompressionExtensions,
} from "@/utils/constants.ts";
import type {
  AudioSource,
  FileItem,
  PdfSource,
  OfficeSource,
  VideoSource,
  ImageSource,
  UrlWithFileEncodingSource,
  ModelSource,
  CompressionSource,
  FetchResponseError,
} from "@/types/common.ts";
import {
  detectFileType,
  OCTET_STREAM_MIME_TYPE,
  isAnyMimeTypeSync,
  getExtensionSync,
  getMimeTypeCharsetSync,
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
import type { FilePreviewProps } from "@/types/options.ts";
import { nanoid } from "nanoid";
import "@/assets/css/pangju.css";
import {
  isFunction,
  isNil,
  isBlob,
  isFile,
  isPromise,
  isNotNil,
  isPlainObject,
} from "es-toolkit/predicate";
import { omit } from "es-toolkit/object";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { getExtensionByMimeType } from "@/utils/utils.ts";
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";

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

const props = withDefaults(defineProps<FilePreviewProps>(), {
  enableError: true,
  enableCompression: true,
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
  matchMode: "mixed",
});

const emits = defineEmits<{
  /** 预览模块开始按需动态加载，`moduleName` 为模块标识 */
  (e: "module-loading-start", moduleName: string): void;
  /** 预览模块加载完成，`moduleName` 为模块标识 */
  (e: "module-loading-end", moduleName: string): void;
  /** 预览内容开始加载 */
  (e: "loading-start"): void;
  /** 预览内容加载结束 */
  (e: "loading-end"): void;
  /** 预览加载出错，`error` 为错误对象，`reason` 为可读错误原因 */
  (e: "loading-error", error: unknown, reason?: string): void;
  /** 文件类型检测完成，`mimeType` 为检测到的 MIME 类型 */
  (e: "file-type-detected", mimeType: string): void;
}>();

watch(
  () => props.source,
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

onMounted(() => {
  if (props.preloadModules) {
    preloadModules();
  }

  loadFile(props.source);
});

onUnmounted(() => {
  if (isNotBlankString(responseBlobUrl.value)) {
    try {
      URL.revokeObjectURL(responseBlobUrl.value);
    } catch (e) {
      console.warn("释放 Object URL 失败:", e);
    }
  } else if (isBlob(props.source?.source) && isNotBlankString(fileUrl.value)) {
    try {
      URL.revokeObjectURL(fileUrl.value);
    } catch (e) {
      console.warn("释放 Object URL 失败:", e);
    }
  }
});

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

const fileEncodingSource = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      fileEncoding: fileEncoding.value,
    }) as UrlWithFileEncodingSource,
);

const compressionSource = computed(() => {
  if (isNotBlankString(responseBlobUrl.value)) {
    return {
      file: responseBlobUrl.value,
      mimeType: mimeType.value,
      password: isNotBlankString(props.source?.password)
        ? props.source?.password
        : undefined,
    } as CompressionSource;
  } else if (
    isBlob(props.source?.source) ||
    fileUrl.value?.startsWith("blob:")
  ) {
    return {
      file: props.source.source,
      mimeType: mimeType.value,
      password: isNotBlankString(props.source?.password)
        ? props.source?.password
        : undefined,
    } as CompressionSource;
  } else {
    return {
      file: responseBlobUrl.value ?? fileUrl.value,
      mimeType: mimeType.value,
      password: isNotBlankString(props.source?.password)
        ? props.source?.password
        : undefined,
    } as CompressionSource;
  }
});

const audiSource = computed(() => {
  if (isMatch(hlsAudioMimeTypes, [], mimeType.value, extension.value)) {
    return {
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      cover: props.source?.cover,
      hls: isPlainObject(props?.source?.hls) ? props?.source?.hls : true,
    } as AudioSource;
  } else {
    return {
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      cover: props.source?.cover,
    } as AudioSource;
  }
});

const videoSource = computed(() => {
  if (
    isMatch(
      [...hlsVideoMimeTypes, ...hlsMimeTypes],
      [...hlsVideoExtensions, hlsExtension],
      mimeType.value,
      extension.value,
    )
  ) {
    return {
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      poster: props.source?.cover,
      subtitles: props.source?.subtitles,
      hls: isPlainObject(props?.source?.hls) ? props?.source?.hls : true,
    } as VideoSource;
  } else {
    return {
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      poster: props.source?.cover,
      subtitles: props.source?.subtitles,
    } as VideoSource;
  }
});

const imageSource = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
    }) as ImageSource,
);

const textSource = computed(() => {
  if (isNotBlankString(responseBlobUrl.value)) {
    return responseBlobUrl.value;
  } else if (
    isBlob(props.source?.source) ||
    fileUrl.value?.startsWith("blob:")
  ) {
    return props.source.source;
  }
  return fileEncodingSource.value;
});

const officeSource = computed(
  () =>
    ({
      url:
        props.viewerOptions?.office?.mode === "onlyOffice"
          ? (responseBlobUrl.value ?? fileUrl.value)
          : fileUrl.value,
      mimeType: mimeType.value,
      key:
        props.viewerOptions?.office?.mode === "onlyOffice"
          ? (props.source?.id ?? nanoid())
          : undefined,
    }) as OfficeSource,
);

const pdfSource = computed(
  () =>
    ({
      url:
        props.viewerOptions?.pdf?.mode === "onlyOffice"
          ? (responseBlobUrl.value ?? fileUrl.value)
          : fileUrl.value,
      key:
        props.viewerOptions?.pdf?.mode === "onlyOffice"
          ? (props.source?.id ?? nanoid())
          : undefined,
    }) as PdfSource,
);

const modelSource = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      mimeType:
        mimeType.value?.startsWith("text/") ||
        mimeType.value?.startsWith("application/")
          ? undefined
          : mimeType.value,
      extension: extension.value,
    }) as ModelSource,
);

const isAudio = computed(
  () =>
    props.enableAudio &&
    isSupported.value &&
    isMatch(
      supportedAudioMimeTypes,
      supportedAudioExtensions,
      mimeType.value,
      extension.value,
    ),
);

const isCompression = computed(
  () =>
    props.enableCompression &&
    isSupported.value &&
    isMatch(
      supportedCompressionMimeTypes,
      supportedCompressionExtensions,
      mimeType.value,
      extension.value,
    ),
);

const isDxf = computed(
  () =>
    props.enableDxf &&
    isSupported.value &&
    isMatch(dxfMimeTypes, [dxfExtension], mimeType.value, extension.value),
);

const isImage = computed(
  () =>
    props.enableImage &&
    isSupported.value &&
    isMatch(
      supportedImageMimeTypes,
      supportedImageExtensions,
      mimeType.value,
      extension.value,
    ),
);

const isJson = computed(
  () =>
    props.enableJson &&
    isSupported.value &&
    isMatch([jsonMimeType], [jsonExtension], mimeType.value, extension.value),
);

const isMarkdown = computed(
  () =>
    props.enableMarkdown &&
    isSupported.value &&
    isMatch(
      markdownMimTypes,
      markdownExtensions,
      mimeType.value,
      extension.value,
    ),
);

const isOffice = computed(
  () =>
    props.enableOffice &&
    isSupported.value &&
    isMatch(
      supportedOfficeMimeTypes,
      supportedOfficeExtensions,
      mimeType.value,
      extension.value,
    ),
);

const isPdf = computed(
  () =>
    props.enablePdf &&
    isSupported.value &&
    isMatch([pdfMimeType], [pdfExtension], mimeType.value, extension.value),
);

const isText = computed(
  () =>
    props.enableText &&
    isSupported.value &&
    isMatch(["text/*"], textExtensions, mimeType.value, extension.value),
);

const isVideo = computed(
  () =>
    props.enableVideo &&
    isSupported.value &&
    isMatch(
      supportedVideoMimeTypes,
      supportedVideoExtensions,
      mimeType.value,
      extension.value,
    ),
);

const isModel = computed(
  () =>
    props.enableModel &&
    isSupported.value &&
    isMatch(
      supportedModelMimeTypes,
      supportedModelExtensions,
      mimeType.value,
      extension.value,
    ),
);

const isCustom = computed(() => {
  if (isFunction(props.customViewerMatcher)) {
    return props.customViewerMatcher(
      props.source,
      mimeType.value,
      extension.value,
      fileEncoding.value,
    );
  } else {
    return false;
  }
});

const compressionViewerOptions = computed(() =>
  omit(props.viewerOptions?.compression ?? {}, ["source" as never]),
);

const audioViewerOptions = computed(() =>
  omit(props.viewerOptions?.audio ?? {}, ["source" as never]),
);

const dxfViewerOptions = computed(() =>
  omit(props.viewerOptions?.dxf ?? {}, ["source" as never]),
);

const imageViewerOptions = computed(() =>
  omit(props.viewerOptions?.image ?? {}, ["source" as never]),
);

const jsonViewerOptions = computed(() =>
  omit(props.viewerOptions?.json ?? {}, ["source" as never]),
);

const textViewerOptions = computed(() =>
  omit(props.viewerOptions?.text ?? {}, ["source" as never]),
);

const markdownViewerOptions = computed(() =>
  omit(props.viewerOptions?.markdown ?? {}, ["source" as never]),
);

const modelViewerOptions = computed(() =>
  omit(props.viewerOptions?.model ?? {}, ["source" as never]),
);

const officeViewerOptions = computed(() =>
  omit(props.viewerOptions?.office ?? {}, ["source" as never]),
);

const pdfViewerOptions = computed(() =>
  omit(props.viewerOptions?.pdf ?? {}, ["source" as never]),
);

const videoViewerOptions = computed(() =>
  omit(props.viewerOptions?.video ?? {}, ["source" as never]),
);

const compressionViewerPreviewProps = computed(() =>
  omit(props ?? {}, ["source" as never]),
);

function handleViewerReady() {
  emits("loading-end");
}

function setError(reason?: string, error?: unknown) {
  errorReason.value = reason;
  viewerError.value = error;
  hasError.value = true;

  emits("loading-error", viewerError.value, errorReason.value);
}

function handleViewerError(error?: unknown | FetchResponseError) {
  if (isPlainObject(error)) {
    setError("文件下载失败", new Error(error?.text));
  } else if (error instanceof Error) {
    setError("文件加载失败", error);
  }
}

function handleImageViewerError() {
  setError("文件加载失败");
}

function handleModelViewerError(error?: unknown, message?: string) {
  setError("文件加载失败", message);
}

function handleMediaViewerError(
  error: MediaError,
  messages: MediaErrorMessages,
) {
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

function handleAudioViewerError(error: MediaError) {
  handleMediaViewerError(error, AUDIO_ERROR_MESSAGES);
}

function handleVideoViewerError(error: MediaError) {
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
          const result = await detectFileType(file.source);
          if (isNotNil(result)) {
            mimeType.value = result.mime ?? OCTET_STREAM_MIME_TYPE;
            extension.value = result.ext ?? undefined;
          } else {
            mimeType.value = OCTET_STREAM_MIME_TYPE;
          }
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

              let responseMimeType;
              const result = await detectFileType(responseBlob);
              if (isNotNil(result)) {
                responseMimeType = result.mime ?? OCTET_STREAM_MIME_TYPE;
                extension.value = result.ext ?? undefined;
              } else {
                responseMimeType = OCTET_STREAM_MIME_TYPE;
              }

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

  if (isNil(extension.value)) {
    extension.value = parseExtension(mimeType.value, file);
  }
  fileEncoding.value = parseFileEncoding(mimeType.value, file);

  await loadModule(mimeType.value, extension.value);
  isModuleReady.value = true;

  emits("loading-start");
}

async function loadModule(mimeType?: string, extension?: string) {
  if (
    isMatch(
      supportedOfficeMimeTypes,
      supportedOfficeExtensions,
      mimeType,
      extension,
    ) &&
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
  } else if (
    isMatch([pdfMimeType], [pdfExtension], mimeType, extension) &&
    props.enablePdf
  ) {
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
    isMatch(
      supportedCompressionMimeTypes,
      supportedCompressionExtensions,
      mimeType,
      extension,
    ) &&
    props.enableCompression
  ) {
    emits("module-loading-start", "压缩包");

    try {
      await import("libarchive.js");

      isSupported.value = true;
      emits("module-loading-end", "压缩包");
    } catch (e) {
      isSupported.value = false;
      emits("module-loading-end", "压缩包");

      console.error("libarchive.js 模块加载失败", e);
    }
  } else if (
    isMatch(markdownMimTypes, markdownExtensions, mimeType, extension) &&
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
    isMatch([jsonMimeType], [jsonExtension], mimeType, extension) &&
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
    isMatch(dxfMimeTypes, [dxfExtension], mimeType, extension) &&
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
    isMatch(
      supportedImageMimeTypes,
      supportedImageExtensions,
      mimeType,
      extension,
    ) &&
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
    isMatch(
      supportedAudioMimeTypes,
      supportedAudioExtensions,
      mimeType,
      extension,
    ) &&
    props.enableAudio
  ) {
    emits("module-loading-start", "音频");

    try {
      await import("@videojs/html/i18n");
      await import("@videojs/html/audio/player");
      await import("@videojs/html/audio/skin");

      if (isMatch(hlsAudioMimeTypes, [], mimeType, extension)) {
        await import("@videojs/html/media/hls-audio");
      }
    } catch {
      console.warn("@videojs/html 模块加载失败");
    } finally {
      isSupported.value = true;
      emits("module-loading-end", "音频");
    }
  } else if (
    isMatch(
      supportedVideoMimeTypes,
      supportedVideoExtensions,
      mimeType,
      extension,
    ) &&
    props.enableVideo
  ) {
    emits("module-loading-start", "视频");

    try {
      await import("@videojs/html/i18n");
      await import("@videojs/html/video/player");
      await import("@videojs/html/video/neutral-skin");

      if (
        isMatch(
          [...hlsVideoMimeTypes, ...hlsMimeTypes],
          [...hlsVideoExtensions, hlsExtension],
          mimeType,
          extension,
        )
      ) {
        await import("@videojs/html/media/hls-video");
      }
    } catch {
      console.warn("@videojs/html 模块加载失败");
    } finally {
      isSupported.value = true;
      emits("module-loading-end", "视频");
    }
  } else if (
    isMatch(
      supportedModelMimeTypes,
      supportedModelExtensions,
      mimeType,
      extension,
    ) &&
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
      if (isMatch(gltfMimeTypes, gltfExtensions, mimeType, extension)) {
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

  if (props.enableCompression) {
    try {
      import("libarchive.js");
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

/**
 * 解析文件扩展名（小写、不含点）。
 *
 * 顺序：MIME 映射表 → `originalName` 后缀 → `name` 后缀 → 来源（File 对象名 / 地址字符串）后缀；
 * `text/*` 不参与 MIME 扩展名映射。全部缺失时返回 `undefined`。
 */
function parseExtension(mimeType: string, file: FileItem) {
  let extension;
  if (!mimeType.startsWith("text/")) {
    extension = getExtensionByMimeType(mimeType);
  }
  if (isNil(extension) && isNotBlankString(file?.originalName)) {
    extension = getExtensionSync(file?.originalName);
  }
  if (isNil(extension) && isNotBlankString(file?.name)) {
    extension = getExtensionSync(file?.name);
  }
  if (isNil(extension)) {
    if (isFile(file?.source)) {
      extension = getExtensionSync(file?.source?.name);
    } else if (isNotBlankString(file?.source)) {
      extension = getExtensionSync(file?.source);
    }
  }
  return extension?.toLowerCase();
}

/**
 * 解析文本文件编码：优先取 `file.encoding`，其次由 MIME 类型字符集推断，均缺失时回退 UTF-8。
 */
function parseFileEncoding(mimeType: string, file: FileItem) {
  if (isNotBlankString(file?.encoding)) {
    return file?.encoding;
  } else if (!isNotBlankString(mimeType)) {
    return utf8Charset;
  } else {
    return getMimeTypeCharsetSync(mimeType);
  }
}

/**
 * 按当前 `matchMode` 判断 MIME 类型 / 扩展名是否命中内置清单。
 *
 * - `extension`：仅匹配扩展名；
 * - `mime`：仅匹配 MIME 类型；
 * - `mixed`：MIME 与扩展名任一命中即匹配。
 */
function isMatch(
  expectedMimeTypes: string[],
  expectedExtensions: string[],
  mimeType?: string,
  extension?: string,
): boolean {
  if (props.matchMode === "extension") {
    return (
      isNotBlankString(extension) && expectedExtensions.includes(extension)
    );
  } else if (props.matchMode === "mime") {
    return (
      isNotBlankString(mimeType) &&
      isAnyMimeTypeSync(mimeType, expectedMimeTypes)
    );
  } else {
    return (
      (isNotBlankString(mimeType) &&
        isAnyMimeTypeSync(mimeType, expectedMimeTypes)) ||
      (isNotBlankString(extension) && expectedExtensions.includes(extension))
    );
  }
}

function handleCompressionPreviewLoadingStart(): void {
  emits("loading-start");
}

function handleCompressionPreviewLoadingEnd(): void {
  emits("loading-end");
}

function handleCompressionPreviewLoadingError(
  error: unknown,
  reason?: string,
): void {
  emits("loading-error", error, reason);
}

function handleCompressionPreviewModuleLoadingStart(moduleName: string) {
  emits("module-loading-start", moduleName);
}

function handleCompressionPreviewModuleLoadingEnd(moduleName: string) {
  emits("module-loading-end", moduleName);
}

function handleCompressionPreviewFileTypeDetected(mimeType: string) {
  emits("file-type-detected", mimeType);
}

function handleCompressionPasswordRequired() {
  setError("未设置压缩包密码");
}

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
        :filename="props.source?.name"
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
          :filename="props.source?.name"
          :src="fileUrl"
          :mime-type="mimeType"
          @ready="handleViewerReady"
        />
      </slot>
      <slot
        v-else-if="isCompression"
        name="compression"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <compression-viewer
          v-bind="compressionViewerOptions"
          :source="compressionSource"
          @ready="handleViewerReady"
          @error="handleViewerError"
          @password-required="handleCompressionPasswordRequired"
        >
          <template #preview="compressionFile">
            <slot
              name="compression-preview"
              :extension="compressionFile.extension"
              :file="compressionFile.file"
              :original-name="compressionFile.originalName"
              :mime-type="compressionFile.mimeType"
              :file-encoding="compressionFile.fileEncoding"
            >
              <file-preview
                v-bind="compressionViewerPreviewProps"
                :source="{
                  source: compressionFile.file,
                  mimeType: compressionFile.mimeType,
                  originalName: compressionFile.originalName,
                  encoding: compressionFile.fileEncoding,
                }"
                @loading-start="handleCompressionPreviewLoadingStart"
                @loading-end="handleCompressionPreviewLoadingEnd"
                @loading-error="handleCompressionPreviewLoadingError"
                @module-loading-start="
                  handleCompressionPreviewModuleLoadingStart
                "
                @module-loading-end="handleCompressionPreviewModuleLoadingEnd"
                @file-type-detected="handleCompressionPreviewFileTypeDetected"
              />
            </slot>
          </template>
        </compression-viewer>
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
          :source="fileEncodingSource"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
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
          :source="modelSource"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleModelViewerError"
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
          :source="audiSource"
          @ready="handleViewerReady"
          @error="handleAudioViewerError"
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
          :source="videoSource"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleVideoViewerError"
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
          :source="imageSource"
          @ready="handleViewerReady"
          @error="handleImageViewerError"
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
          :source="textSource"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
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
          :source="textSource"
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
          :source="pdfSource"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleDocumentViewerError"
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
          :source="officeSource"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleDocumentViewerError"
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
          :source="textSource"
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
          :filename="props.source?.name"
          :src="fileUrl"
          :mime-type="mimeType"
          @ready="handleViewerReady"
        />
      </slot>
    </div>
  </div>
</template>
