<script lang="ts" setup>
import { computed, ref } from "vue";
import { NSplit, NSpin } from "naive-ui";
import FileList from "@/components/FileList.vue";
import type { FileItem } from "@/types/common.ts";
import FilePreview from "@/components/FilePreview.vue";
import type { FileViewerProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isFunction, isNotNil } from "es-toolkit/predicate";
import { omit } from "es-toolkit/object";

const props = withDefaults(defineProps<FileViewerProps>(), {
  minSplitSize: 0.1,
  maxSplitSize: 0.9,
  defaultSplitSize: 0.8,
  showLoading: true,
  previewLoadingText: "正在渲染文件...",
  moduleLoadingText: (category: string) => `正在加载${category}预览组件中...`,
  fileTypeDetectLoadingText: "正在解析文件中...",
  loadingText: "正在加载中...",
  loadingSize: "large",
  /* File Preview 属性 */
  enableError: undefined,
  enableXml: undefined,
  enableCompressionPreview: undefined,
  enableCompression: undefined,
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
  matchMode: undefined,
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
  /** 预览内容开始加载 */
  (e: "preview-loading-start"): void;
  /** 预览内容加载结束 */
  (e: "preview-loading-end"): void;
  /** 预览加载出错，`error` 为错误对象，`reason` 为可读错误原因 */
  (e: "error", error: unknown, reason?: string): void;
  /** 预览模块开始按需动态加载，`category` 为文件分类 */
  (e: "module-loading-start", category: string): void;
  /** 预览模块加载完成，`category` 为文件分类 */
  (e: "module-loading-end", category: string): void;
  /** 点击列表项，`file` 为当前文件项 */
  (e: "click-file", file: FileItem): void;
  /** 开始检测文件类型（仅在未手动传入 mimeType 且开启自动嗅探时触发） */
  (e: "file-type-detect-start"): void;
  /** 类型检测完成，`mimeType` 为检测到的 MIME 类型 */
  (e: "file-type-detect-end", mimeType: string): void;
}>();

const previewProps = computed(() =>
  omit(props, [
    "minSplitSize" as never,
    "maxSplitSize" as never,
    "defaultSplitSize" as never,
    "showLoading" as never,
    "filePreviewLoadingText" as never,
    "moduleLoadingText" as never,
    "fileTypeDetectLoadingText" as never,
    "loadingSize" as never,
    /* File List 属性 */
    "data" as never,
    "types" as never,
    "tags" as never,
    "onLoad" as never,
    "noMore" as never,
    "debounce" as never,
    "debounceMs" as never,
    "title" as never,
    "height" as never,
    "showDescriptions" as never,
    "showId" as never,
    "showCover" as never,
    "showTags" as never,
    "showType" as never,
    "showBackTop" as never,
    "showSearch" as never,
    "showTitle" as never,
    "showTypeFilter" as never,
    "showTagFilter" as never,
    "coverHeight" as never,
    "coverObjectFit" as never,
    "coverFallbackSrc" as never,
    "coverFallbackIcon" as never,
    "coverPlaceholderIcon" as never,
    "coverLazy" as never,
    "cardSize" as never,
    "cardHoverable" as never,
    "cardBordered" as never,
    "filter" as never,
    "customDownload" as never,
    "idLabel" as never,
    "emptyDescriptionContent" as never,
    "searchPlaceholder" as never,
  ]),
);

const listProps = computed(() =>
  omit(props, [
    "minSplitSize" as never,
    "maxSplitSize" as never,
    "defaultSplitSize" as never,
    "showLoading" as never,
    "filePreviewLoadingText" as never,
    "moduleLoadingText" as never,
    "fileTypeDetectLoadingText" as never,
    "loadingSize" as never,
    /* File Preview 属性 */
    "enableError" as never,
    "enableXml" as never,
    "enableCompressionPreview" as never,
    "enableImage" as never,
    "enableVideo" as never,
    "enableAudio" as never,
    "enableCompression" as never,
    "enablePdf" as never,
    "enableOffice" as never,
    "enableModel" as never,
    "enableMarkdown" as never,
    "enableText" as never,
    "enableJson" as never,
    "enableDxf" as never,
    "customViewerMatcher" as never,
    "viewerOptions" as never,
    "preloadModules" as never,
    "autoDetectType" as never,
    "detectFileType" as never,
    "matchMode" as never,
  ]),
);

/* 当前加载遮罩文案，随加载阶段切换 */
const loadingText = ref<string>();

/* 当前文件项代际序号，每次切换文件递增，用于丢弃过期结果 */
const fileSeq = ref(0);
/* 当前正在预览的文件项 */
const currentFile = ref<FileItem>();

/* 预览加载代际序号 */
let loadingSeq = -1;
/* 预览内容是否加载中 */
const previewLoading = ref(false);

/* 模块加载代际序号 */
let moduleSeq = -1;
/* 预览模块是否加载中 */
const moduleLoading = ref(false);
/* 当前加载模块所属的文件分类 */
const loadingCategory = ref<string>();

/* 类型识别代际序号 */
let fileTypeSeq = -1;
/* 文件类型识别是否进行中 */
const fileTypeLoading = ref(false);

/* 任一处加载阶段进行中即视为整体加载中 */
const loading = computed(
  () => previewLoading.value || moduleLoading.value || fileTypeLoading.value,
);

function handlePreviewLoadingStart(): void {
  loadingSeq = fileSeq.value;
  previewLoading.value = true;
  loadingText.value = isFunction(props.previewLoadingText)
    ? props.previewLoadingText(currentFile.value as FileItem)
    : props.previewLoadingText;

  emits("preview-loading-start");
}

function handlePreviewLoadingEnd(): void {
  if (loadingSeq !== fileSeq.value) {
    return;
  }
  previewLoading.value = false;

  emits("preview-loading-end");
}

function handlePreviewError(error: unknown, reason?: string): void {
  /* 任一阶段代际属于当前文件即视为当代错误；三者均失配说明是旧代迟到事件 */
  const isCurrent =
    loadingSeq === fileSeq.value ||
    moduleSeq === fileSeq.value ||
    fileTypeSeq === fileSeq.value;
  if (!isCurrent) {
    return;
  }
  previewLoading.value = false;
  moduleLoading.value = false;
  fileTypeLoading.value = false;
  loadingCategory.value = undefined;

  emits("error", error, reason);
}

function handleModuleLoadingStart(category: string) {
  moduleSeq = fileSeq.value;
  moduleLoading.value = true;
  loadingText.value = isFunction(props.moduleLoadingText)
    ? props.moduleLoadingText(category)
    : props.moduleLoadingText;

  emits("module-loading-start", category);
}

function handleModuleLoadingEnd(category: string) {
  if (moduleSeq !== fileSeq.value) {
    return;
  }
  moduleLoading.value = false;
  loadingCategory.value = category;

  emits("module-loading-end", category);
}

function handleFileTypeDetectStart(): void {
  fileTypeSeq = fileSeq.value;
  fileTypeLoading.value = true;
  loadingText.value = isFunction(props.fileTypeDetectLoadingText)
    ? props.fileTypeDetectLoadingText(currentFile.value as FileItem)
    : props.fileTypeDetectLoadingText;

  emits("file-type-detect-start");
}

function handleFileTypeDetectEnd(mimeType: string): void {
  if (fileTypeSeq !== fileSeq.value) {
    return;
  }
  fileTypeLoading.value = false;

  if (isNotNil(currentFile.value)) {
    currentFile.value.mimeType = mimeType;
  }

  emits("file-type-detect-end", mimeType);
}

function changeFile(file: FileItem) {
  fileSeq.value += 1;
  previewLoading.value = false;
  moduleLoading.value = false;
  fileTypeLoading.value = false;
  loadingCategory.value = undefined;

  currentFile.value = file;
  emits("click-file", file);
}

/** 对外暴露：`changeFile` 供父组件通过模板引用切换预览文件项 */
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
          :description="loadingText"
          content-class="pangju-wh-100"
          :show="loading"
        >
          <file-preview
            v-if="currentFile"
            :key="fileSeq"
            v-bind="previewProps"
            :source="currentFile"
            @preview-loading-start="handlePreviewLoadingStart"
            @preview-loading-end="handlePreviewLoadingEnd"
            @error="handlePreviewError"
            @module-loading-start="handleModuleLoadingStart"
            @module-loading-end="handleModuleLoadingEnd"
            @file-type-detect-start="handleFileTypeDetectStart"
            @file-type-detect-end="handleFileTypeDetectEnd"
          />
        </n-spin>
        <slot v-else name="preview" :current-file="currentFile">
          <file-preview
            v-if="currentFile"
            :key="fileSeq"
            v-bind="previewProps"
            :source="currentFile"
            @preview-loading-start="handlePreviewLoadingStart"
            @preview-loading-end="handlePreviewLoadingEnd"
            @error="handlePreviewError"
            @module-loading-start="handleModuleLoadingStart"
            @module-loading-end="handleModuleLoadingEnd"
            @file-type-detect-start="handleFileTypeDetectStart"
            @file-type-detect-end="handleFileTypeDetectEnd"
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
