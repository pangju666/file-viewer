<script lang="ts" setup>
import { ref, computed, onUnmounted, onBeforeMount } from "vue";
import {
  supportedImageMimeTypes,
  supportedModelMimeTypes,
  dxfMimeTypes,
  supportedVideoMimeTypes,
  markdownMimTypes,
  microsoftOfficeMimeTypes,
  pdfMimeType,
  supportedAudioMimeTypes,
  utf8Charset,
  markdownExtensions,
  textExtensions,
  supportedModelExtensions,
  supportedAudioExtensions,
  dxfExtension,
  microsoftOfficeExtensions,
  pdfExtension,
  supportedVideoExtensions,
  supportedImageExtensions,
  supportedCompressionMimeTypes,
  supportedCompressionExtensions,
  xmlMimeTypes,
  xmlExtensions,
  jsonMimeTypes,
  jsonExtensions,
  dwgMimeTypes,
  dwgExtensions,
  onlyOfficeSupportedPdfMimeTypes,
  onlyOfficeSupportedPdfExtensions,
  onlyOfficeSupportedOfficeMimeTypes,
  onlyOfficeSupportedOfficeExtensions,
  gltfMimeTypes,
  gltfExtensions,
  xmindMimeTypes,
  xmindExtensions,
  hlsMimeTypes,
  hlsExtensions,
  babylonExtension,
} from "@/utils/constants.ts";
import type {
  AudioViewerSource,
  FileItem,
  PdfViewerSource,
  OfficeViewerSource,
  VideoViewerSource,
  ImageViewerSource,
  ModelViewerSource,
  CompressionViewerSource,
  FetchResponseError,
  TextViewerSource,
  DxfViewerSource,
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
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";
import XmlViewer from "@/components/viewer/XmlViewer.vue";
import DwgViewer from "@/components/viewer/DwgViewer.vue";
import XmindViewer from "@/components/viewer/XmindViewer.vue";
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
  isBoolean,
} from "es-toolkit/predicate";
import { omit } from "es-toolkit/object";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { getExtensionByMimeType } from "@/utils/utils.ts";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";

/* 媒体错误码到对应提示文案的映射类型 */
type MediaErrorMessages = {
  /* 网络加载失败 */
  network: string;
  /* 解码失败（文件损坏或格式不支持） */
  decode: string;
  /* 源地址无效或格式不支持 */
  srcNotSupported: string;
};

const AUDIO_ERROR_MESSAGES: MediaErrorMessages = {
  network: "音频加载失败，请检查网络后重试",
  decode: "音频文件损坏或格式不支持",
  srcNotSupported: "音频地址无效或格式不支持",
};

const VIDEO_ERROR_MESSAGES: MediaErrorMessages = {
  network: "视频加载失败，请检查网络后重试",
  decode: "视频文件损坏或格式不支持",
  srcNotSupported: "视频地址无效或格式不支持",
};

/* 当前浏览器 UA 字符串，用于特征嗅探 */
const userAgent = navigator.userAgent;

/* 是否为 Firefox 内核浏览器 */
const isFirefox = userAgent.includes("Firefox");

const props = withDefaults(defineProps<FilePreviewProps>(), {
  enableError: true,
  enableCompressionPreview: true,
  enableXml: true,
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
  enableDwg: true,
  enableXMind: true,
  customViewerMatcher: undefined,
  viewerOptions: undefined,
  preloadModules: true,
  autoDetectType: true,
  detectFileType: undefined,
  matchMode: "mixed",
  //todo 补各类型支持的mimetypes和extensions属性
});

