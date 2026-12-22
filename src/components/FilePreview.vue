<script lang="ts" setup>
import { ref, computed, onUnmounted } from "vue";
import {
  supportedImageMimeTypes,
  supportedModelMimeTypes,
  dxfMimeTypes,
  supportedVideoMimeTypes,
  markdownMimTypes,
  officeMimeTypes,
  pdfMimeType,
  supportedAudioMimeTypes,
  utf8Charset,
  markdownExtensions,
  hlsVideoMimeTypes,
  hlsAudioMimeTypes,
  gltfMimeTypes,
  textExtensions,
  supportedModelExtensions,
  supportedAudioExtensions,
  dxfExtension,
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
  xmlMimeTypes,
  xmlExtensions,
  jsonMimeTypes,
  jsonExtensions,
  dwgMimeTypes,
  dwgExtensions,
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
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import DwgViewer from "@/components/viewer/DwgViewer.vue";

/* 媒体错误码到对应提示文案的映射类型 */
type MediaErrorMessages = {
  /* 网络加载失败 */
  network: string;
  /* 解码失败（文件损坏或格式不支持） */
  decode: string;
  /* 源地址无效或格式不支持 */
  srcNotSupported: string;
};

/* 音频各错误码对应的提示文案 */
const AUDIO_ERROR_MESSAGES: MediaErrorMessages = {
  network: "音频加载失败，请检查网络后重试",
  decode: "音频文件损坏或格式不支持",
  srcNotSupported: "音频地址无效或格式不支持",
};

/* 视频各错误码对应的提示文案 */
const VIDEO_ERROR_MESSAGES: MediaErrorMessages = {
  network: "视频加载失败，请检查网络后重试",
  decode: "视频文件损坏或格式不支持",
  srcNotSupported: "视频地址无效或格式不支持",
};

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
  customViewerMatcher: undefined,
  viewerOptions: undefined,
  preloadModules: true,
  autoDetectType: true,
  detectFileType: undefined,
  matchMode: "mixed",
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

/* 释放仍持有的 Object URL（响应 Blob URL 优先，其次本地 Blob 生成的地址） */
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
  beforeMount: async () => {
    // 预热依赖为 fire-and-forget，不阻塞首屏内容加载
    if (props.preloadModules) {
      preloadModules();
    }
    return true;
  },
  load: async (file, signal, isCurrent) => {
    await loadFile(file, signal, isCurrent);
  },
  onReady: () => {},
  onError: (error) => {
    if (isCurrent()) {
      setError(
        "文件加载失败",
        error instanceof Error ? error : new Error(String(error)),
      );
    }
  },
});

/* 卸载：释放仍持有的 Object URL（在途请求由骨架中断并失效） */
onUnmounted(() => {
  releaseObjectUrl();
});

/* 当前文件类型是否被识别为受支持（模块加载完成后置位） */
const isSupported = ref(false);

/* 识别到的预览模块是否已就绪，控制预览区是否渲染 */
const isModuleReady = ref(false);

/* 可直接用于预览的文件地址（原始 URL 或 Blob URL） */
const fileUrl = ref<string>();

/* 检测到的 MIME 类型 */
const mimeType = ref<string>();

/* 解析出的扩展名（小写、不含点），可能为 `undefined` */
const extension = ref<string | undefined>();

/* 文本类文件的编码（如 `utf-8`、`gbk`） */
const fileEncoding = ref<string>();

/* 远程文件下载后生成的 Blob URL，用于嗅探与回传给子预览器 */
const responseBlobUrl = ref<string>();

/* 是否处于错误态 */
const hasError = ref(false);

/* 可读错误原因（展示在错误视图/插槽） */
const errorReason = ref<string | undefined>(undefined);

/* 原始错误对象，随错误事件与插槽回传 */
const viewerError = ref<unknown>();

/* 是否满足渲染预览区的条件：有地址、有 MIME、模块就绪且无错误 */
const previewFlag = computed(
  () =>
    isNotBlankString(fileUrl.value) &&
    isNotBlankString(mimeType.value) &&
    isModuleReady.value &&
    !hasError.value,
);

/* DXF 图纸来源：响应 Blob URL 优先，回退原始地址，并携带文件编码 */
const dxfSource = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      fileEncoding: fileEncoding.value,
    }) as DxfViewerSource,
);

/* 压缩包来源：远程嗅探走响应 Blob，本地 Blob/Blob URL 透传本体，否则回退地址，并携带密码 */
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

/* 音频来源：HLS 类型附加 `hls` 配置，否则为普通音频地址，附带标题与封面 */
const audioSource = computed(() => {
  if (isMatch(hlsAudioMimeTypes, [], mimeType.value, extension.value)) {
    return {
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      cover: props.source?.cover,
      hls: isPlainObject(props?.source?.hls) ? props?.source?.hls : true,
    } as AudioViewerSource;
  } else {
    return {
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      cover: props.source?.cover,
    } as AudioViewerSource;
  }
});

