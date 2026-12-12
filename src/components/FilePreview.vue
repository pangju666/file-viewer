<script lang="ts" setup>
import { ref, watch, computed, onMounted, onUnmounted } from "vue";
import {
  supportedImageMimeTypes,
  supportedModelTypes,
  dxfMimeType,
  supportedVideoMimeTypes,
  markdownMimType,
  supportedOfficeMimeTypes,
  pdfMimeType,
  supportedAudioMimeTypes,
  jsonMimeType,
  utf8Charset,
} from "@/utils/constants.ts";
import type {
  FileItem,
  OnlyOfficeUrl,
  UrlWithFileEncoding,
  UrlWithMimeType,
} from "@/types/file.ts";
import { getMimeType } from "@pangju666/utils";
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
import { isFile, isFunction, isNil, isBlob } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";

const MIME_TYPE_WITH_CHARSET_REGEX = /charset\s*=\s*"?([^"\s;]+)"?/i;

const UNDEFINED_SOURCE_MESSAGE = "未定义文件链接" as const;

const UNDEFINED_MIME_TYPE_MESSAGE = "未定义文件MIME类型" as const;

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
    FilePreviewProps & {
      file: FileItem;
    }
  >(),
  {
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
    viewerProps: undefined,
  },
);

const emits = defineEmits<{
  (e: "loading-start"): void;
  (e: "loading-end"): void;
  (e: "loading-error"): void;
}>();

watch(
  () => props.file,
  (newVal, oldVal) => {
    if (isBlob(oldVal?.source) && isNotBlankString(fileUrl.value)) {
      try {
        URL.revokeObjectURL(fileUrl.value);
      } catch (e) {
        console.warn("释放 Object URL 失败:", e);
      }
    }

    fileUrl.value = undefined;
    mimeType.value = undefined;
    loadFile(newVal);
  },
);

const isBlobSource = ref(false);
const fileUrl = ref<string>();
const mimeType = ref<string>();

const fileEncoding = computed(() => {
  if (!props.file?.mimeType) {
    return utf8Charset;
  }
  const match = props.file.mimeType.match(MIME_TYPE_WITH_CHARSET_REGEX);
  return match ? match[1] : utf8Charset;
});

const filename = computed(() => {
  if (isNotBlankString(props.file?.name)) {
    return props.file?.name;
  } else if (
    isFile(props.file?.source) &&
    isNotBlankString(props.file?.source.name)
  ) {
    return props.file?.source.name;
  }
  return undefined;
});

const previewFlag = computed(
  () =>
    isNotBlankString(fileUrl.value) &&
    isNotBlankString(mimeType.value) &&
    !hasError.value,
);

const fileUrlWithMimeType = computed(
  () =>
    ({
      url: fileUrl.value,
      mimeType: mimeType.value,
    }) as UrlWithMimeType,
);

const fileUrlWithFileEncoding = computed(
  () =>
    ({
      url: fileUrl.value,
      fileEncoding: fileEncoding.value,
    }) as UrlWithFileEncoding,
);

const onlyOfficeUrl = computed(
  () =>
    ({
      url: fileUrl.value,
      mimeType: mimeType.value,
      key: props.file?.id ?? nanoid(),
    }) as OnlyOfficeUrl,
);

const customViewerFlag = computed(() => {
  const matcher = props.customViewerMatcher;

  if (isFunction(matcher)) {
    return matcher(props.file);
  }

  if (Array.isArray(matcher)) {
    return isAnyMimeType(mimeType.value ?? "", matcher);
  }

  return false;
});

const audioViewerProps = computed(() => props.viewerProps?.audio ?? {});

const dxfViewerProps = computed(() => props.viewerProps?.dxf ?? {});

const imageViewerProps = computed(() => props.viewerProps?.image ?? {});

const jsonViewerProps = computed(() => props.viewerProps?.json ?? {});

const textViewerProps = computed(() => props.viewerProps?.text ?? {});

const markdownViewerProps = computed(() => props.viewerProps?.markdown ?? {});

const modelViewerProps = computed(() => props.viewerProps?.model ?? {});

