<script lang="ts" setup>
import { computed, ref } from "vue";
import { NSplit, NSpin } from "naive-ui";
import FileList from "@/components/FileList.vue";
import type { FileItem } from "@/types/common.ts";
import FilePreview from "@/components/FilePreview.vue";
import type { FileViewerProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isNotNil } from "es-toolkit/predicate";
import { omit } from "es-toolkit/object";
import { types } from "node:util";
import { debounce } from "es-toolkit/function";

const props = withDefaults(defineProps<FileViewerProps>(), {
  minSplitSize: 0.1,
  maxSplitSize: 0.9,
  defaultSplitSize: 0.8,
  showLoading: true,
  loadingText: "正在加载中...",
  loadingSize: "large",
  /* File Preview 属性 */
  enableError: undefined,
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
  (e: "file-loading-start"): void;
  /** 预览内容加载结束 */
  (e: "file-loading-end"): void;
  /** 预览加载出错，`error` 为错误对象，`reason` 为可读错误原因 */
  (e: "file-loading-error", error: unknown, reason?: string): void;
  /** 预览模块开始按需动态加载，`moduleName` 为模块标识 */
  (e: "module-loading-start", moduleName: string): void;
  /** 预览模块加载完成，`moduleName` 为模块标识 */
  (e: "module-loading-end", moduleName: string): void;
  /** 点击列表项，`file` 为当前文件项 */
  (e: "click-file", file: FileItem): void;
  /** 文件类型检测完成，`mimeType` 为检测到的 MIME 类型 */
  (e: "file-type-detected", mimeType: string): void;
}>();

const previewProps = computed(() =>
  omit(props, [
    "minSplitSize" as never,
    "maxSplitSize" as never,
    "defaultSplitSize" as never,
    "showLoading" as never,
    "loadingText" as never,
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
    "loadingText" as never,
    "loadingSize" as never,
    /* File Preview 属性 */
    "enableError" as never,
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

  emits("file-loading-start");
}

function handleLoadingEnd(): void {
  if (loadingSeq !== fileSeq.value) {
    return;
  }
  loading.value = false;

  emits("file-loading-end");
}

function handleLoadingError(error: unknown, reason?: string): void {
  if (loadingSeq !== fileSeq.value) {
    return;
  }
  loading.value = false;

  emits("file-loading-error", error, reason);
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
            :source="currentFile"
            @file-loading-start="handleLoadingStart"
            @file-loading-end="handleLoadingEnd"
            @file-loading-error="handleLoadingError"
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
            :source="currentFile"
            @file-loading-start="handleLoadingStart"
            @file-loading-end="handleLoadingEnd"
            @file-loading-error="handleLoadingError"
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