/* 视频来源：HLS 类型附加 `hls` 配置，否则为普通视频地址，附带标题、封面与字幕 */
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
    } as VideoViewerSource;
  } else {
    return {
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      poster: props.source?.cover,
      subtitles: props.source?.subtitles,
    } as VideoViewerSource;
  }
});

/* 图片来源：地址、标题与全景配置 */
const imageSource = computed(
  () =>
    ({
      url: responseBlobUrl.value ?? fileUrl.value,
      title: props.source?.name,
      sphere: props.source?.sphere === true,
      sphereAdapter: props?.source?.sphereAdapter,
      spherePanorama: props?.source?.spherePanorama,
    }) as ImageViewerSource,
);

/* 文本类（Markdown/JSON/纯文本）来源：本地 Blob 透传本体，否则用响应 Blob URL 或原始地址，附带编码与标题 */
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

/* Office 文档来源：OnlyOffice 模式用响应 Blob URL 并生成文档标识 `key`，
 * 本地模式回退原始地址、不带 `key`。
 */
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

/* DWG 来源：本地 Blob 或 Blob URL 透传本体，否则回退响应 Blob URL / 原始地址 */
const dwgSource = computed(() => {
  if (isBlob(props.source?.source) || fileUrl.value?.startsWith("blob:")) {
    return props.source.source as Blob | string;
  }
  return (responseBlobUrl.value ?? fileUrl.value) as string;
});

/* PDF 来源：OnlyOffice 模式用响应 Blob URL 并生成文档标识 `key`，
 * 本地模式回退原始地址、不带 `key`。
 */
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

/* 3D 模型来源：地址 + 扩展名；`text/*`、`application/*` 这类非模型 MIME 不下传给查看器，
 * 交由扩展名识别模型类型。
 */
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

/* 是否命中音频类型（受 `enableAudio` 开关与模块就绪态约束） */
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

/* 是否命中 XML 类型（受 `enableXml` 开关与模块就绪态约束） */
const isXml = computed(
  () =>
    props.enableXml &&
    isSupported.value &&
    isMatch(xmlMimeTypes, xmlExtensions, mimeType.value, extension.value),
);

/* 是否命中压缩包类型（受 `enableCompression` 开关与模块就绪态约束） */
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

/* 是否命中 DXF 图纸类型（受 `enableDxf` 开关与模块就绪态约束） */
const isDxf = computed(
  () =>
    props.enableDxf &&
    isSupported.value &&
    isMatch(dxfMimeTypes, [dxfExtension], mimeType.value, extension.value),
);

/* 是否命中 DWG 图纸类型（受 `enableDwg` 开关与模块就绪态约束） */
const isDwg = computed(
  () =>
    props.enableDwg &&
    isSupported.value &&
    isMatch(dwgMimeTypes, dwgExtensions, mimeType.value, extension.value),
);

/* 是否命中图片类型（受 `enableImage` 开关与模块就绪态约束） */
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

/* 是否命中 JSON 类型（受 `enableJson` 开关与模块就绪态约束） */
const isJson = computed(
  () =>
    props.enableJson &&
    isSupported.value &&
    isMatch(jsonMimeTypes, jsonExtensions, mimeType.value, extension.value),
);

/* 是否命中 Markdown 类型（受 `enableMarkdown` 开关与模块就绪态约束） */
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

/* 是否命中 Office 文档类型（受 `enableOffice` 开关与模块就绪态约束） */
const isOffice = computed(
  () =>
    props.enableOffice &&
    isSupported.value &&
    isMatch(
      officeMimeTypes,
      supportedOfficeExtensions,
      mimeType.value,
      extension.value,
    ),
);

/* 是否命中 PDF 类型（受 `enablePdf` 开关与模块就绪态约束） */
const isPdf = computed(
  () =>
    props.enablePdf &&
    isSupported.value &&
    isMatch([pdfMimeType], [pdfExtension], mimeType.value, extension.value),
);

/* 是否命中纯文本类型（受 `enableText` 开关与模块就绪态约束） */
const isText = computed(
  () =>
    props.enableText &&
    isSupported.value &&
    isMatch(["text/*"], textExtensions, mimeType.value, extension.value),
);

/* 是否命中视频类型（受 `enableVideo` 开关与模块就绪态约束） */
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

/* 是否命中 3D 模型类型（受 `enableModel` 开关与模块就绪态约束） */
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

/* 是否命中自定义匹配规则：由 `customViewerMatcher` 判定，未配置时为 `false` */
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

/* 压缩包预览器配置（剔除 `source`，由组件内部装配来源） */
const compressionViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.compression ?? {}, ["source" as never]),
  showProgressBar: false,
}));

