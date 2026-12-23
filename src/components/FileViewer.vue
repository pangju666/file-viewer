<script lang="ts" setup>
import { computed, ref } from "vue";
import { NSplit, NSpin, NTabPane, NTabs, NEllipsis } from "naive-ui";
import FileList from "@/components/FileList.vue";
import type { FileItem } from "@/types/common.ts";
import FilePreview from "@/components/FilePreview.vue";
import type { FileViewerProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isFunction } from "es-toolkit/predicate";
import { omit } from "es-toolkit/object";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { nanoid } from "nanoid";

type FilePreviewTabPanel = {
  file: FileItem;
  name: string;
  tab: string;
  previewLoading: boolean;
  moduleLoading: boolean;
  fileTypeLoading: boolean;
  loadingText: string | undefined;
};

const props = withDefaults(defineProps<FileViewerProps>(), {
  minSplitSize: 0.1,
  maxSplitSize: 0.9,
  defaultSplitSize: 0.8,
  showLoading: true,
  previewLoadingText: "正在渲染文件...",
  moduleLoadingText: (category: string) => `正在加载${category}预览组件中...`,
  fileTypeDetectLoadingText: "正在解析文件中...",
  loadingSize: "large",
  showTabs: true,
  tabPanelDisplayDirective: "show",
  tabCardMinWidth: 80,
  tabCardMaxWidth: 120,
  tabsPlacement: "top",
  /* File List 属性 */
  data: undefined,
  types: undefined,
  tags: undefined,
  onLoad: undefined,
  noMore: undefined,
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

const filePreviewProps = computed(() =>
  omit(props.previewOptions ?? {}, ["source" as never]),
);

const fileListProps = computed(() =>
  omit(props.listOptions ?? {}, [
    "data" as never,
    "types" as never,
    "onLoad" as never,
    "tags" as never,
    "noMore" as never,
  ]),
);

const panels = ref<FilePreviewTabPanel[]>([]);

const activeName = ref("");

const currentPanel = computed(() => panels.value[0]);

const tabStyle = computed(() => ({
  minWidth: `${props.tabCardMinWidth}px`,
  maxWidth: `${props.tabCardMaxWidth}px`,
}));

function createPanel(file: FileItem): FilePreviewTabPanel {
  return {
    file,
    name: file.id as string,
    tab: isNotBlankString(file?.name)
      ? file.name
      : String(panels.value.length + 1),
    previewLoading: false,
    moduleLoading: false,
    fileTypeLoading: false,
    loadingText: undefined,
  };
}

function isActivePanel(panel: FilePreviewTabPanel): boolean {
  return panels.value.includes(panel);
}

function handlePreviewLoadingStart(
  panel: FilePreviewTabPanel,
  file: FileItem,
): void {
  panel.previewLoading = true;
  panel.loadingText = isFunction(props.previewLoadingText)
    ? props.previewLoadingText(file)
    : props.previewLoadingText;

  emits("preview-loading-start");
}

function handlePreviewLoadingEnd(panel: FilePreviewTabPanel): void {
  if (!isActivePanel(panel)) {
    return;
  }
  panel.previewLoading = false;

  emits("preview-loading-end");
}

function handlePreviewError(
  panel: FilePreviewTabPanel,
  error: unknown,
  reason?: string,
): void {
  if (!isActivePanel(panel)) {
    return;
  }
  panel.previewLoading = false;
  panel.moduleLoading = false;
  panel.fileTypeLoading = false;
  panel.loadingText = undefined;

  emits("error", error, reason);
}

function handleModuleLoadingStart(
  panel: FilePreviewTabPanel,
  category: string,
): void {
  panel.moduleLoading = true;
  panel.loadingText = isFunction(props.moduleLoadingText)
    ? props.moduleLoadingText(category)
    : props.moduleLoadingText;

  emits("module-loading-start", category);
}

function handleModuleLoadingEnd(
  panel: FilePreviewTabPanel,
  category: string,
): void {
  if (!isActivePanel(panel)) {
    return;
  }
  panel.moduleLoading = false;

  emits("module-loading-end", category);
}

function handleFileTypeDetectStart(
  panel: FilePreviewTabPanel,
  file: FileItem,
): void {
  panel.fileTypeLoading = true;
  panel.loadingText = isFunction(props.fileTypeDetectLoadingText)
    ? props.fileTypeDetectLoadingText(file)
    : props.fileTypeDetectLoadingText;

  emits("file-type-detect-start");
}

function handleFileTypeDetectEnd(
  panel: FilePreviewTabPanel,
  mimeType: string,
  file: FileItem,
): void {
  if (!isActivePanel(panel)) {
    return;
  }
  panel.fileTypeLoading = false;

  file.mimeType = mimeType;

  emits("file-type-detect-end", mimeType);
}

function changeFile(file: FileItem): void {
  if (!isNotBlankString(file?.id)) {
    file.id = nanoid();
  }

  if (props.showTabs) {
    activeName.value = file.id as string;
    if (panels.value.some((panel) => panel.name === file.id)) {
      return;
    }
    panels.value.push(createPanel(file));
  } else {
    panels.value = [createPanel(file)];
  }

  emits("click-file", file);
}

function handleTabClose(name: string): void {
  const index = panels.value.findIndex((panel) => panel.name === name);
  if (index < 0) {
    return;
  }
  panels.value.splice(index, 1);
  if (activeName.value === name) {
    const next = panels.value[index] ?? panels.value[panels.value.length - 1];
    activeName.value = next ? next.name : "";
  }
}

/**
 * 对外暴露：供父组件通过模板引用切换预览文件项
 *
 * @param file 待预览的文件项
 */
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
        <n-tabs
          v-if="showTabs"
          v-model:value="activeName"
          type="card"
          closable
          :tab-style="tabStyle"
          class="pangju-wh-100"
          :placement="tabsPlacement"
          @close="handleTabClose"
        >
          <n-tab-pane
            v-for="panel in panels"
            :key="`panel-${panel.name}`"
            :name="panel.name"
            :display-directive="tabPanelDisplayDirective"
          >
            <template #tab>
              <n-ellipsis>{{ panel.tab }}</n-ellipsis>
            </template>
            <template #default>
              <n-spin
                v-if="showLoading"
                :size="loadingSize"
                class="pangju-wh-100"
                :description="panel.loadingText"
                content-class="pangju-wh-100"
                :show="
                  panel.previewLoading ||
                  panel.moduleLoading ||
                  panel.fileTypeLoading
                "
              >
                <file-preview
                  :key="panel.name"
                  v-bind="filePreviewProps"
                  :source="panel.file"
                  @preview-loading-start="
                    handlePreviewLoadingStart(panel, panel.file)
                  "
                  @preview-loading-end="handlePreviewLoadingEnd(panel)"
                  @error="
                    (error, reason) => handlePreviewError(panel, error, reason)
                  "
                  @module-loading-start="
                    (category) => handleModuleLoadingStart(panel, category)
                  "
                  @module-loading-end="
                    (category) => handleModuleLoadingEnd(panel, category)
                  "
                  @file-type-detect-start="
                    handleFileTypeDetectStart(panel, panel.file)
                  "
                  @file-type-detect-end="
                    handleFileTypeDetectEnd(panel, $event, panel.file)
                  "
                />
              </n-spin>
              <slot v-else name="preview" :file="panel.file">
                <file-preview
                  :key="panel.name"
                  v-bind="filePreviewProps"
                  :source="panel.file"
                  @preview-loading-start="
                    handlePreviewLoadingStart(panel, panel.file)
                  "
                  @preview-loading-end="handlePreviewLoadingEnd(panel)"
                  @error="
                    (error, reason) => handlePreviewError(panel, error, reason)
                  "
                  @module-loading-start="
                    (category) => handleModuleLoadingStart(panel, category)
                  "
                  @module-loading-end="
                    (category) => handleModuleLoadingEnd(panel, category)
                  "
                  @file-type-detect-start="
                    handleFileTypeDetectStart(panel, panel.file)
                  "
                  @file-type-detect-end="
                    handleFileTypeDetectEnd(panel, $event, panel.file)
                  "
                />
              </slot>
            </template>
          </n-tab-pane>
        </n-tabs>
        <div v-else class="pangju-wh-100">
          <n-spin
            v-if="showLoading"
            :size="loadingSize"
            class="pangju-wh-100"
            :description="currentPanel?.loadingText"
            content-class="pangju-wh-100"
            :show="
              currentPanel?.previewLoading ||
              currentPanel?.moduleLoading ||
              currentPanel?.fileTypeLoading
            "
          >
            <file-preview
              v-if="currentPanel"
              :key="currentPanel.name"
              v-bind="filePreviewProps"
              :source="currentPanel.file"
              @preview-loading-start="
                handlePreviewLoadingStart(currentPanel!, currentPanel.file)
              "
              @preview-loading-end="handlePreviewLoadingEnd(currentPanel!)"
              @error="
                (error, reason) =>
                  handlePreviewError(currentPanel!, error, reason)
              "
              @module-loading-start="
                (category) => handleModuleLoadingStart(currentPanel!, category)
              "
              @module-loading-end="
                (category) => handleModuleLoadingEnd(currentPanel!, category)
              "
              @file-type-detect-start="
                handleFileTypeDetectStart(currentPanel!, currentPanel.file)
              "
              @file-type-detect-end="
                handleFileTypeDetectEnd(
                  currentPanel!,
                  $event,
                  currentPanel.file,
                )
              "
            />
          </n-spin>
          <slot v-else name="preview" :file="currentPanel?.file">
            <file-preview
              v-if="currentPanel"
              :key="currentPanel.name"
              v-bind="filePreviewProps"
              :source="currentPanel.file"
              @preview-loading-start="
                handlePreviewLoadingStart(currentPanel!, currentPanel.file)
              "
              @preview-loading-end="handlePreviewLoadingEnd(currentPanel!)"
              @error="
                (error, reason) =>
                  handlePreviewError(currentPanel!, error, reason)
              "
              @module-loading-start="
                (category) => handleModuleLoadingStart(currentPanel!, category)
              "
              @module-loading-end="
                (category) => handleModuleLoadingEnd(currentPanel!, category)
              "
              @file-type-detect-start="
                handleFileTypeDetectStart(currentPanel!, currentPanel.file)
              "
              @file-type-detect-end="
                handleFileTypeDetectEnd(
                  currentPanel!,
                  $event,
                  currentPanel.file,
                )
              "
            />
          </slot>
        </div>
      </template>
      <template #2>
        <slot name="list">
          <file-list
            v-bind="fileListProps"
            :data="data"
            :types="types"
            :tags="tags"
            :on-load="onLoad"
            :no-more="noMore"
            @click-file="changeFile"
          />
        </slot>
      </template>
    </n-split>
  </div>
</template>