const emits = defineEmits<{
  /** 开始检测文件类型（仅在未手动传入 mimeType 且开启自动嗅探时触发） */
  (e: "file-type-detect-start"): void;
  /** 类型检测完成，`mimeType` 为检测到的 MIME 类型 */
  (e: "file-type-detect-end", mimeType: string): void;
  /** 预览模块开始按需动态加载，`category` 为文件分类 */
  (e: "module-loading-start", category: string): void;
  /** 预览模块加载完成，`category` 为文件分类 */
  (e: "module-loading-end", category: string): void;
  /** 预览内容开始加载 */
  (e: "preview-loading-start"): void;
  /** 预览内容加载结束 */
  (e: "preview-loading-end"): void;
  /** 预览加载出错，`error` 为错误对象，`reason` 为可读错误原因 */
  (e: "error", error: unknown, reason?: string): void;
}>();

function releaseObjectUrl() {
  if (isNotBlankString(responseBlobUrl.value)) {
    try {
      URL.revokeObjectURL(responseBlobUrl.value);
    } catch (e) {
      console.warn("释放 Object URL 失败:", e);
    }
  } else if (
    isNotBlankString(fileUrl.value) &&
    fileUrl.value.startsWith("blob:")
  ) {
    try {
      URL.revokeObjectURL(fileUrl.value);
    } catch (e) {
      console.warn("释放 Object URL 失败:", e);
    }
  }
}

const { isCurrent } = useSourceLoader<FileItem, void>({
  source: () => props.source,
  watchDeep: false,
  onReset: () => {
    releaseObjectUrl();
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
  },
  load: async (file, signal, isCurrent) => {
    await loadFile(file, signal, isCurrent);
  },
  onError: (error) => {
    if (isCurrent()) {
      setError(
        "文件加载失败",
        error instanceof Error ? error : new Error(String(error)),
      );
    }
  },
});

onBeforeMount(() => {
  if (props.preloadModules) {
    preloadModules();
  }
});

onUnmounted(() => {
  releaseObjectUrl();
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

const isBabylonLite = ref<boolean>(false);

const hasBabylonLoaders = ref<boolean>(false);

const previewFlag = computed(
  () =>
    isNotBlankString(fileUrl.value) &&
    isNotBlankString(mimeType.value) &&
    isModuleReady.value &&
    !hasError.value,
);

const dxfSource = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      fileEncoding: fileEncoding.value,
    }) as DxfViewerSource,
);

const compressionSource = computed(() => {
  if (isNotBlankString(responseBlobUrl.value)) {
    return {
      file: responseBlobUrl.value,
      mimeType: mimeType.value,
      password: isNotBlankString(props.source?.password)
        ? props.source?.password
        : undefined,
    } as CompressionViewerSource;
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
    } as CompressionViewerSource;
  } else {
    return {
      file: responseBlobUrl.value ?? fileUrl.value,
      mimeType: mimeType.value,
      password: isNotBlankString(props.source?.password)
        ? props.source?.password
        : undefined,
    } as CompressionViewerSource;
  }
});

const audioSource = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      cover: props.source?.cover,
      hls:
        isBoolean(props.source?.hls) || isPlainObject(props.source?.hls)
          ? props.source?.hls
          : undefined,
    }) as AudioViewerSource,
);

const videoSource = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      poster: props.source?.cover,
      subtitles: props.source?.subtitles,
      hls:
        isBoolean(props.source?.hls) || isPlainObject(props.source?.hls)
          ? props.source?.hls
          : undefined,
    }) as VideoViewerSource,
);

const imageSource = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      sphere: isNotNil(props.source?.sphere) ? props.source?.sphere : undefined,
    }) as ImageViewerSource,
);

const textSource = computed(() => {
  if (isBlob(props.source?.source) || fileUrl.value?.startsWith("blob:")) {
    return {
      file: props.source.source,
      fileEncoding: fileEncoding.value,
      title: props.source?.name,
    } as TextViewerSource;
  }
  return {
    file: responseBlobUrl.value ?? fileUrl.value,
    fileEncoding: fileEncoding.value,
    title: props.source?.name,
  } as TextViewerSource;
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
    }) as OfficeViewerSource,
);