/* 音频预览器配置（剔除 `source`，由组件内部装配来源） */
const audioViewerOptions = computed(() =>
  omit(props.viewerOptions?.audio ?? {}, ["source" as never]),
);

/* DXF 预览器配置（剔除 `source`，由组件内部装配来源） */
const dxfViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.dxf ?? {}, ["source" as never]),
  showProgressBar: false,
}));

/* DWG 预览器配置（剔除 `source`，由组件内部装配来源） */
const dwgViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.dwg ?? {}, ["source" as never]),
  showProgressBar: false,
}));

/* 图片预览器配置（剔除 `source`，由组件内部装配来源） */
const imageViewerOptions = computed(() =>
  omit(props.viewerOptions?.image ?? {}, ["source" as never]),
);

/* JSON 预览器配置（剔除 `source`，由组件内部装配来源） */
const jsonViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.json ?? {}, ["source" as never]),
  showProgressBar: false,
}));

/* 纯文本预览器配置（剔除 `source`，由组件内部装配来源） */
const textViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.text ?? {}, ["source" as never]),
  showProgressBar: false,
}));

/* Markdown 预览器配置（剔除 `source`，由组件内部装配来源） */
const markdownViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.markdown ?? {}, ["source" as never]),
  showProgressBar: false,
}));

/* 3D 模型预览器配置（剔除 `source`，由组件内部装配来源） */
const modelViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.model ?? {}, ["source" as never]),
  showProgressBar: false,
}));

/* Office 文档预览器配置（剔除 `source`，由组件内部装配来源） */
const officeViewerOptions = computed(() =>
  omit(props.viewerOptions?.office ?? {}, ["source" as never]),
);

/* PDF 预览器配置（剔除 `source`，由组件内部装配来源） */
const pdfViewerOptions = computed(() =>
  omit(props.viewerOptions?.pdf ?? {}, ["source" as never]),
);

/* 视频预览器配置（剔除 `source`，由组件内部装配来源） */
const videoViewerOptions = computed(() =>
  omit(props.viewerOptions?.video ?? {}, ["source" as never]),
);

/* XML 预览器配置（剔除 `source`，由组件内部装配来源） */
const xmlViewerOptions = computed(() => ({
  ...omit(props.viewerOptions?.xml ?? {}, ["source" as never]),
  showProgressBar: false,
}));

/* 递归内嵌预览时透传给内层 `FilePreview` 的属性（剔除外层 `source`，由压缩条目装配） */
const compressionViewerPreviewProps = computed(() =>
  omit(props ?? {}, ["source" as never]),
);

/* 子预览器就绪：透传 `preview-loading-end` 事件 */
function handleViewerReady() {
  emits("preview-loading-end");
}

/* 置错误态并向外抛出 `error` 事件，`reason` 为可读原因，`error` 为原始错误 */
function setError(reason?: string, error?: unknown) {
  errorReason.value = reason;
  viewerError.value = error;
  hasError.value = true;

  emits("error", viewerError.value, errorReason.value);
}

/* 通用预览器错误：响应错误对象取下载失败文案，原生 Error 取加载失败文案 */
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

/* 图片预览器错误回调 */
function handleImageViewerError() {
  setError("图片加载失败");
}

/* 3D 模型预览器错误回调，`message` 作为错误载荷透传 */
function handleModelViewerError(error?: unknown, message?: string) {
  setError("3D 模型加载失败", message);
}

/* 按原生媒体错误码映射到对应提示文案（网络/解码/源不支持） */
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

/* 音频预览器错误回调，套用音频错误文案 */
function handleAudioViewerError(error: MediaError) {
  handleMediaViewerError(error, AUDIO_ERROR_MESSAGES);
}

/* 视频预览器错误回调，套用视频错误文案 */
function handleVideoViewerError(error: MediaError) {
  handleMediaViewerError(error, VIDEO_ERROR_MESSAGES);
}

/* Office/PDF 文档预览器错误回调，直接透传其给出的错误描述 */
function handleDocumentViewerError(errorDescription?: string) {
  setError(errorDescription, undefined);
}

/*
 * 解析来源：规整地址/Blob → 取或嗅探 MIME 与扩展名、编码 → 按需加载对应预览模块。
 * 失败时置错误态并抛出 `error` 事件；切源/卸载导致的中断不冒泡。
 */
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

