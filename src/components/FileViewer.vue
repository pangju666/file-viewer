<script lang="ts" setup>
import { computed, ref } from "vue";
import { NSplit, NSpin } from "naive-ui";
import FileList from "@/components/FileList.vue";
import type { FileItem } from "@/types/common.ts";
import FilePreview from "@/components/FilePreview.vue";
import type { FileViewerOptions } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isNotNil } from "es-toolkit/predicate";

const props = withDefaults(defineProps<FileViewerOptions>(), {
  minSplitSize: 0.1,
  maxSplitSize: 0.9,
  defaultSplitSize: 0.8,
  showLoading: true,
  loadingText: "正在加载中...",
  loadingSize: "large",
  /* File Preview 属性 */
  enableError: undefined,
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
  viewerOptions: undefined,
  preloadModules: undefined,
  autoDetectType: undefined,
  detectFileType: undefined,
  /* File List 属性 */
  data: undefined,
  types: undefined,
  tags: undefined,
  onLoad: undefined,
  noMore: undefined,
  debounce: undefined,
  debounceMs: undefined,
  title: undefined,
  height: undefined,
  showDescriptions: undefined,
  showId: undefined,
  showCover: undefined,
  showTags: undefined,
  showType: undefined,
  showBackTop: undefined,
  showSearch: undefined,
  showTitle: undefined,
  showTypeFilter: undefined,
  showTagFilter: undefined,
  coverHeight: undefined,
  coverObjectFit: undefined,
  coverFallbackSrc: undefined,
  coverFallbackIcon: undefined,
  coverPlaceholderIcon: undefined,
  coverLazy: undefined,
  cardSize: undefined,
  cardHoverable: undefined,
  cardBordered: undefined,
  filter: undefined,
  customDownload: undefined,
  idLabel: undefined,
  emptyDescriptionContent: undefined,
  searchPlaceholder: undefined,
});

const emits = defineEmits<{
  (e: "loading-start"): void;
  (e: "loading-end"): void;
  (e: "loading-error", error: unknown, reason?: string): void;
  (e: "module-loading-start", moduleName: string): void;
  (e: "module-loading-end", moduleName: string): void;
  (e: "click-file", file: FileItem): void;
  (e: "file-type-detected", mimeType: string): void;
}>();

const previewProps = computed(() => {
  const {
    minSplitSize,
    maxSplitSize,
    defaultSplitSize,
    showLoading,
    loadingText,
    loadingSize,
    /* File List 属性 */
    data,
    types,
    tags,
    onLoad,
    noMore,
    debounce,
    debounceMs,
    title,
    height,
    showDescriptions,
    showId,
    showCover,
    showTags,
    showType,
    showBackTop,
    showSearch,
    showTitle,
    showTypeFilter,
    showTagFilter,
    coverHeight,
    coverObjectFit,
    coverFallbackSrc,
    coverFallbackIcon,
    coverPlaceholderIcon,
    coverLazy,
    cardSize,
    cardHoverable,
    cardBordered,
    filter,
    customDownload,
    idLabel,
    emptyDescriptionContent,
    searchPlaceholder,
    ...options
  } = props;
  return options;
});

const listProps = computed(() => {
  const {
    minSplitSize,
    maxSplitSize,
    defaultSplitSize,
    showLoading,
    loadingText,
    loadingSize,
    /* File Preview 属性 */
    enableError,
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
    viewerOptions,
    preloadModules,
    autoDetectType,
    detectFileType,
    ...options
  } = props;
  return options;
});

const currentLoadingText = computed(() => {
  if (moduleLoading.value) {
    return `正在载入${loadingModuleName.value}预览组件中...`;
  } else {
    return props.loadingText;
  }
});

const fileSeq = ref(0);
const loading = ref(false);
const currentFile = ref<FileItem>();

let loadingSeq = -1;
const moduleLoading = ref(false);

let moduleSeq = -1;
const loadingModuleName = ref<string>();

function handleLoadingStart(): void {
  loadingSeq = fileSeq.value;
  loading.value = true;

  emits("loading-start");
}

function handleLoadingEnd(): void {
  if (loadingSeq !== fileSeq.value) {
    return;
  }
  loading.value = false;

  emits("loading-end");
}

function handleLoadingError(error: unknown, reason?: string): void {
  if (loadingSeq !== fileSeq.value) {
    return;
  }
  loading.value = false;

  emits("loading-error", error, reason);
}

function handleModuleLoadingStart(moduleName: string) {
  moduleSeq = fileSeq.value;
  moduleLoading.value = true;
  loadingModuleName.value = moduleName;

  emits("module-loading-start", moduleName);
}

function handleModuleLoadingEnd(moduleName: string) {
  if (moduleSeq !== fileSeq.value) {
    return;
  }
  moduleLoading.value = false;
  loadingModuleName.value = moduleName;

  emits("module-loading-end", moduleName);
}

function handleFileTypeDetected(mimeType: string) {
  if (isNotNil(currentFile.value)) {
    currentFile.value.mimeType = mimeType;
  }

  emits("file-type-detected", mimeType);
}

function changeFile(file: FileItem) {
  fileSeq.value += 1;
  loading.value = false;
  moduleLoading.value = false;
  loadingModuleName.value = undefined;

  currentFile.value = file;
  emits("click-file", file);
}

defineExpose({
  changeFile,
});
</script>

<template>
  <div class="pangju-wh-100">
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
          :description="currentLoadingText"
          content-class="pangju-wh-100"
          :show="loading || moduleLoading"
        >
          <file-preview
            v-if="currentFile"
            :key="fileSeq"
            v-bind="previewProps"
            :file="currentFile"
            @loading-start="handleLoadingStart"
            @loading-end="handleLoadingEnd"
            @loading-error="handleLoadingError"
            @module-loading-start="handleModuleLoadingStart"
            @module-loading-end="handleModuleLoadingEnd"
            @file-type-detected="handleFileTypeDetected"
          />
        </n-spin>
        <slot v-else name="preview" :current-file="currentFile">
          <file-preview
            v-if="currentFile"
            :key="fileSeq"
            v-bind="previewProps"
            :file="currentFile"
            @loading-start="handleLoadingStart"
            @loading-end="handleLoadingEnd"
            @loading-error="handleLoadingError"
            @module-loading-start="handleModuleLoadingStart"
            @module-loading-end="handleModuleLoadingEnd"
            @file-type-detected="handleFileTypeDetected"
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
