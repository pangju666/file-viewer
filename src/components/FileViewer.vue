<script lang="ts" setup>
import { computed, ref } from "vue";
import { NSplit, NSpin } from "naive-ui";
import FileList from "@/components/FileList.vue";
import type { FileItem } from "@/types/file.ts";
import FilePreview from "@/components/FilePreview.vue";
import { isNotBlankString } from "@pangju666/utils/predicate";
import type { FileListProps, FilePreviewProps } from "@/types/options.ts";
import { type AnyWebReadableStream, fileTypeFromStream } from "file-type";
import "@/assets/css/pangju.css";
import { isBlob, isFunction, isPromise } from "es-toolkit/predicate";
import { getMimeType } from "@pangju666/utils";

const props = withDefaults(
  defineProps<
    FileListProps &
      FilePreviewProps & {
        minSplitSize?: number | string;
        maxSplitSize?: number | string;
        defaultSplitSize?: number | string;
        autoDetectType?: boolean;
        detectFileType?: (file: FileItem) => string | Promise<string>;
        showLoading?: boolean;
        loadingText?: string;
        loadingSize?: "small" | "medium" | "large" | number;
      }
  >(),
  {
    minSplitSize: 0.1,
    maxSplitSize: 0.9,
    defaultSplitSize: 0.8,
    autoDetectType: true,
    detectFileType: undefined,
    showLoading: true,
    loadingText: "正在加载中...",
    loadingSize: "large",
    /* File Preview 属性 */
    enableImage: undefined,
    enableVideo: undefined,
    enableAudio: undefined,
    enablePdf: undefined,
    enableOffice: undefined,
    enableModel: undefined,
    enableMarkdown: undefined,
    enableText: undefined,
    enableJson: undefined,
    enableDxf: undefined,
    customViewerMatcher: undefined,
    viewerProps: undefined,
    /* File List 属性 */
    title: undefined,
    data: undefined,
    showDescriptions: undefined,
    showCover: undefined,
    showTags: undefined,
    showType: undefined,
    showBackTop: undefined,
    showSearch: undefined,
    showTitle: undefined,
    showFilter: undefined,
    coverHeight: undefined,
    coverObjectFit: undefined,
    coverLazy: undefined,
    coverFallbackSrc: undefined,
    coverFallbackIcon: undefined,
    coverPlaceholderSrc: undefined,
    coverPlaceholderIcon: undefined,
    cardSize: undefined,
    cardHoverable: undefined,
    cardBordered: undefined,
    types: undefined,
    filter: undefined,
    onLoad: undefined,
    noMore: undefined,
    customDownload: undefined,
  },
);

const emits = defineEmits<{
  (e: "loading-start"): void;
  (e: "loading-end"): void;
  (e: "loading-error"): void;
  (e: "click-file", file: FileItem): void;
}>();

const previewProps = computed(() => {
  const {
    minSplitSize,
    maxSplitSize,
    defaultSplitSize,
    autoDetectType,
    detectFileType,
    showLoading,
    loadingText,
    loadingSize,
    title,
    data,
    showDescriptions,
    showCover,
    showTags,
    showType,
    showBackTop,
    showSearch,
    showTitle,
    showFilter,
    coverHeight,
    coverObjectFit,
    coverLazy,
    coverFallbackSrc,
    coverFallbackIcon,
    coverPlaceholderSrc,
    coverPlaceholderIcon,
    cardSize,
    cardHoverable,
    cardBordered,
    types,
    filter,
    onLoad,
    noMore,
    customDownload,
    ...options
  } = props;
  return options;
});

const listProps = computed(() => {
  const {
    minSplitSize,
    maxSplitSize,
    defaultSplitSize,
    autoDetectType,
    detectFileType,
    showLoading,
    loadingText,
    loadingSize,
    enableImage,
    enableVideo,
    enableAudio,
    enablePdf,
    enableOffice,
    enableModel,
    enableMarkdown,
    enableText,
    enableJson,
    enableDxf,
    customViewerMatcher,
    viewerProps,
    ...options
  } = props;
  return options;
});

const loading = ref(false);
const currentFile = ref<FileItem>();

function handleLoadingStart(): void {
  loading.value = true;
  emits("loading-start");
}

function handleLoadingEnd(): void {
  loading.value = false;
  emits("loading-end");
}

function handleLoadingError(): void {
  loading.value = false;
  emits("loading-error");
}

async function changeFile(file: FileItem) {
  currentFile.value = undefined;

  if (!isNotBlankString(file?.mimeType) && props.autoDetectType) {
    try {
      if (isFunction(props.detectFileType)) {
        const result = props.detectFileType(file);
        file.mimeType = isPromise(result) ? await result : result;
      } else if (isBlob(file?.source)) {
        const mimeType = await getMimeType(file.source);
        file.mimeType = isNotBlankString(mimeType)
          ? mimeType
          : "application/octet-stream";
      } else if (isNotBlankString(file?.source)) {
        const response = await fetch(file.source);
        if (response.ok) {
          const fileType = await fileTypeFromStream(
            response.body as AnyWebReadableStream<Uint8Array>,
          );
          file.mimeType = fileType?.mime ?? "application/octet-stream";
        } else {
          const reason = await response.text();
          console.error(`文件类型检测失败：HTTP ${response.status}`, reason);
        }
      } else {
        console.error("文件来源为空，无法检测 MIME 类型");
      }
    } catch (e) {
      console.error("文件类型检测失败:", e);
    }
  }

  currentFile.value = file;
  emits("click-file", file);
}

defineExpose({
  changeFile,
});
</script>

<template>
  <div>
    <n-split
      direction="horizontal"
      class="pangju-h-100"
      :default-size="defaultSplitSize"
      :max="maxSplitSize"
      :min="minSplitSize"
    >
      <template #1>
        <n-spin
          v-if="showLoading"
          :size="loadingSize"
          class="pangju-wh-100"
          :description="loadingText"
          content-class="pangju-wh-100"
          :show="loading"
        >
          <file-preview
            v-if="currentFile"
            v-bind="previewProps"
            :file="currentFile"
            class="pangju-wh-100"
            @loading-start="handleLoadingStart"
            @loading-end="handleLoadingEnd"
            @loading-error="handleLoadingError"
          />
        </n-spin>
        <slot v-else name="preview" :current-file="currentFile">
          <file-preview
            v-if="currentFile"
            v-bind="previewProps"
            :file="currentFile"
            class="pangju-wh-100"
            @loading-start="handleLoadingStart"
            @loading-end="handleLoadingEnd"
            @loading-error="handleLoadingError"
          />
        </slot>
      </template>
      <template #2>
        <slot name="list">
          <file-list v-bind="listProps" @click-file="changeFile" />
        </slot>
      </template>
    </n-split>
  </div>
</template>