/*
 * 按 MIME/扩展名识别类型并按需动态加载对应预览依赖；
 * 命中并加载成功置 `isSupported=true`，未命中或必需依赖加载失败置 `false`。
 */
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
  if (
    isMatch(officeMimeTypes, supportedOfficeExtensions, mimeType, extension) &&
    props.enableOffice
  ) {
    if (props.viewerOptions?.office?.mode === "onlyOffice") {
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
    isMatch([pdfMimeType], [pdfExtension], mimeType, extension) &&
    props.enablePdf
  ) {
    if (props.viewerOptions?.pdf?.mode === "onlyOffice") {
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
    isMatch(dwgMimeTypes, dwgExtensions, mimeType, extension) &&
    props.enableCompression
  ) {
    emits("module-loading-start", "DWG");

    try {
      await import("@mlightcad/libredwg-web");

      setSupported(true);
      emits("module-loading-end", "DWG");
    } catch (e) {
      setSupported(false);
      emits("module-loading-end", "DWG");

      console.error("@mlightcad/libredwg-web 模块加载失败", e);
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
    isMatch(dxfMimeTypes, [dxfExtension], mimeType, extension) &&
    props.enableDxf
  ) {
    emits("module-loading-start", "矢量图");

    try {
      await import("three");
    } catch (e) {
      console.warn("three 模块加载失败", e);
    }

    try {
      await import("dxf-viewer");

      setSupported(true);
      emits("module-loading-end", "矢量图");
    } catch (e) {
      setSupported(false);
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
    } catch (e) {
      console.warn("viewerjs 模块加载失败", e);
    } finally {
      setSupported(true);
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
    } catch (e) {
      console.warn("@videojs/html 模块加载失败", e);
    } finally {
      setSupported(true);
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
    } catch (e) {
      console.warn("@videojs/html 模块加载失败", e);
    } finally {
      setSupported(true);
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
      setSupported(false);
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
          await import("@babylonjs/lite");
        } catch (e2) {
          setSupported(false);
          emits("module-loading-end", "3D模型");

          console.error("@babylonjs/lite 模块加载失败", e2);
          return;
        }
      } else {
        setSupported(false);
        emits("module-loading-end", "3D模型");

        console.error("@babylonjs/core + @babylonjs/loaders 模块加载失败", e);
        return;
      }
    }

    setSupported(true);
    emits("module-loading-end", "3D模型");
  } else {
    setSupported(false);
  }
}

/* 挂载时按各 `enable*` 开关预热对应的第三方预览依赖（fire-and-forget，不阻塞首屏） */
function preloadModules() {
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

  if (props.enableDxf) {
    import("three");
    import("dxf-viewer");
  }

  if (props.enableImage) {
    import("viewerjs");
    import("viewerjs/dist/viewer.css");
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
    import("@babylonjs/viewer");
    import("@babylonjs/core");
    import("@babylonjs/loaders");
    import("@babylonjs/lite");
  }
}

/*
 * 解析文件扩展名（小写、不含点）。
 * 顺序：MIME 映射表 → `originalName` 后缀 → `name` 后缀 → 来源（File 对象名 / 地址字符串）后缀；
 * `text/*` 不参与 MIME 扩展名映射。全部缺失时返回 `undefined`。
 */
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

/* 解析文本文件编码：优先取 `file.encoding`，其次由 MIME 类型字符集推断，均缺失时回退 UTF-8。 */
function parseFileEncoding(mimeType: string | undefined, file: FileItem) {
  if (isNotBlankString(file?.encoding)) {
    return file?.encoding;
  } else if (!isNotBlankString(mimeType)) {
    return utf8Charset;
  } else {
    return getMimeTypeCharsetSync(mimeType);
  }
}

/*
 * 按当前 `matchMode` 判断 MIME 类型 / 扩展名是否命中内置清单。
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

/* 内嵌压缩包内层预览：转发开始加载事件 */
function handleCompressionPreviewLoadingStart(): void {
  emits("preview-loading-start");
}

/* 内嵌压缩包内层预览：转发加载结束事件 */
function handleCompressionPreviewLoadingEnd(): void {
  emits("preview-loading-end");
}

/* 内嵌压缩包内层预览：转发加载错误事件 */
function handleCompressionPreviewError(error: unknown, reason?: string): void {
  emits("error", error, reason);
}

/* 内嵌压缩包内层预览：转发模块开始加载事件 */
function handleCompressionPreviewModuleLoadingStart(category: string) {
  emits("module-loading-start", category);
}

/* 内嵌压缩包内层预览：转发模块加载结束事件 */
function handleCompressionPreviewModuleLoadingEnd(category: string) {
  emits("module-loading-end", category);
}

function handleCompressionPreviewFileTypeDetectStart() {
  emits("file-type-detect-start");
}

function handleCompressionPreviewFileTypeDetectEnd(mimeType: string) {
  emits("file-type-detect-end", mimeType);
}

/* 压缩包需要密码：置错误态并提示未设置密码 */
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
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
          @password-required="handleCompressionPasswordRequired"
        >
          <template #preview="compressionFile">
            <slot
              v-if="enableCompressionPreview"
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