const officeViewerProps = computed(() => props.viewerProps?.office ?? {});

const pdfViewerProps = computed(() => props.viewerProps?.pdf ?? {});

const videoViewerProps = computed(() => props.viewerProps?.video ?? {});

const hasError = ref(false);
const errorReason = ref<string | undefined>(undefined);
const viewerError = ref<unknown>();

function handleViewerReady() {
  emits("loading-end");
}

function setError(reason?: string, error?: unknown) {
  errorReason.value = reason;
  viewerError.value = error;
  hasError.value = true;

  emits("loading-error");
}

function handleViewerError(e?: unknown) {
  errorReason.value = undefined;
  viewerError.value = e;
  hasError.value = true;

  emits("loading-error");
}

function handleMediaViewerError(
  error: MediaError | Error,
  messages: MediaErrorMessages,
) {
  handleViewerError();

  if (!("code" in error) || isNil(error.code)) {
    return;
  }

  switch (error.code) {
    case MediaError.MEDIA_ERR_NETWORK:
      errorReason.value = messages.network;
      break;
    case MediaError.MEDIA_ERR_DECODE:
      errorReason.value = messages.decode;
      break;
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      errorReason.value = messages.srcNotSupported;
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
  handleViewerError();
  errorReason.value = errorDescription;
}

function isMimeType(mimeType: string, expectedMimeType: string): boolean {
  const baseMimeType = mimeType.split(";")[0].trim().toLowerCase();
  const baseExpectedMimeType = expectedMimeType.trim().toLowerCase();

  if (baseMimeType === "" || baseExpectedMimeType === "") {
    return false;
  }

  const [mediaType, subtype] = baseExpectedMimeType.split("/");
  if (subtype === "*") {
    return baseMimeType.startsWith(`${mediaType}/`);
  }

  return baseMimeType === baseExpectedMimeType;
}

function isAnyMimeType(
  mimeType: string,
  expectedMimeTypes: readonly string[],
): boolean {
  return expectedMimeTypes.some((expected) => isMimeType(mimeType, expected));
}

async function loadFile(file: FileItem) {
  hasError.value = false;
  errorReason.value = undefined;
  viewerError.value = undefined;

  if (isNotBlankString(file?.source)) {
    isBlobSource.value = false;
    fileUrl.value = file.source;

    if (!isNotBlankString(file?.mimeType)) {
      hasError.value = true;
      errorReason.value = UNDEFINED_MIME_TYPE_MESSAGE;
      emits("loading-error");
      return;
    }

    mimeType.value = file.mimeType;
    emits("loading-start");
    return;
  }

  if (isBlob(file?.source)) {
    isBlobSource.value = true;

    try {
      fileUrl.value = URL.createObjectURL(file.source);
    } catch (e) {
      viewerError.value = e;
      hasError.value = true;
      errorReason.value = "本地文件读取失败";
      emits("loading-error");
      return;
    }

    try {
      mimeType.value = isNotBlankString(file?.mimeType)
        ? file.mimeType
        : await getMimeType(file.source);
    } catch (e) {
      viewerError.value = e;
      hasError.value = true;
      errorReason.value = "读取文件MIME类型失败";
      emits("loading-error");
      return;
    }

    emits("loading-start");
    return;
  }

  hasError.value = true;
  errorReason.value = UNDEFINED_SOURCE_MESSAGE;
  emits("loading-error");
}

onMounted(() => {
  loadFile(props.file);
});

onUnmounted(() => {
  if (isBlobSource.value && isNotBlankString(fileUrl.value)) {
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
  <div>
    <slot
      v-if="hasError"
      name="error"
      :reason="errorReason"
      :filename="filename"
      :file-url="fileUrl"
      :mime-type="mimeType"
      :file-encoding="fileEncoding"
      :error="viewerError"
    >
      <error-viewer
        class="pangju-wh-100"
        :reason="errorReason"
        :filename="filename"
        :src="fileUrl"
        :mime-type="mimeType"
      />
    </slot>
    <div v-if="previewFlag" class="pangju-wh-100">
      <slot
        v-if="customViewerFlag"
        name="custom"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <unknown-viewer
          class="pangju-wh-100"
          :filename="filename"
          :src="fileUrl"
          :mime-type="mimeType"
          @ready="handleViewerReady"
        />
      </slot>
      <slot
        v-else-if="
          isAnyMimeType(mimeType ?? '', supportedAudioMimeTypes) && enableAudio
        "
        name="audio"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <audio-viewer
          v-bind="audioViewerProps"
          class="pangju-wh-100"
          :src="fileUrl as string"
          :title="filename"
          :cover="file?.cover"
          @ready="handleViewerReady"
          @error="handleAudioViewerError"
        />
      </slot>
      <slot
        v-else-if="
          isAnyMimeType(mimeType ?? '', supportedImageMimeTypes) && enableImage
        "
        name="image"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <image-viewer
          v-bind="imageViewerProps"
          class="pangju-wh-100"
          :src="fileUrl as string"
          :title="filename"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="
          isAnyMimeType(mimeType ?? '', supportedVideoMimeTypes) && enableVideo
        "
        name="video"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <video-viewer
          v-bind="videoViewerProps"
          :src="fileUrl as string"
          :poster="file.cover"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleVideoViewerError"
        />
      </slot>
      <slot
        v-else-if="
          isAnyMimeType(mimeType ?? '', supportedModelTypes) && enableModel
        "
        name="model"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <model-viewer
          v-bind="modelViewerProps"
          :src="fileUrlWithMimeType"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="
          isAnyMimeType(mimeType ?? '', supportedOfficeMimeTypes) &&
          enableOffice
        "
        name="office"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <unknown-viewer
          v-if="isBlobSource"
          class="pangju-wh-100"
          :filename="filename"
          :src="fileUrl"
          :mime-type="mimeType"
          @ready="handleViewerReady"
        />
        <office-viewer
          v-else
          v-bind="officeViewerProps"
          :src="onlyOfficeUrl"
          :title="filename"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleDocumentViewerError"
        />
      </slot>
      <slot
        v-else-if="
          isMimeType(mimeType ?? '', markdownMimType) && enableMarkdown
        "
        name="markdown"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <markdown-viewer
          v-bind="markdownViewerProps"
          :src="fileUrlWithFileEncoding"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="isMimeType(mimeType ?? '', dxfMimeType) && enableDxf"
        name="dxf"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <dxf-viewer
          v-bind="dxfViewerProps"
          :src="fileUrl as string"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="isMimeType(mimeType ?? '', pdfMimeType) && enablePdf"
        name="pdf"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <unknown-viewer
          v-if="isBlobSource"
          class="pangju-wh-100"
          :filename="filename"
          :src="fileUrl"
          :mime-type="mimeType"
          @ready="handleViewerReady"
        />
        <pdf-viewer
          v-else
          v-bind="pdfViewerProps"
          :src="onlyOfficeUrl"
          :title="filename"
          class="pangju-wh-100"
          @ready="handleViewerReady"
          @error="handleDocumentViewerError"
        />
      </slot>
      <slot
        v-else-if="isMimeType(mimeType ?? '', jsonMimeType) && enableJson"
        name="json"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <json-viewer
          v-bind="jsonViewerProps"
          class="pangju-wh-100"
          :src="fileUrlWithFileEncoding"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else-if="isMimeType(mimeType ?? '', 'text/*') && enableText"
        name="text"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <text-viewer
          v-bind="textViewerProps"
          class="pangju-wh-100"
          :src="fileUrlWithFileEncoding"
          @ready="handleViewerReady"
          @error="handleViewerError"
        />
      </slot>
      <slot
        v-else
        name="unknown"
        :filename="filename"
        :file-url="fileUrl"
        :mime-type="mimeType"
        :file-encoding="fileEncoding"
      >
        <unknown-viewer
          class="pangju-wh-100"
          :filename="filename"
          :src="fileUrl"
          :mime-type="mimeType"
          @ready="handleViewerReady"
        />
      </slot>
    </div>
  </div>
</template>
