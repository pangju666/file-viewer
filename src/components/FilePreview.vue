<script lang="ts" setup>
import { computed, onBeforeMount, onUnmounted, ref } from "vue";
import {
  AudioCategory,
  babylonExtension,
  babylonLiteSupportedExtensions,
  CompressionCategory,
  DWGCategory,
  dwgExtensions,
  dwgMimeTypes,
  DXFCategory,
  dxfExtension,
  dxfMimeTypes,
  gltfMimeTypes,
  hlsExtensions,
  hlsMimeTypes,
  ImageCategory,
  JSONCategory,
  jsonExtensions,
  jsonMimeTypes,
  MarkdownCategory,
  markdownExtensions,
  markdownMimTypes,
  microsoftOfficeExtensions,
  microsoftOfficeMimeTypes,
  ModelCategory,
  OfficeCategory,
  onlyOfficeSupportedOfficeExtensions,
  onlyOfficeSupportedOfficeMimeTypes,
  onlyOfficeSupportedPdfExtensions,
  onlyOfficeSupportedPdfMimeTypes,
  PDFCategory,
  pdfExtension,
  pdfMimeType,
  SphereImageCategory,
  supportedAudioExtensions,
  supportedAudioMimeTypes,
  supportedCompressionExtensions,
  supportedCompressionMimeTypes,
  supportedImageExtensions,
  supportedImageMimeTypes,
  supportedModelExtensions,
  supportedModelMimeTypes,
  supportedVideoExtensions,
  supportedVideoMimeTypes,
  TextCategory,
  textExtensions,
  UnknownCategory,
  utf8Charset,
  VideoCategory,
  XMindCategory,
  xmindExtensions,
  xmindMimeTypes,
  XMLCategory,
  xmlExtensions,
  xmlMimeTypes,
} from "@/utils/constants.ts";
import type {
  AudioViewerSource,
  CompressionViewerSource,
  DxfViewerSource,
  FetchResponseError,
  FileCategory,
  FileItem,
  ImageViewerSource,
  ModelViewerSource,
  OfficeViewerSource,
  PdfViewerSource,
  FilePreviewInfo,
  TextViewerSource,
  VideoViewerSource,
  SphereImageViewerSource,
  DwgViewerSource,
} from "@/types/common.ts";
import {
  detectFileType,
  getExtensionSync,
  getMimeTypeCharsetSync,
  isAnyMimeTypeSync,
  OCTET_STREAM_MIME_TYPE,
} from "@pangju666/utils/file";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import ModelViewer from "@/components/viewer/ModelViewer.vue";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";
import TextViewer from "@/components/viewer/TextViewer.vue";
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";
import XmlViewer from "@/components/viewer/XmlViewer.vue";
import DwgViewer from "@/components/viewer/DwgViewer.vue";
import XmindViewer from "@/components/viewer/XmindViewer.vue";
import SphereImageViewer from "@/components/viewer/SphereImageViewer.vue";
import type { FilePreviewProps } from "@/types/options.ts";
import { nanoid } from "nanoid";
import "@/assets/css/pangju.css";
import {
  isBlob,
  isFile,
  isFunction,
  isNil,
  isNotNil,
  isNumber,
  isPlainObject,
  isError,
} from "es-toolkit/predicate";
import { omit, pick } from "es-toolkit/object";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { getExtensionByMimeType } from "@/utils/utils.ts";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import type { HLJSApi } from "highlight.js";
import { flatMap } from "es-toolkit/array";

/* 媒体错误码到对应提示文案的映射类型 */
type MediaErrorMessages = {
  /* 网络加载失败 */
  network: string;
  /* 解码失败（文件损坏或格式不支持） */
  decode: string;
  /* 源地址无效或格式不支持 */
  srcNotSupported: string;
};