const dwgSource = computed(() => {
  if (isBlob(props.source?.source) || fileUrl.value?.startsWith("blob:")) {
    return props.source.source as Blob | string;
  }
  return (responseBlobUrl.value ?? fileUrl.value) as string;
});

const xmindSource = computed(() => {
  if (isBlob(props.source?.source) || fileUrl.value?.startsWith("blob:")) {
    return props.source.source as Blob | string;
  }
  return (responseBlobUrl.value ?? fileUrl.value) as string;
});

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
    }) as PdfViewerSource,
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
    }) as ModelViewerSource,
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

const isXml = computed(
  () =>
    props.enableXml &&
    isSupported.value &&
    isMatch(xmlMimeTypes, xmlExtensions, mimeType.value, extension.value),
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

const isDwg = computed(
  () =>
    props.enableDwg &&
    isSupported.value &&
    isMatch(dwgMimeTypes, dwgExtensions, mimeType.value, extension.value),
);

const isXMind = computed(
  () =>
    props.enableXMind &&
    isSupported.value &&
    isMatch(xmindMimeTypes, xmindExtensions, mimeType.value, extension.value),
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
    isMatch(jsonMimeTypes, jsonExtensions, mimeType.value, extension.value),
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
      props?.viewerOptions?.office?.mode === "onlyOffice"
        ? onlyOfficeSupportedOfficeMimeTypes
        : microsoftOfficeMimeTypes,
      props?.viewerOptions?.office?.mode === "onlyOffice"
        ? onlyOfficeSupportedOfficeExtensions
        : microsoftOfficeExtensions,
      mimeType.value,
      extension.value,
    ),
);

const isPdf = computed(
  () =>
    props.enablePdf &&
    isSupported.value &&
    isMatch(
      props?.viewerOptions?.pdf?.mode === "onlyOffice"
        ? onlyOfficeSupportedPdfMimeTypes
        : [pdfMimeType],
      props?.viewerOptions?.pdf?.mode === "onlyOffice"
        ? onlyOfficeSupportedPdfExtensions
        : [pdfExtension],
      mimeType.value,
      extension.value,
    ),
);

const isText = computed(
  () =>
    props.enableText &&
    isSupported.value &&
    isMatch(["text/*"], textExtensions, mimeType.value, extension.value),
);

const isVideo = computed(() => {
  if (
    props.enableVideo &&
    isSupported.value &&
    isMatch(
      supportedVideoMimeTypes,
      supportedVideoExtensions,
      mimeType.value,
      extension.value,
    )
  ) {
    // Firefox 原生不支持m3u8格式
    return !(
      isFirefox &&
      !props.source.hls &&
      isMatch(hlsMimeTypes, hlsExtensions, mimeType.value, extension.value)
    );
  }
  return false;
});

const isModel = computed(
  () =>
    props.enableModel &&
    isSupported.value &&
    isMatch(
      isBabylonLite.value ? gltfMimeTypes : supportedModelMimeTypes,
      isBabylonLite.value ? gltfExtensions : supportedModelExtensions,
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

const compressionViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.compression ?? {}, [
    "source" as never,
    "showPreview" as never,
    "showLoading" as never,
  ]),
  showLoading: false,
}));

const audioViewerOptions = computed(() =>
  omit(props.viewerOptions?.audio ?? {}, ["source" as never]),
);

const dxfViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.dxf ?? {}, [
    "source" as never,
    "showProgressBar" as never,
  ]),
  showProgressBar: false,
}));

const dwgViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.dwg ?? {}, [
    "source" as never,
    "showLoading" as never,
  ]),
  showLoading: false,
}));

const imageViewerOptions = computed(() =>
  omit(props.viewerOptions?.image ?? {}, [
    "source" as never,
    "enableSphere" as never,
  ]),
);

const jsonViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.json ?? {}, [
    "source" as never,
    "showProgressBar" as never,
  ]),
  showProgressBar: false,
}));

const textViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.text ?? {}, [
    "source" as never,
    "showProgressBar" as never,
  ]),
  showProgressBar: false,
}));

const markdownViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.markdown ?? {}, [
    "source" as never,
    "showProgressBar" as never,
  ]),
  showProgressBar: false,
}));

const modelViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.model ?? {}, [
    "source" as never,
    "showProgressBar" as never,
  ]),
  showProgressBar: false,
}));

const officeViewerOptions = computed(() =>
  omit(props.viewerOptions?.office ?? {}, ["source" as never]),
);

const pdfViewerOptions = computed(() =>
  omit(props.viewerOptions?.pdf ?? {}, ["source" as never]),
);

const videoViewerOptions = computed(() =>
  omit(props.viewerOptions?.video ?? {}, ["source" as never]),
);

const xmlViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.xml ?? {}, [
    "source" as never,
    "showProgressBar" as never,
  ]),
  showProgressBar: false,
}));

const xmindViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.xmind ?? {}, [
    "source" as never,
    "showLoading" as never,
  ]),
  showLoading: false,
}));

const compressionViewerPreviewProps = computed(() =>
  omit(props ?? {}, ["source" as never]),
);

function handleViewerReady() {
  emits("preview-loading-end");
}

function setError(reason?: string, error?: unknown) {
  errorReason.value = reason;
  viewerError.value = error;
  hasError.value = true;

  emits("error", viewerError.value, errorReason.value);
}

function handleViewerError(error?: unknown | FetchResponseError) {
  if (isPlainObject(error)) {
    if (isNotBlankString(error?.text)) {
      setError(`文件下载失败：HTTP ${error?.status}`, new Error(error?.text));
    } else {
      setError(`文件下载失败：HTTP ${error?.status}`);
    }
  } else if (error instanceof Error) {
    setError("文件预览失败", error);
  }
}

function handleImageViewerError(error?: Error) {
  setError("图片加载失败", error);
}