type InternalFilePreviewInfo = FilePreviewInfo & {
  category: FileCategory;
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

class InternalError extends Error {}

const props = withDefaults(defineProps<FilePreviewProps>(), {
  enableError: true,
  enableUnknown: true,
  enableCompressionPreview: true,
  enableSphereImage: true,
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
  excludeFile: undefined,
  maxSizeLimit: undefined,
});

const emits = defineEmits<{
  /** 开始检测文件类型（仅在未手动传入 mimeType 且开启自动嗅探时触发） */
  (e: "file-type-detect-start"): void;
  /** 类型检测完成，`mimeType` 为检测到的 MIME 类型 */
  (e: "file-type-detect-end", mimeType?: string): void;
  /** 预览模块开始按需动态加载，`category` 为文件分类 */
  (e: "module-loading-start", category: string): void;
  /** 预览模块加载完成，`category` 为文件分类 */
  (e: "module-loading-end", category: string): void;
  /** 预览内容开始加载 */
  (e: "preview-loading-start"): void;
  /** 预览内容加载结束 */
  (e: "preview-loading-end"): void;
  (e: "size-limited", fileSize: number, maxSizeLimit: number): void;
  (e: "unsupported-type", fileInfo: FilePreviewInfo): void;
  /** 预览加载出错，`error` 为错误对象，`reason` 为可读错误原因 */
  (e: "error", error?: Error, reason?: string): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  // todo 补一个进度事件
}>();

const { isCurrent, result } = useSourceLoader<
  FileItem,
  InternalFilePreviewInfo
>({
  watchDeep: false,
  source: () => props.source,
  isEmptySource: (source) =>
    isNil(source) ||
    (!isNotBlankString(source.source) && !isBlob(source.source)),
  onReset: () => {
    releaseBlobUrl();

    errorReason.value = undefined;
    viewerError.value = undefined;

    hasError.value = false;
    isCustomViewer.value = false;
    isSupported.value = false;
    isModuleReady.value = false;
  },
  onEmptySource: () => {
    if (isCurrent()) {
      setError("未定义文件地址");
      emits("empty-source");
    }
  },
  load: async (source, signal, isCurrent) => {
    // 读取文件信息
    const fileInfo = await readFileInfo(source, signal, isCurrent);

    // 是否需要排除
    if (
      isFunction(props.excludeFile) &&
      props.excludeFile(omit(fileInfo, ["category" as never]))
    ) {
      if (isCurrent()) {
        isSupported.value = false;
        emits("unsupported-type", omit(fileInfo, ["category" as never]));
      }
    } else {
      // 是否进入自定义预览分支
      if (
        isFunction(props.customViewerMatcher) &&
        props.customViewerMatcher(omit(fileInfo, ["category" as never]))
      ) {
        if (isCurrent()) {
          isCustomViewer.value = true;
          isSupported.value = true;
        }
      }

      // 校验是否超过文件大小限制
      validateFileSize(fileInfo);
    }

    return fileInfo;
  },
  onReady: async (source) => {
    // 加载模块
    if (isCurrent() && !isCustomViewer.value) {
      await loadModule(source);
    }

    if (isCurrent()) {
      if (isSupported.value) {
        emits("preview-loading-start");
      } else {
        emits("unsupported-type", omit(source, ["category" as never]));
      }
    }
  },
  onError: handleViewerError,
});

onBeforeMount(() => {
  if (props.preloadModules) {
    preloadModules();
  }
});

onUnmounted(() => {
  releaseBlobUrl();
});

const isSupported = ref(false);

const isCustomViewer = ref<boolean>(false);

const isModuleReady = ref(false);

const hasError = ref(false);

const errorReason = ref<string | undefined>(undefined);

const viewerError = ref<Error | undefined>(undefined);

const supportedTextExtensions = ref<string[] | undefined>(undefined);

const filePreviewInfo = computed(() =>
  isNotNil(result.value)
    ? (omit(result?.value ?? {}, ["category" as never]) as FilePreviewInfo)
    : undefined,
);

const dwgSource = computed<DwgViewerSource>(() => ({
  source: isNotNil(result.value?.blob)
    ? (result.value?.blob as Blob)
    : (result.value?.url as string),
  fileEncoding: result.value?.fileEncoding,
  ...result.value?.dxf,
  title: result.value?.title,
}));

const dxfSource = computed<DxfViewerSource>(() => ({
  url: result.value?.url as string,
  fileEncoding: result.value?.fileEncoding,
  ...result.value?.dxf,
}));

const compressionSource = computed<CompressionViewerSource>(() => {
  if (isNotNil(result.value?.blob)) {
    return {
      source: result.value?.blob,
      mimeType: result.value?.mimeType,
      ...result.value?.compression,
    };
  }
  return {
    source: result.value?.url as string,
    mimeType: result.value?.mimeType,
    ...result.value?.compression,
  };
});

const audioSource = computed<AudioViewerSource>(() => ({
  url: result.value?.url as string,
  title: result.value?.title,
  cover: result.value?.cover,
  ...result.value?.media,
}));

const videoSource = computed<VideoViewerSource>(() => ({
  url: result.value?.url as string,
  title: result.value?.title,
  poster: result.value?.cover,
  ...result.value?.media,
}));

const imageSource = computed<ImageViewerSource>(() => ({
  url: result.value?.url as string,
  title: result.value?.title,
}));

const sphereImageSource = computed<SphereImageViewerSource>(() => ({
  panorama:
    isPlainObject(result?.value?.sphere) &&
    isNotNil(result?.value?.sphere?.panorama)
      ? result?.value?.sphere?.panorama
      : result?.value?.url,
  title: result.value?.title,
  adapter: isPlainObject(result?.value?.sphere)
    ? result.value?.sphere?.adapter
    : undefined,
}));

const textSource = computed<TextViewerSource>(() => {
  if (isNotNil(result.value?.blob)) {
    return {
      source: result.value?.blob,
      fileEncoding: result.value?.fileEncoding,
      language: result.value?.text?.language,
    };
  }
  return {
    source: result.value?.url as string,
    fileEncoding: result.value?.fileEncoding,
    language: result.value?.text?.language,
  };
});

const officeSource = computed<OfficeViewerSource>(() => ({
  url:
    props.viewerOptions?.office?.mode === "onlyOffice"
      ? (result.value?.url as string)
      : (result.value?.originalUrl as string),
  mimeType: result.value?.mimeType,
  extension: result.value?.extension,
  title: result.value?.title,
  key:
    props.viewerOptions?.office?.mode === "onlyOffice"
      ? (result.value?.id ?? nanoid())
      : undefined,
}));

const xmindSource = computed<Blob | string>(() => {
  if (isNotNil(result.value?.blob)) {
    return result.value?.blob as Blob;
  }
  return result.value?.url as string;
});

const pdfSource = computed<PdfViewerSource>(() => ({
  url:
    props.viewerOptions?.pdf?.mode === "onlyOffice"
      ? (result.value?.url as string)
      : (result.value?.originalUrl as string),
  mimeType: result.value?.mimeType,
  extension: result.value?.extension,
  title: result.value?.title,
  key:
    props.viewerOptions?.pdf?.mode === "onlyOffice"
      ? (result.value?.id ?? nanoid())
      : undefined,
}));

const modelSource = computed<ModelViewerSource>(() => ({
  url: result.value?.url as string,
  mimeType: result.value?.mimeType,
  extension: result.value?.extension,
}));

const isPreview = computed(
  () => isCustomViewer.value || (isModuleReady.value && isNotNil(result.value)),
);

const isAudio = computed(
  () =>
    props.enableAudio &&
    isSupported.value &&
    result.value?.category === AudioCategory,
);

const isXml = computed(
  () =>
    props.enableXml &&
    isSupported.value &&
    result.value?.category === XMLCategory,
);

const isCompression = computed(
  () =>
    props.enableCompression &&
    isSupported.value &&
    result.value?.category === CompressionCategory,
);

const isDxf = computed(
  () =>
    props.enableDxf &&
    isSupported.value &&
    result.value?.category === DXFCategory,
);

const isDwg = computed(
  () =>
    props.enableDwg &&
    isSupported.value &&
    result.value?.category === DWGCategory,
);

const isXMind = computed(
  () =>
    props.enableXMind &&
    isSupported.value &&
    result.value?.category === XMindCategory,
);

const isImage = computed(
  () =>
    props.enableImage &&
    isSupported.value &&
    result.value?.category === ImageCategory,
);

const isSphereImage = computed(
  () =>
    props.enableSphereImage &&
    isSupported.value &&
    result.value?.category === SphereImageCategory,
);

const isJson = computed(
  () =>
    props.enableJson &&
    isSupported.value &&
    result.value?.category === JSONCategory,
);

const isMarkdown = computed(
  () =>
    props.enableMarkdown &&
    isSupported.value &&
    result.value?.category === MarkdownCategory,
);

const isOffice = computed(
  () =>
    props.enableOffice &&
    isSupported.value &&
    result.value?.category === OfficeCategory,
);

const isPdf = computed(
  () =>
    props.enablePdf &&
    isSupported.value &&
    result.value?.category === PDFCategory,
);

const isText = computed(
  () =>
    props.enableText &&
    isSupported.value &&
    result.value?.category === TextCategory,
);

const isVideo = computed(
  () =>
    props.enableVideo &&
    isSupported.value &&
    result.value?.category === VideoCategory,
);

const isModel = computed(
  () =>
    props.enableModel &&
    isSupported.value &&
    result?.value?.category === ModelCategory,
);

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
  omit(props.viewerOptions?.image ?? {}, ["source" as never]),
);