function handleModelViewerError(error: Error) {
  setError("3D 模型加载失败", error);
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

async function loadFile(
  file: FileItem,
  signal?: AbortSignal,
  isCurrent?: () => boolean,
) {
  const effective = isCurrent ?? (() => true);

  if (isNotBlankString(file?.source)) {
    fileUrl.value = file.source;
  } else if (isBlob(file?.source)) {
    try {
      fileUrl.value = URL.createObjectURL(file.source);
    } catch (e) {
      if (effective()) {
        setError("文件地址生成失败", e);
      }
      return;
    }
  } else {
    if (effective()) {
      setError("文件地址为空", null);
    }
    return;
  }

  if (isNotBlankString(file?.mimeType)) {
    mimeType.value = file.mimeType;
  } else if (props.autoDetectType) {
    emits("file-type-detect-start");

    try {
      if (isFunction(props.detectFileType)) {
        const result = props.detectFileType(file);
        const detected = isPromise(result) ? await result : result;
        if (!effective()) {
          return;
        }
        mimeType.value = detected;
      } else {
        if (isBlob(file?.source)) {
          const result = await detectFileType(file.source);
          if (!effective()) {
            return;
          }
          if (isNotNil(result)) {
            mimeType.value = result.mime ?? OCTET_STREAM_MIME_TYPE;
            extension.value = result.ext ?? undefined;
          } else {
            mimeType.value = OCTET_STREAM_MIME_TYPE;
          }
        } else {
          try {
            const response = await fetch(file.source, {
              redirect: "error",
              signal,
            });
            if (response.ok) {
              const responseBlob = await response.blob();
              if (!effective()) {
                return;
              }

              try {
                responseBlobUrl.value = URL.createObjectURL(responseBlob);
              } catch (e) {
                setError("文件地址生成失败", e);
                return;
              }

              let responseMimeType;
              const result = await detectFileType(responseBlob);
              if (!effective()) {
                return;
              }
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
            } else if (effective()) {
              const reason = await response.text();
              setError(
                `文件下载失败：HTTP ${response.status}`,
                new Error(reason),
              );
              return;
            }
          } catch (e) {
            if (effective() && !signal?.aborted && isNotNil(e)) {
              setError(
                "文件下载失败",
                e instanceof Error ? e : new Error(String(e)),
              );
            }
            return;
          }
        }
      }

      if (effective()) {
        emits("file-type-detect-end", mimeType.value ?? OCTET_STREAM_MIME_TYPE);
      }
    } catch (e) {
      if (effective() && !signal?.aborted) {
        setError("文件类型识别失败", e);
      }
      return;
    }
  } else {
    if (effective()) {
      setError("未提供文件类型", null);
    }
    return;
  }

  if (!effective()) {
    return;
  }

  if (isNil(extension.value)) {
    extension.value = parseExtension(mimeType.value, file);
  }
  fileEncoding.value = parseFileEncoding(mimeType.value, file);

  await loadModule(mimeType.value, extension.value, effective);
  if (!effective()) {
    return;
  }

  isModuleReady.value = true;

  emits("preview-loading-start");
}

async function loadModule(
  mimeType?: string,
  extension?: string,
  isCurrent?: () => boolean,
) {
  const setSupported = (value: boolean) => {
    if (isCurrent?.() ?? true) {
      isSupported.value = value;
    }
  };

  // 顺序 XMind -> DWG -> DXF -> 模型 -> 视频 -> 音频 -> 图像 -> PDF -> Markdown -> JSON -> XML -> Office -> 压缩包 -> 文本
  if (
    isMatch(xmindMimeTypes, xmindExtensions, mimeType, extension) &&
    props.enableXMind
  ) {
    emits("module-loading-start", "思维导图");

    try {
      await import("xmind-embed-viewer");

      setSupported(true);
      emits("module-loading-end", "思维导图");
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", "思维导图");

      console.error("xmind-embed-viewer 模块加载失败", e);
    }
  } else if (
    isMatch(dwgMimeTypes, dwgExtensions, mimeType, extension) &&
    props.enableDwg
  ) {
    emits("module-loading-start", "CAD");

    try {
      await import("three");
    } catch (e) {
      console.warn("three 模块加载失败", e);
    }

    try {
      await import("dxf-viewer");
    } catch (e) {
      console.warn("dxf-viewer 模块加载失败", e);

      try {
        await import("viewerjs");
        await import("viewerjs/dist/viewer.css");
      } catch (e) {
        console.warn("viewerjs 模块加载失败", e);
      }
    }

    try {
      await import("@mlightcad/libredwg-web");

      setSupported(true);
      emits("module-loading-end", "CAD");
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", "CAD");

      console.error("@mlightcad/libredwg-web 模块加载失败", e);
    }
  } else if (
    isMatch(dxfMimeTypes, [dxfExtension], mimeType, extension) &&
    props.enableDxf
  ) {
    emits("module-loading-start", "CAD");

    try {
      await import("three");
    } catch (e) {
      console.warn("three 模块加载失败", e);
    }

    try {
      await import("dxf-viewer");

      setSupported(true);
      emits("module-loading-end", "CAD");
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", "CAD");

      console.error("dxf-viewer 模块加载失败", e);
      return;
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
      await import("@babylonjs/core");
    } catch (e) {
      try {
        await import("@babylonjs/lite");
        isBabylonLite.value = true;

        if (!isMatch(gltfMimeTypes, gltfExtensions, mimeType, extension)) {
          setSupported(false);
          emits("module-loading-end", "3D模型");
          return;
        }
      } catch {
        setSupported(false);
        emits("module-loading-end", "3D模型");

        console.error("@babylonjs/core 模块加载失败", e);
        return;
      }
    }

    if (!isBabylonLite.value) {
      try {
        await import("@babylonjs/loaders");
        hasBabylonLoaders.value = true;
      } catch (e) {
        console.warn("@babylonjs/loaders 模块加载失败", e);

        if (props.matchMode === "mime" || extension !== babylonExtension) {
          setSupported(false);
          emits("module-loading-end", "3D模型");
          return;
        }
      }
    }

    if (isBabylonLite.value) {
      try {
        await import("@babylonjs/viewer/lite");
      } catch (e) {
        setSupported(false);
        emits("module-loading-end", "3D模型");

        console.error("@babylonjs/viewer/lite 模块加载失败", e);
        return;
      }
    } else {
      try {
        await import("@babylonjs/viewer");
      } catch (e) {
        setSupported(false);
        emits("module-loading-end", "3D模型");

        console.error("@babylonjs/viewer 模块加载失败", e);
        return;
      }
    }

    setSupported(true);
    emits("module-loading-end", "3D模型");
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
      if (props.source?.hls === true || isPlainObject(props.source?.hls)) {
        await import("@videojs/html/media/hls-video");
      }
    } catch (e) {
      console.warn("@videojs/html 模块加载失败", e);
    } finally {
      setSupported(true);
      emits("module-loading-end", "视频");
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
      if (props.source?.hls === true || isPlainObject(props.source?.hls)) {
        await import("@videojs/html/media/hls-audio");
      }
    } catch (e) {
      console.warn("@videojs/html 模块加载失败", e);
    } finally {
      setSupported(true);
      emits("module-loading-end", "音频");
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
    if (
      props.enableSphereImage &&
      (props.source?.sphere === true ||
        (!isBoolean(props.source?.sphere) && isNotNil(props.source?.sphere)))
    ) {
      emits("module-loading-start", "全景图");
      try {
        await import("@photo-sphere-viewer/core");
        await import("@photo-sphere-viewer/core/index.css");
        setSupported(true);
        emits("module-loading-end", "全景图");
        return;
      } catch (e) {
        emits("module-loading-end", "全景图");
        console.warn("@photo-sphere-viewer/core 模块加载失败", e);
      }
    }

    emits("module-loading-start", "图片");
    try {
      await import("viewerjs");
      await import("viewerjs/dist/viewer.css");
    } catch (e) {
      console.warn("viewerjs 模块加载失败", e);
    } finally {
      setSupported(true);
      emits("module-loading-end", "图片");
    }
  } else if (
    isMatch(
      props?.viewerOptions?.pdf?.mode === "onlyOffice"
        ? onlyOfficeSupportedPdfMimeTypes
        : [pdfMimeType],
      props?.viewerOptions?.pdf?.mode === "onlyOffice"
        ? onlyOfficeSupportedPdfExtensions
        : [pdfExtension],
      mimeType,
      extension,
    ) &&
    props.enablePdf
  ) {
    if (props?.viewerOptions?.pdf?.mode === "onlyOffice") {
      emits("module-loading-start", "PDF");

      try {
        await import("@onlyoffice/document-editor-vue");

        setSupported(true);
        emits("module-loading-end", "PDF");
      } catch (e) {
        setSupported(false);
        emits("module-loading-end", "PDF");

        console.error("@onlyoffice/document-editor-vue 模块加载失败", e);
      }
    } else {
      setSupported(true);
    }
  } else if (
    isMatch(markdownMimTypes, markdownExtensions, mimeType, extension) &&
    props.enableMarkdown
  ) {
    emits("module-loading-start", "MD文档");

    try {
      await import("md-editor-v3");
      await import("md-editor-v3/lib/style.css");

      setSupported(true);
      emits("module-loading-end", "MD文档");
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", "MD文档");

      console.error("md-editor-v3 模块加载失败", e);
    }
  } else if (
    isMatch(jsonMimeTypes, jsonExtensions, mimeType, extension) &&
    props.enableJson
  ) {
    emits("module-loading-start", "JSON");

    try {
      await import("vue3-json-viewer");
      await import("vue3-json-viewer/dist/vue3-json-viewer.css");

      setSupported(true);
      emits("module-loading-end", "JSON");
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", "JSON");

      console.error("vue3-json-viewer 模块加载失败", e);
    }
  } else if (
    isMatch(xmlMimeTypes, xmlExtensions, mimeType, extension) &&
    props.enableXml
  ) {
    emits("module-loading-start", "XML");

    try {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      await import("pretty-xml-vue3");
      await import("pretty-xml-vue3/style.css");

      setSupported(true);
      emits("module-loading-end", "XML");
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", "XML");

      console.error("pretty-xml-vue3 模块加载失败", e);
    }
  } else if (
    isMatch(
      props?.viewerOptions?.office?.mode === "onlyOffice"
        ? onlyOfficeSupportedOfficeMimeTypes
        : microsoftOfficeMimeTypes,
      props?.viewerOptions?.office?.mode === "onlyOffice"
        ? onlyOfficeSupportedOfficeExtensions
        : microsoftOfficeExtensions,
      mimeType,
      extension,
    ) &&
    props.enableOffice
  ) {
    if (props?.viewerOptions?.office?.mode === "onlyOffice") {
      emits("module-loading-start", "Office文档");

      try {
        await import("@onlyoffice/document-editor-vue");

        setSupported(true);
        emits("module-loading-end", "Office文档");
      } catch (e) {
        setSupported(false);
        emits("module-loading-end", "Office文档");

        console.error("@onlyoffice/document-editor-vue 模块加载失败", e);
        return;
      }
    } else {
      setSupported(true);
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

      setSupported(true);
      emits("module-loading-end", "压缩包");
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", "压缩包");

      console.error("libarchive.js 模块加载失败", e);
    }
  } else if (
    isMatch(["text/*"], textExtensions, mimeType, extension) &&
    props.enableText
  ) {
    setSupported(true);
  } else {
    setSupported(false);
  }
}

async function preloadModules() {
  if (props.enableXMind) {
    import("xmind-embed-viewer");
  }

  if (props.enablePdf || props.enableOffice) {
    import("@onlyoffice/document-editor-vue");
  }

  if (props.enableCompression) {
    import("libarchive.js");
  }

  if (props.enableDwg) {
    import("@mlightcad/libredwg-web");
  }

  if (props.enableXml) {
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    import("pretty-xml-vue3");
    import("pretty-xml-vue3/style.css");
  }

  if (props.enableMarkdown) {
    import("md-editor-v3");
    import("md-editor-v3/lib/style.css");
  }

  if (props.enableJson) {
    import("vue3-json-viewer");
    import("vue3-json-viewer/dist/vue3-json-viewer.css");
  }

  if (props.enableDxf || props.enableDwg) {
    import("three");
    import("dxf-viewer");
  }

  if (props.enableImage || props.enableDwg) {
    import("viewerjs");
    import("viewerjs/dist/viewer.css");
  }

  if (props.enableSphereImage) {
    import("@photo-sphere-viewer/core");
    import("@photo-sphere-viewer/core/index.css");
  }

  if (props.enableAudio || props.enableVideo) {
    import("@videojs/html/i18n");
    import("@videojs/html/audio/player");
    import("@videojs/html/audio/skin");
    import("@videojs/html/media/hls-audio");
    import("@videojs/html/video/player");
    import("@videojs/html/video/neutral-skin");
    import("@videojs/html/media/hls-video");
  }

  if (props.enableModel) {
    try {
      await import("@babylonjs/core");
    } catch {
      try {
        await import("@babylonjs/lite");
        isBabylonLite.value = true;
      } catch {
        //...
      }
    }

    if (!isBabylonLite.value) {
      try {
        await import("@babylonjs/loaders");
        hasBabylonLoaders.value = true;
      } catch {
        //...
      }
    }

    if (isBabylonLite.value) {
      import("@babylonjs/viewer/lite");
    } else {
      import("@babylonjs/viewer");
    }
  }
}

function parseExtension(mimeType: string | undefined, file: FileItem) {
  let extension;
  if (!mimeType?.startsWith("text/")) {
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

function parseFileEncoding(mimeType: string | undefined, file: FileItem) {
  if (isNotBlankString(file?.encoding)) {
    return file?.encoding;
  } else if (!isNotBlankString(mimeType)) {
    return utf8Charset;
  } else {
    return getMimeTypeCharsetSync(mimeType);
  }
}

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
  emits("preview-loading-start");
}

function handleCompressionPreviewLoadingEnd(): void {
  emits("preview-loading-end");
}

function handleCompressionPreviewError(error: unknown, reason?: string): void {
  emits("error", error, reason);
}

function handleCompressionPreviewModuleLoadingStart(category: string) {
  emits("module-loading-start", category);
}

function handleCompressionPreviewModuleLoadingEnd(category: string) {
  emits("module-loading-end", category);
}

function handleCompressionPreviewFileTypeDetectStart() {
  emits("file-type-detect-start");
}

function handleCompressionPreviewFileTypeDetectEnd(mimeType: string) {
  emits("file-type-detect-end", mimeType);
}

function handleCompressionPasswordRequired() {
  setError("压缩包已加密，但未提供解压密码");
}

/** 对外暴露：`setError` 供父组件通过模板引用主动设置错误态 */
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
    <!-- 顺序 自定义 -> XMind -> DWG -> DXF -> 模型 -> 视频 -> 音频 -> 图像 -> PDF -> Markdown -> JSON -> XML -> Office -> 压缩包 -> 文本 -->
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
        v-else-if="isXMind"
        name="xmind"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <xmind-viewer
          v-bind="xmindViewerOptions"
          :source="xmindSource"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="isDwg"
        name="dwg"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <dwg-viewer
          v-bind="dwgViewerOptions"
          :source="dwgSource"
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
          :source="dxfSource"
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
          :source="audioSource"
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
          :source="imageSource"
          :enable-sphere="enableSphereImage"
          @ready="handleViewerReady"
          @error="handleImageViewerError"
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
        v-else-if="isXml"
        name="xml"
        :extension="extension"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <xml-viewer
          v-bind="xmlViewerOptions"
          class="pangju-wh-100"
          :source="textSource"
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
          :source="officeSource"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleDocumentViewerError"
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
          :show-preview="enableCompressionPreview"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
          @password-required="handleCompressionPasswordRequired"
        >
          <template #preview="compressionFile">
            <slot
              name="compression-preview"
              :extension="compressionFile?.extension"
              :file="compressionFile?.file"
              :original-name="compressionFile?.originalName"
              :mime-type="compressionFile?.mimeType"
              :file-encoding="compressionFile?.fileEncoding"
            >
              <file-preview
                v-if="compressionFile?.file"
                v-bind="compressionViewerPreviewProps"
                :source="{
                  source: compressionFile.file,
                  mimeType: compressionFile?.mimeType,
                  originalName: compressionFile?.originalName,
                  encoding: compressionFile?.fileEncoding,
                }"
                @preview-loading-start="handleCompressionPreviewLoadingStart"
                @preview-loading-end="handleCompressionPreviewLoadingEnd"
                @error="handleCompressionPreviewError"
                @module-loading-start="
                  handleCompressionPreviewModuleLoadingStart
                "
                @module-loading-end="handleCompressionPreviewModuleLoadingEnd"
                @file-type-detect-start="
                  handleCompressionPreviewFileTypeDetectStart
                "
                @file-type-detect-end="
                  handleCompressionPreviewFileTypeDetectEnd
                "
              />
            </slot>
          </template>
        </compression-viewer>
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