const sphereViewerOptions = computed(() =>
  omit(props.viewerOptions?.sphereImage ?? {}, ["source" as never]),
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

function handleViewerReady() {
  if (isCurrent()) {
    emits("preview-loading-end");
  }
}

function setError(reason?: string, error?: Error) {
  errorReason.value = reason;
  viewerError.value = error;
  hasError.value = true;

  emits("error", viewerError.value, errorReason.value);
}

function handleViewerError(error?: Error | FetchResponseError) {
  if (!isCurrent()) {
    return;
  }

  if (isError(error)) {
    if (error instanceof InternalError) {
      setError(
        error.message,
        isError(error.cause) ? error.cause : new Error(String(error.cause)),
      );
    } else {
      setError("文件加载失败", error);
    }
  } else if (isPlainObject(error)) {
    if (isNotBlankString(error?.text)) {
      setError(
        error?.status === 200
          ? "文件下载失败"
          : `文件下载失败：HTTP ${error?.status}`,
        new Error(error?.text),
      );
    } else {
      setError(
        error?.status === 200
          ? "文件下载失败"
          : `文件下载失败：HTTP ${error?.status}`,
      );
    }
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

function handleCompressionPasswordRequired() {
  setError("压缩包已加密，但未提供解压密码");
}

async function loadModule(fileInfo: InternalFilePreviewInfo) {
  const setSupported = (supported: boolean) => {
    if (isCurrent()) {
      isSupported.value = supported;
      isModuleReady.value = true;
    }
  };

  if (fileInfo.category === XMindCategory) {
    emits("module-loading-start", XMindCategory);

    try {
      await import("xmind-embed-viewer");

      setSupported(true);
      emits("module-loading-end", XMindCategory);
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", XMindCategory);

      console.error("xmind-embed-viewer 模块加载失败", e);
    }
  } else if (fileInfo.category === DWGCategory) {
    emits("module-loading-start", DWGCategory);

    try {
      await import("three");
    } catch (e) {
      console.warn("three 模块加载失败", e);
    }

    if (props.viewerOptions?.dwg?.mode === "image") {
      try {
        await import("viewerjs");
        await import("viewerjs/dist/viewer.css");
      } catch (e) {
        console.warn("viewerjs 模块加载失败", e);
      }
    } else {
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
    }

    try {
      await import("@mlightcad/libredwg-web");

      setSupported(true);
      emits("module-loading-end", DWGCategory);
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", DWGCategory);

      console.error("@mlightcad/libredwg-web 模块加载失败", e);
    }
  } else if (fileInfo.category === DXFCategory) {
    emits("module-loading-start", DXFCategory);

    try {
      await import("three");
    } catch (e) {
      console.warn("three 模块加载失败", e);
    }

    try {
      await import("dxf-viewer");

      setSupported(true);
      emits("module-loading-end", DXFCategory);
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", DXFCategory);

      console.error("dxf-viewer 模块加载失败", e);
      return;
    }
  } else if (fileInfo.category === ModelCategory) {
    emits("module-loading-start", ModelCategory);

    let isBabylonLite;
    try {
      await import("@babylonjs/core");
    } catch (e) {
      try {
        await import("@babylonjs/lite");
        isBabylonLite = true;

        if (
          !isMatch(
            gltfMimeTypes,
            babylonLiteSupportedExtensions,
            fileInfo?.mimeType,
            fileInfo?.extension,
          )
        ) {
          setSupported(false);
          emits("module-loading-end", ModelCategory);
          return;
        }
      } catch {
        setSupported(false);
        emits("module-loading-end", ModelCategory);

        console.error("@babylonjs/core 模块加载失败", e);
        return;
      }
    }

    if (!isBabylonLite) {
      try {
        await import("@babylonjs/loaders");
      } catch (e) {
        console.warn("@babylonjs/loaders 模块加载失败", e);

        if (
          props.matchMode === "mime" ||
          fileInfo?.extension !== babylonExtension
        ) {
          setSupported(false);
          emits("module-loading-end", ModelCategory);
          return;
        }
      }
    }

    if (isBabylonLite) {
      try {
        await import("@babylonjs/viewer/lite");
      } catch (e) {
        setSupported(false);
        emits("module-loading-end", ModelCategory);

        console.error("@babylonjs/viewer/lite 模块加载失败", e);
        return;
      }
    } else {
      try {
        await import("@babylonjs/viewer");
      } catch (e) {
        setSupported(false);
        emits("module-loading-end", ModelCategory);

        console.error("@babylonjs/viewer 模块加载失败", e);
        return;
      }
    }

    setSupported(true);
    emits("module-loading-end", ModelCategory);
  } else if (fileInfo.category === VideoCategory) {
    emits("module-loading-start", VideoCategory);

    try {
      await import("@videojs/html/i18n");
      await import("@videojs/html/video/player");
      await import("@videojs/html/video/neutral-skin");
      if (
        fileInfo?.media?.hls === true ||
        isPlainObject(fileInfo?.media?.hls)
      ) {
        await import("@videojs/html/media/hls-video");
      }
    } catch (e) {
      console.warn("@videojs/html 模块加载失败", e);
    } finally {
      // Firefox 原生不支持 m3u8 格式
      if (
        isFirefox &&
        fileInfo?.media?.hls &&
        isMatch(
          hlsMimeTypes,
          hlsExtensions,
          fileInfo?.mimeType,
          fileInfo?.extension,
        )
      ) {
        setSupported(false);
      } else {
        setSupported(true);
      }
      emits("module-loading-end", VideoCategory);
    }
  } else if (fileInfo.category === AudioCategory) {
    emits("module-loading-start", AudioCategory);

    try {
      await import("@videojs/html/i18n");
      await import("@videojs/html/audio/player");
      await import("@videojs/html/audio/skin");
      if (
        fileInfo?.media?.hls === true ||
        isPlainObject(fileInfo?.media?.hls)
      ) {
        await import("@videojs/html/media/hls-audio");
      }
    } catch (e) {
      console.warn("@videojs/html 模块加载失败", e);
    } finally {
      // Firefox 原生不支持 m3u8 格式
      if (
        isFirefox &&
        fileInfo?.media?.hls &&
        isMatch(
          hlsMimeTypes,
          hlsExtensions,
          fileInfo?.mimeType,
          fileInfo?.extension,
        )
      ) {
        setSupported(false);
      } else {
        setSupported(true);
      }
      emits("module-loading-end", AudioCategory);
    }
  } else if (fileInfo.category === SphereImageCategory) {
    emits("module-loading-start", SphereImageCategory);
    try {
      await import("@photo-sphere-viewer/core");
      await import("@photo-sphere-viewer/core/index.css");

      setSupported(true);
      emits("module-loading-end", SphereImageCategory);
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", SphereImageCategory);

      console.warn("@photo-sphere-viewer/core 模块加载失败", e);
    }
  } else if (fileInfo.category === ImageCategory) {
    emits("module-loading-start", ImageCategory);
    try {
      await import("viewerjs");
      await import("viewerjs/dist/viewer.css");
    } catch (e) {
      console.warn("viewerjs 模块加载失败", e);
    } finally {
      setSupported(true);
      emits("module-loading-end", ImageCategory);
    }
  } else if (fileInfo.category === PDFCategory) {
    if (props?.viewerOptions?.pdf?.mode === "onlyOffice") {
      emits("module-loading-start", PDFCategory);

      try {
        await import("@onlyoffice/document-editor-vue");

        setSupported(true);
        emits("module-loading-end", PDFCategory);
      } catch (e) {
        setSupported(false);
        emits("module-loading-end", PDFCategory);

        console.error("@onlyoffice/document-editor-vue 模块加载失败", e);
      }
    } else {
      setSupported(true);
    }
  } else if (fileInfo.category === MarkdownCategory) {
    emits("module-loading-start", MarkdownCategory);

    try {
      await import("md-editor-v3");
      await import("md-editor-v3/lib/style.css");

      setSupported(true);
      emits("module-loading-end", MarkdownCategory);
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", MarkdownCategory);

      console.error("md-editor-v3 模块加载失败", e);
    }
  } else if (fileInfo.category === JSONCategory) {
    emits("module-loading-start", JSONCategory);

    try {
      await import("vue3-json-viewer");
      await import("vue3-json-viewer/dist/vue3-json-viewer.css");

      setSupported(true);
      emits("module-loading-end", JSONCategory);
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", JSONCategory);

      console.error("vue3-json-viewer 模块加载失败", e);
    }
  } else if (fileInfo.category === XMLCategory) {
    emits("module-loading-start", XMLCategory);

    try {
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      await import("pretty-xml-vue3");
      await import("pretty-xml-vue3/style.css");

      setSupported(true);
      emits("module-loading-end", XMLCategory);
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", XMLCategory);

      console.error("pretty-xml-vue3 模块加载失败", e);
    }
  } else if (fileInfo.category === OfficeCategory) {
    if (props?.viewerOptions?.office?.mode === "onlyOffice") {
      emits("module-loading-start", OfficeCategory);

      try {
        await import("@onlyoffice/document-editor-vue");

        setSupported(true);
        emits("module-loading-end", OfficeCategory);
      } catch (e) {
        setSupported(false);
        emits("module-loading-end", OfficeCategory);

        console.error("@onlyoffice/document-editor-vue 模块加载失败", e);
        return;
      }
    } else {
      setSupported(true);
    }
  } else if (fileInfo.category === CompressionCategory) {
    emits("module-loading-start", CompressionCategory);

    try {
      await import("libarchive.js");

      setSupported(true);
      emits("module-loading-end", CompressionCategory);
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", CompressionCategory);

      console.error("libarchive.js 模块加载失败", e);
    }
  } else if (fileInfo.category === TextCategory) {
    emits("module-loading-start", TextCategory);
    try {
      if (props?.viewerOptions?.text?.hljsMode === "register") {
        await import("highlight.js/lib/core");
      } else {
        await import("highlight.js");
      }
    } catch (e) {
      console.warn("highlight.js 模块加载失败", e);
    } finally {
      setSupported(true);
      emits("module-loading-end", TextCategory);
    }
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

  if (
    props.enableDxf ||
    (props.enableDwg && props.viewerOptions?.dwg?.mode !== "image")
  ) {
    import("three");
    import("dxf-viewer");
  }

  if (
    props.enableImage ||
    (props.enableDwg && props.viewerOptions?.dwg?.mode === "image")
  ) {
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
    let isBabylonLite = false;
    try {
      await import("@babylonjs/core");
    } catch {
      try {
        await import("@babylonjs/lite");
        isBabylonLite = true;
      } catch {
        //...
      }
    }

    if (!isBabylonLite) {
      try {
        import("@babylonjs/loaders");
      } catch {
        //...
      }
    }

    if (isBabylonLite) {
      import("@babylonjs/viewer/lite");
    } else {
      import("@babylonjs/viewer");
    }
  }

  if (props.enableText && props.matchMode !== "mime") {
    initTextExtensions();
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

async function parseCategory(
  fileInfo: InternalFilePreviewInfo,
): Promise<FileCategory> {
  if (
    props.enableText &&
    props.matchMode !== "mime" &&
    isNil(supportedTextExtensions.value)
  ) {
    await initTextExtensions();
  }

  if (
    props.enableXMind &&
    isMatch(
      xmindMimeTypes,
      xmindExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return XMindCategory;
  } else if (
    props.enableDwg &&
    isMatch(dwgMimeTypes, dwgExtensions, fileInfo.mimeType, fileInfo.extension)
  ) {
    return DWGCategory;
  } else if (
    props.enableDxf &&
    isMatch(dxfMimeTypes, [dxfExtension], fileInfo.mimeType, fileInfo.extension)
  ) {
    return DXFCategory;
  } else if (
    props.enableModel &&
    isMatch(
      supportedModelMimeTypes,
      supportedModelExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return ModelCategory;
  } else if (
    props.enableVideo &&
    isMatch(
      supportedVideoMimeTypes,
      supportedVideoExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return VideoCategory;
  } else if (
    props.enableAudio &&
    isMatch(
      supportedAudioMimeTypes,
      supportedAudioExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return AudioCategory;
  } else if (
    props.enableSphereImage &&
    isMatch(
      supportedImageMimeTypes,
      supportedImageExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    ) &&
    (isNotNil(fileInfo.sphere) || fileInfo.sphere === true)
  ) {
    return SphereImageCategory;
  } else if (
    props.enableImage &&
    isMatch(
      supportedImageMimeTypes,
      supportedImageExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return ImageCategory;
  } else if (
    props.enablePdf &&
    isMatch(
      props?.viewerOptions?.pdf?.mode === "onlyOffice"
        ? onlyOfficeSupportedPdfMimeTypes
        : [pdfMimeType],
      props?.viewerOptions?.pdf?.mode === "onlyOffice"
        ? onlyOfficeSupportedPdfExtensions
        : [pdfExtension],
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return PDFCategory;
  } else if (
    props.enableMarkdown &&
    isMatch(
      markdownMimTypes,
      markdownExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return MarkdownCategory;
  } else if (
    props.enableJson &&
    isMatch(
      jsonMimeTypes,
      jsonExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return JSONCategory;
  } else if (
    props.enableXml &&
    isMatch(xmlMimeTypes, xmlExtensions, fileInfo.mimeType, fileInfo.extension)
  ) {
    return XMindCategory;
  } else if (
    props.enableOffice &&
    isMatch(
      props?.viewerOptions?.office?.mode === "onlyOffice"
        ? onlyOfficeSupportedOfficeMimeTypes
        : microsoftOfficeMimeTypes,
      props?.viewerOptions?.office?.mode === "onlyOffice"
        ? onlyOfficeSupportedOfficeExtensions
        : microsoftOfficeExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return OfficeCategory;
  } else if (
    props.enableCompression &&
    isMatch(
      supportedCompressionMimeTypes,
      supportedCompressionExtensions,
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return CompressionCategory;
  } else if (
    props.enableText &&
    isMatch(
      ["text/*"],
      supportedTextExtensions.value ?? [],
      fileInfo.mimeType,
      fileInfo.extension,
    )
  ) {
    return TextCategory;
  } else {
    return UnknownCategory;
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

async function readFileInfo(
  source: FileItem,
  signal: AbortSignal,
  isCurrent: () => boolean,
): Promise<InternalFilePreviewInfo> {
  let fileInfo: InternalFilePreviewInfo;
  if (isBlob(source.source)) {
    try {
      fileInfo = {
        url: URL.createObjectURL(source.source),
        size: source.source.size,
        category: "Unknown",
        blob: source.source,
      };
    } catch (e) {
      throw new InternalError("文件地址生成失败", { cause: e });
    }
  } else {
    fileInfo = {
      originalUrl: source.source,
      url: source.source,
      size:
        isNumber(source.size) && Number.isFinite(source.size)
          ? source.size
          : undefined,
      category: "Unknown",
    };
  }

  // 尝试获取 Mime-Type
  if (isNotBlankString(source?.mimeType)) {
    fileInfo.mimeType = source.mimeType;
  }
  // 尝试解析拓展名
  fileInfo.extension = parseExtension(fileInfo.mimeType, source);

  // 判断是否需要嗅探
  let fileTypeDetectFlag = false;
  if (props.autoDetectType) {
    switch (props.matchMode) {
      case "extension":
        fileTypeDetectFlag = !isNotBlankString(fileInfo?.extension);
        break;
      case "mime":
        fileTypeDetectFlag = !isNotBlankString(fileInfo.mimeType);
        break;
      default:
        fileTypeDetectFlag =
          !isNotBlankString(fileInfo.mimeType) &&
          !isNotBlankString(fileInfo.extension);
        break;
    }
  }

  if (fileTypeDetectFlag) {
    emits("file-type-detect-start");

    if (isFunction(props.detectFileType)) {
      const { mimeType, extension } = await props.detectFileType(source);
      if (!isCurrent()) {
        return Promise.reject();
      }
      fileInfo.mimeType = mimeType;
      fileInfo.extension = extension;
    } else {
      if (isBlob(source.source)) {
        try {
          const result = await detectFileType(source.source);
          if (isNotNil(result)) {
            fileInfo.mimeType = result.mime;
            fileInfo.extension = result.ext;
          }
        } catch (e) {
          console.error("文件类型解析失败", e);
        }
      } else {
        const response = await fetch(source.source, {
          redirect: "error",
          signal,
        });
        if (!isCurrent()) {
          return Promise.reject();
        }

        if (response.ok) {
          const responseBlob = await response.blob();
          fileInfo.blob = responseBlob;

          if (isNil(fileInfo.size)) {
            fileInfo.size = responseBlob.size;
          }

          try {
            fileInfo.url = URL.createObjectURL(responseBlob);
          } catch (e) {
            throw new InternalError("文件地址生成失败", { cause: e });
          }

          if (!isCurrent()) {
            return Promise.reject();
          }

          try {
            const result = await detectFileType(responseBlob);
            if (isNotNil(result)) {
              fileInfo.mimeType = result.mime;
              fileInfo.extension = result.ext;
            }

            if (fileInfo.mimeType === OCTET_STREAM_MIME_TYPE) {
              const contentType = response.headers.get("Content-Type");
              if (isNotBlankString(contentType)) {
                fileInfo.mimeType = contentType;
              }
            }
          } catch (e) {
            console.error("文件类型解析失败", e);
          }
        } else {
          throw {
            status: response.status,
            text: await response.text(),
          };
        }
      }
    }

    if (isCurrent()) {
      emits("file-type-detect-end", fileInfo.mimeType);
    }
  }

  // 重新尝试反向解析文件拓展名
  if (!isNotBlankString(fileInfo.extension)) {
    fileInfo.extension = parseExtension(fileInfo.mimeType, source);
  }
  fileInfo.fileEncoding = parseFileEncoding(fileInfo.mimeType, source);
  fileInfo.category = await parseCategory(fileInfo);

  if (isNotBlankString(source?.originalName)) {
    fileInfo.originalName = source?.originalName;
  } else if (isFile(source?.source)) {
    fileInfo.originalName = source?.source?.name;
  }
  fileInfo.title = source?.name;
  fileInfo.cover = source?.cover;

  fileInfo = {
    ...fileInfo,
    ...pick(source, ["id", "media", "compression", "sphere", "dxf", "text"]),
  };

  return fileInfo;
}

function releaseBlobUrl() {
  if (
    isNotBlankString(result.value?.url) &&
    result.value.url.startsWith("blob:")
  ) {
    try {
      URL.revokeObjectURL(result.value?.url);
    } catch (e) {
      console.warn("释放 Object URL 失败:", e);
    }
  }
}

function validateFileSize(fileInfo: InternalFilePreviewInfo) {
  if (isNil(fileInfo.size)) {
    return;
  }

  let maxSizeLimit: number | undefined;
  if (isNumber(props.maxSizeLimit) && Number.isFinite(props.maxSizeLimit)) {
    maxSizeLimit = props.maxSizeLimit;
  } else if (isPlainObject(props.maxSizeLimit)) {
    if (isCustomViewer.value) {
      if (
        isNumber(props.maxSizeLimit?.custom) &&
        Number.isFinite(props.maxSizeLimit?.custom)
      ) {
        maxSizeLimit = props?.maxSizeLimit?.custom;
      }
    } else {
      switch (fileInfo.category) {
        case AudioCategory:
          if (
            isNumber(props.maxSizeLimit?.audio) &&
            Number.isFinite(props.maxSizeLimit?.audio)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.audio;
          }
          break;
        case CompressionCategory:
          if (
            isNumber(props.maxSizeLimit?.compression) &&
            Number.isFinite(props.maxSizeLimit?.compression)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.compression;
          }
          break;
        case DWGCategory:
          if (
            isNumber(props.maxSizeLimit?.dwg) &&
            Number.isFinite(props.maxSizeLimit?.dwg)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.dwg;
          }
          break;
        case DXFCategory:
          if (
            isNumber(props.maxSizeLimit?.dxf) &&
            Number.isFinite(props.maxSizeLimit?.dxf)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.dxf;
          }
          break;
        case ImageCategory:
          if (
            isNumber(props.maxSizeLimit?.image) &&
            Number.isFinite(props.maxSizeLimit?.image)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.image;
          }
          break;
        case SphereImageCategory:
          if (
            isNumber(props.maxSizeLimit?.sphereImage) &&
            Number.isFinite(props.maxSizeLimit?.sphereImage)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.sphereImage;
          }
          break;
        case JSONCategory:
          if (
            isNumber(props.maxSizeLimit?.json) &&
            Number.isFinite(props.maxSizeLimit?.json)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.json;
          }
          break;
        case MarkdownCategory:
          if (
            isNumber(props.maxSizeLimit?.markdown) &&
            Number.isFinite(props.maxSizeLimit?.markdown)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.markdown;
          }
          break;
        case ModelCategory:
          if (
            isNumber(props.maxSizeLimit?.model) &&
            Number.isFinite(props.maxSizeLimit?.model)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.model;
          }
          break;
        case OfficeCategory:
          if (
            isNumber(props.maxSizeLimit?.office) &&
            Number.isFinite(props.maxSizeLimit?.office)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.office;
          }
          break;
        case PDFCategory:
          if (
            isNumber(props.maxSizeLimit?.pdf) &&
            Number.isFinite(props.maxSizeLimit?.pdf)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.pdf;
          }
          break;
        case TextCategory:
          if (
            isNumber(props.maxSizeLimit?.text) &&
            Number.isFinite(props.maxSizeLimit?.text)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.text;
          }
          break;
        case VideoCategory:
          if (
            isNumber(props.maxSizeLimit?.video) &&
            Number.isFinite(props.maxSizeLimit?.video)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.video;
          }
          break;
        case XMindCategory:
          if (
            isNumber(props.maxSizeLimit?.xmind) &&
            Number.isFinite(props.maxSizeLimit?.xmind)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.xmind;
          }
          break;
        case XMLCategory:
          if (
            isNumber(props.maxSizeLimit?.xml) &&
            Number.isFinite(props.maxSizeLimit?.xml)
          ) {
            maxSizeLimit = props?.maxSizeLimit?.xml;
          }
          break;
      }
    }
  }

  if (isNotNil(maxSizeLimit) && fileInfo.size > maxSizeLimit) {
    if (isCurrent()) {
      emits("size-limited", fileInfo.size, maxSizeLimit);
    }
    throw new InternalError("文件大小超过限制");
  }
}

async function initTextExtensions() {
  let hljs;
  if (props?.viewerOptions?.text?.hljsMode === "register") {
    hljs = (await import("highlight.js/lib/core")).default;
  } else {
    hljs = (await import("highlight.js")).default;
  }

  if (isNotNil(hljs) && isNil(supportedTextExtensions.value)) {
    const codeExtensions = flatMap(hljs.listLanguages(), (languageName) => {
      const language = (hljs as HLJSApi).getLanguage(languageName);
      return language?.aliases ?? [];
    });
    supportedTextExtensions.value = [...codeExtensions, ...textExtensions];
  } else {
    supportedTextExtensions.value = textExtensions;
  }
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
      :file-info="filePreviewInfo"
      :reason="errorReason"
      :error="viewerError"
    >
      <error-viewer
        class="pangju-wh-100"
        :reason="errorReason"
        :filename="result?.originalName"
        :url="result?.originalUrl"
        :mime-type="result?.mimeType"
        :extension="result?.extension"
        :file-encoding="result?.fileEncoding"
      />
    </slot>
    <!-- 顺序 自定义 -> XMind -> DWG -> DXF -> 模型 -> 视频 -> 音频 -> 图像 -> PDF -> Markdown -> JSON -> XML -> Office -> 压缩包 -> 文本 -->
    <div v-else-if="isPreview" class="pangju-wh-100">
      <slot
        v-if="isCustomViewer && isSupported"
        name="custom"
        :file-info="result"
      >
        <error-viewer
          class="pangju-wh-100"
          reason="不支持预览该文件"
          status="warning"
          :filename="result?.originalName"
          :url="result?.originalUrl"
          :mime-type="result?.mimeType"
          :extension="result?.extension"
          :file-encoding="result?.fileEncoding"
          @ready="handleViewerReady"
        />
      </slot>
      <xmind-viewer
        v-else-if="isXMind"
        v-bind="xmindViewerOptions"
        :source="xmindSource"
        class="pangju-wh-100"
        @ready="handleViewerReady"
        @error="handleViewerError"
      />
      <dwg-viewer
        v-else-if="isDwg"
        v-bind="dwgViewerOptions"
        :source="dwgSource"
        class="pangju-wh-100"
        @ready="handleViewerReady"
        @error="handleViewerError"
      />
      <dxf-viewer
        v-else-if="isDxf"
        v-bind="dxfViewerOptions"
        :source="dxfSource"
        class="pangju-wh-100"
        @ready="handleViewerReady"
        @error="handleViewerError"
      />
      <model-viewer
        v-else-if="isModel"
        v-bind="modelViewerOptions"
        :source="modelSource"
        class="pangju-wh-100"
        @ready="handleViewerReady"
        @error="handleModelViewerError"
      />
      <video-viewer
        v-else-if="isVideo"
        v-bind="videoViewerOptions"
        :source="videoSource"
        class="pangju-wh-100"
        @ready="handleViewerReady"
        @error="handleVideoViewerError"
      />
      <audio-viewer
        v-else-if="isAudio"
        v-bind="audioViewerOptions"
        class="pangju-wh-100"
        :source="audioSource"
        @ready="handleViewerReady"
        @error="handleAudioViewerError"
      />
      <sphere-image-viewer
        v-else-if="isSphereImage"
        v-bind="sphereViewerOptions"
        class="pangju-wh-100"
        :source="sphereImageSource"
        @ready="handleViewerReady"
        @error="handleImageViewerError"
      />
      <image-viewer
        v-else-if="isImage"
        v-bind="imageViewerOptions"
        class="pangju-wh-100"
        :source="imageSource"
        @ready="handleViewerReady"
        @error="handleImageViewerError"
      />
      <pdf-viewer
        v-else-if="isPdf"
        v-bind="pdfViewerOptions"
        :source="pdfSource"
        class="pangju-wh-100"
        @ready="handleViewerReady"
        @error="handleDocumentViewerError"
      />
      <markdown-viewer
        v-else-if="isMarkdown"
        v-bind="markdownViewerOptions"
        :source="textSource"
        class="pangju-wh-100"
        @ready="handleViewerReady"
        @error="handleViewerError"
      />
      <json-viewer
        v-else-if="isJson"
        v-bind="jsonViewerOptions"
        class="pangju-wh-100"
        :source="textSource"
        @ready="handleViewerReady"
        @error="handleViewerError"
      />
      <xml-viewer
        v-else-if="isXml"
        v-bind="xmlViewerOptions"
        class="pangju-wh-100"
        :source="textSource"
        @ready="handleViewerReady"
        @error="handleViewerError"
      />
      <office-viewer
        v-else-if="isOffice"
        v-bind="officeViewerOptions"
        :source="officeSource"
        class="pangju-wh-100"
        @ready="handleViewerReady"
        @error="handleDocumentViewerError"
      />
      <compression-viewer
        v-else-if="isCompression"
        v-bind="compressionViewerOptions"
        :source="compressionSource"
        :show-preview="enableCompressionPreview"
        class="pangju-wh-100"
        @ready="handleViewerReady"
        @error="handleViewerError"
        @password-required="handleCompressionPasswordRequired"
      >
        <template #default="compressionFile">
          <slot
            name="compression-file"
            :extension="compressionFile?.extension"
            :file="compressionFile?.file"
            :original-name="compressionFile?.originalName"
            :mime-type="compressionFile?.mimeType"
            :file-encoding="compressionFile?.fileEncoding"
          >
          </slot>
        </template>
      </compression-viewer>
      <text-viewer
        v-else-if="isText"
        v-bind="textViewerOptions"
        class="pangju-wh-100"
        :source="textSource"
        @ready="handleViewerReady"
        @error="handleViewerError"
      />
      <slot
        v-else-if="enableUnknown && !isSupported"
        name="unknown"
        :file-info="filePreviewInfo"
      >
        <error-viewer
          class="pangju-wh-100"
          reason="不支持预览该文件"
          status="warning"
          :filename="result?.originalName"
          :url="result?.originalUrl"
          :mime-type="result?.mimeType"
          :extension="result?.extension"
          :file-encoding="result?.fileEncoding"
          @ready="handleViewerReady"
        />
      </slot>
    </div>
  </div>
</template>
