<script setup lang="ts">
import {
  NIcon,
  NInput,
  NScrollbar,
  NSpin,
  NSplit,
  NButton,
  NTree,
  NEllipsis,
  type TreeOption,
} from "naive-ui";
import type { CompressionViewerProps } from "@/types/options.ts";
import { computed, h, ref, type VNodeChild, watch } from "vue";
import { getExtensionByMimeType } from "@/utils/utils.ts";
import type { Archive } from "libarchive.js";
import type {
  CompressionFileTreeOption,
  CompressionViewerSource,
  FetchResponseError,
  ProgressCallback,
} from "@/types/common.ts";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import { isFiniteNumber, isNotBlankString } from "@pangju666/utils/predicate";
import {
  isBlob,
  isFile,
  isFunction,
  isNil,
  isNotNil,
  isPlainObject,
  isString,
} from "es-toolkit/predicate";
import {
  detectFileType,
  getExtensionSync,
  getMimeType,
  getMimeTypeCharsetSync,
  OCTET_STREAM_MIME_TYPE,
} from "@pangju666/utils/file";
import { nanoid } from "nanoid";
import {
  DownloadOutline,
  FileTrayFullOutline,
  Folder,
  FolderOpenOutline,
} from "@vicons/ionicons5";
import "@/assets/css/pangju.css";
import type { ArchiveReader } from "libarchive.js/dist/build/compiled/archive-reader";
import {
  SUPPORTED_COMPRESSION_EXTENSIONS,
  SUPPORTED_COMPRESSION_MIME_TYPES,
} from "@/utils/constants.ts";
import { downloadBlob, readResponseBytes } from "@pangju666/utils/dom";
import { filenameNanoid } from "@/utils/constants.ts";

type RenderSwitcherIcon = (props: {
  option: TreeOption;
  expanded: boolean;
  selected: boolean;
}) => VNodeChild;

type RenderSuffix = (info: {
  option: TreeOption;
  checked: boolean;
  selected: boolean;
}) => VNodeChild;

const props = withDefaults(defineProps<CompressionViewerProps>(), {
  minSplitSize: 0.1,
  maxSplitSize: 0.9,
  defaultSplitSize: 0.2,
  treeIndent: undefined,
  defaultExpandAll: true,
  renderSwitcherIcon: undefined,
  accordion: false,
  showLine: false,
  showPreview: false,
  showLoading: true,
  loadingSize: "large",
  searchInputSize: "small",
  fileLoader: undefined,
  showIrrelevantNodes: false,
  showSearch: true,
  showDownload: true,
  autoDetectType: true,
  detectFileType: undefined,
  customDownload: undefined,
  renderFolderIcon: (entryName: string, isCollapse: boolean) =>
    h(NIcon, null, {
      default: () => h(isCollapse ? Folder : FolderOpenOutline),
    }),
  renderFileIcon: () =>
    h(NIcon, null, {
      default: () => h(FileTrayFullOutline),
    }),
  renderSuffix: undefined,
  archiveOptions: () => ({
    workerUrl: "libarchive.js/dist/worker-bundle.js",
  }),
});

const emits = defineEmits<{
  /** 压缩包解析完成、文件树渲染就绪 */
  (e: "ready"): void;
  /**
   * 解析或加载出错。`error` 为原始异常，或 HTTP 响应错误（`FetchResponseError`，含状态码与响应文本）。
   * 因切源/卸载被中断的请求不会触发本事件。
   */
  (e: "error", error: Error | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 文件类型不被当前预览方式支持 */
  (e: "unsupported-type"): void;
  /** 压缩包已加密，但未提供可用密码（或来源为纯地址/Blob 无法携带密码），需要外部输入密码 */
  (e: "password-required"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
  /**
   * 解析进度。`phase` 为当前阶段（`fetch` 读取压缩文件 / `parse` 解析文件类型 / `extract` 解压 / `build` 构建文件树）；
   * `progressPercentage` 为进度百分比（0~100），除 `fetch` 外的阶段拿不到分段进度，以 `0` 开始、`100` 结束。
   */
  (
    e: "progress",
    phase: "fetch" | "parse" | "extract" | "build",
    progressPercentage?: number,
  ): void;
  /**
   * 点击文件节点触发，依次回传文件对象、MIME 类型、扩展名与文件编码。
   * 供默认插槽或外部预览使用。
   */
  (
    e: "click-file",
    file: File,
    mimeType?: string,
    extension?: string,
    fileEncoding?: string,
  ): void;
}>();

const { isCurrent, loading } = useSourceLoader<
  CompressionViewerSource | Blob | File | string,
  Record<string, unknown>
>({
  source: () => props.source,
  isEmptySource: (source) => {
    if (isFile(source) || isBlob(source)) {
      return false;
    }
    if (isPlainObject(source)) {
      return !isNotBlankString(source?.source) && !isBlob(source?.source);
    }
    return !isNotBlankString(source);
  },
  onEmptySource: () => {
    if (isCurrent()) {
      emits("empty-source");
    }
  },
  onReset: () => {
    loadingText.value = "";
    pattern.value = "";
    currentNode.value = undefined;
    treeData.value = [];
  },
  onMounted: async () => {
    try {
      const Archive = (await import("libarchive.js")).Archive;
      Archive.init(props.archiveOptions);
      ArchiveClass = Archive;
      return true;
    } catch (e) {
      emits("module-load-failed", "libarchive.js", e);
      return false;
    }
  },
  load: async (source, signal, isCurrent) => {
    if (isNil(ArchiveClass) || !isCurrent()) {
      return Promise.reject();
    }

    const compressionFile = await loadSource(source, signal, isCurrent);
    if (!isCurrent()) {
      return Promise.reject();
    }

    if (!SUPPORTED_COMPRESSION_MIME_TYPES.includes(compressionFile.type)) {
      const extension = getExtensionSync(compressionFile?.name);
      if (!SUPPORTED_COMPRESSION_EXTENSIONS.includes(extension ?? "")) {
        if (isCurrent()) {
          emits("unsupported-type");
        }
        return Promise.reject();
      }
    }

    if (!isCurrent()) {
      return Promise.reject();
    }

    return await extract(
      compressionFile,
      !isBlob(source) && !isString(source) && isPlainObject(source)
        ? source?.password
        : undefined,
    );
  },
  onReady: async (archives) => {
    if (isCurrent()) {
      reportProgress("build", 0);
      const result = await toTree(archives);

      if (isCurrent()) {
        treeData.value = result;
        reportProgress("build", 100);
        emits("ready");
      }
    }
  },
  onError: (error) => {
    if (isCurrent()) {
      emits("error", error);
    }
  },
});

let ArchiveClass: typeof Archive | undefined;

const treeData = ref<CompressionFileTreeOption[]>([]);

const currentNode = ref<CompressionFileTreeOption>();

const loadingText = ref<string>("");

const pattern = ref("");

watch(
  () => props.showSearch,
  (val) => {
    if (!val) {
      pattern.value = "";
    }
  },
);

const defaultRenderSuffix = ({ option }: { option: TreeOption }) => {
  const node = option as CompressionFileTreeOption;
  if (node.isLeaf && isFile(node.file)) {
    return h(
      NButton,
      {
        text: true,
        style: {
          fontSize: "24px",
          margin: "0 8px",
        },
        onClick: (event: Event) => {
          event?.stopPropagation();

          if (isFunction(props.customDownload)) {
            props.customDownload(node.file as File);
          } else {
            downloadBlob(node.file as File);
          }
        },
      },
      {
        default: () =>
          h(NIcon, {
            component: DownloadOutline,
          }),
      },
    );
  }
  return undefined;
};

const treeRenderSuffix = computed(() =>
  isFunction(props.renderSuffix)
    ? props.renderSuffix
    : props.showDownload
      ? defaultRenderSuffix
      : undefined,
);

async function extract(
  file: File,
  password?: string,
): Promise<Record<string, unknown>> {
  if (isNil(ArchiveClass)) {
    return Promise.reject();
  }

  if (isCurrent()) {
    reportProgress("extract", 0);
  }

  let reader: ArchiveReader | undefined;
  try {
    reader = await ArchiveClass.open(file);

    if (!isCurrent()) {
      return Promise.reject();
    }

    if (await reader.hasEncryptedData()) {
      if (isNotBlankString(password)) {
        await reader.usePassword(password);
        if (!isCurrent()) {
          return Promise.reject();
        }
      } else {
        if (isCurrent()) {
          emits("password-required");
        }
        return Promise.reject();
      }
    }

    let result: Record<string, unknown> = await reader.extractFiles();
    if (isCurrent()) {
      reportProgress("extract", 100);
    }
    return result;
  } catch {
    throw new Error("文件解压失败");
  } finally {
    reader?.close().catch(() => {});
  }
}

async function toTree(archives: Record<string, unknown>) {
  const nodes: CompressionFileTreeOption[] = [];
  await setChildren(nodes, archives);
  return nodes;
}

async function setChildren(
  nodes: CompressionFileTreeOption[],
  archives: Record<string, unknown>,
) {
  for (let entryName in archives) {
    const archive = archives[entryName];
    let node: CompressionFileTreeOption = {
      key: nanoid(),
      label: entryName,
      isLeaf: isFile(archive),
      entryName: entryName,
    };
    if (isFile(archive)) {
      node.file = archive;

      const fileType = node.file.type;
      if (isNotBlankString(fileType) && fileType !== OCTET_STREAM_MIME_TYPE) {
        node.mimeType = node.file.type;
        node.extension = getExtensionSync(entryName);
        node.fileEncoding = getMimeTypeCharsetSync(node.mimeType);
      } else if (props.autoDetectType) {
        if (isFunction(props.detectFileType)) {
          const mimeType = await props.detectFileType(node.file);
          node.mimeType = isNotBlankString(mimeType)
            ? mimeType
            : OCTET_STREAM_MIME_TYPE;
          node.extension = getExtensionSync(node.file.name);
        } else {
          const result = await detectFileType(node.file);
          if (isNotNil(result)) {
            node.mimeType = result.mime ?? OCTET_STREAM_MIME_TYPE;
            node.extension = result.ext;
          } else {
            node.mimeType = OCTET_STREAM_MIME_TYPE;
            node.extension = getExtensionSync(node.file.name);
          }
        }

        node.fileEncoding = getMimeTypeCharsetSync(node.mimeType as string);
      }

      if (isFunction(props.renderFileIcon)) {
        node.prefix = () => {
          return props.renderFileIcon(
            entryName,
            archive,
            node.mimeType,
            node.extension,
          );
        };
      }
    } else if (isPlainObject(archive)) {
      node.children = [];

      if (isFunction(props.renderFolderIcon)) {
        node.prefix = () => {
          return props.renderFolderIcon(entryName, !props.defaultExpandAll);
        };
      }
      await setChildren(node.children as CompressionFileTreeOption[], archive);
    }

    nodes.push(node);
  }
}

function updatePrefixWithExpand(
  _keys: Array<string | number>,
  _option: Array<TreeOption | null>,
  meta: {
    node: TreeOption | null;
    action: "expand" | "collapse" | "filter";
  },
) {
  if (!meta.node) {
    return;
  }

  switch (meta.action) {
    case "expand":
      if (isFunction(props.renderFolderIcon)) {
        meta.node.prefix = () => {
          return props.renderFolderIcon(
            (meta.node as CompressionFileTreeOption).entryName,
            false,
          );
        };
      }
      break;
    case "collapse":
      if (isFunction(props.renderFolderIcon)) {
        meta.node.prefix = () => {
          return props.renderFolderIcon(
            (meta.node as CompressionFileTreeOption).entryName,
            true,
          );
        };
      }
      break;
  }
}

function renderTreeLabel(info: {
  option: TreeOption;
  checked: boolean;
  selected: boolean;
}) {
  return h(NEllipsis, info.option.label);
}

function nodeProps({ option }: { option: TreeOption }) {
  return {
    onClick() {
      if (option.isLeaf && !option.disabled) {
        currentNode.value = option as CompressionFileTreeOption;

        if (isNotNil(currentNode.value?.file)) {
          emits(
            "click-file",
            currentNode.value.file,
            currentNode.value?.mimeType,
            currentNode.value?.extension,
            currentNode.value?.fileEncoding,
          );
        }
      }
    },
  };
}

async function loadSource(
  source: CompressionViewerSource | Blob | File | string,
  signal: AbortSignal,
  isCurrent: () => boolean,
): Promise<File> {
  let file: File | undefined;

  if (isNotBlankString(source)) {
    if (isCurrent()) {
      reportProgress("fetch", 0);
    }
    file = await fetchFile(source, undefined, signal);
  } else if (isFile(source)) {
    file = source;
  } else if (isBlob(source)) {
    if (isCurrent()) {
      reportProgress("parse", 0);
    }
    file = await getFile(source);
    if (isCurrent()) {
      reportProgress("parse", 100);
    }
  } else if (isPlainObject(source)) {
    if (isNotBlankString(source?.source)) {
      if (isCurrent()) {
        reportProgress("fetch", 0);
      }
      file = await fetchFile(source?.source, source?.mimeType, signal);
    } else if (isFile(source?.source)) {
      file = source?.source;
    } else if (isBlob(source?.source)) {
      if (isCurrent()) {
        reportProgress("parse", 0);
      }
      file = await getFile(source?.source, source?.mimeType);
      if (isCurrent()) {
        reportProgress("parse", 100);
      }
    }
  }

  if (isNil(file)) {
    return Promise.reject();
  }
  return file;
}

async function getFile(source: Blob | File, mimeType?: string): Promise<File> {
  if (isFile(source)) {
    return source;
  } else {
    if (isFunction(props.fileLoader)) {
      const file = await props.fileLoader(
        source,
        mimeType,
        handleFetchProgress,
      );
      if (isNotNil(file)) {
        return file;
      } else {
        throw new Error("自定义文件加载器未返回有效的 File 实例");
      }
    }

    let fileMimeType;
    let extension;

    if (isNotBlankString(mimeType)) {
      fileMimeType = mimeType;
      extension = getExtensionByMimeType(mimeType);
    } else {
      const result = await detectFileType(source);
      if (isNotNil(result)) {
        fileMimeType = result.mime ?? OCTET_STREAM_MIME_TYPE;
        extension = result.ext;
      } else {
        fileMimeType = OCTET_STREAM_MIME_TYPE;
        extension = "";
      }
    }

    let filename: string;
    if (isNotBlankString(extension)) {
      filename = filenameNanoid() + "." + extension;
    } else {
      filename = filenameNanoid();
    }

    return new File([source], filename, {
      type: fileMimeType,
    });
  }
}

async function fetchFile(
  url: string,
  mimeType?: string,
  signal?: AbortSignal,
): Promise<File> {
  if (isFunction(props.fileLoader)) {
    const file = await props.fileLoader(url, mimeType, handleFetchProgress);
    if (isNotNil(file)) {
      return file;
    } else {
      throw new Error("自定义文件加载器未返回有效的 File 实例");
    }
  }

  const response = await fetch(url, { redirect: "error", signal });
  if (!response.ok) {
    throw { status: response.status, text: await response.text() };
  }

  const bytes = await readResponseBytes(response, handleFetchProgress);
  if (isNil(bytes)) {
    throw { status: response.status, text: "无法读取响应内容" };
  }

  let fileMimeType;
  if (isNotBlankString(mimeType)) {
    fileMimeType = mimeType;
  } else {
    const contentType = response.headers.get("Content-Type");
    if (
      isNotBlankString(contentType) &&
      contentType !== OCTET_STREAM_MIME_TYPE
    ) {
      fileMimeType = contentType;
    }
  }
  if (!isNotBlankString(fileMimeType)) {
    fileMimeType = await getMimeType(bytes);
  }

  const extension = getExtensionByMimeType(fileMimeType);
  if (isNotBlankString(extension)) {
    return new File([bytes], filenameNanoid() + "." + extension, {
      type: fileMimeType,
    });
  }
  return new File([bytes], filenameNanoid(), { type: fileMimeType });
}

function reportProgress(
  phase: "fetch" | "parse" | "extract" | "build",
  progressPercentage: number,
) {
  switch (phase) {
    case "fetch":
      loadingText.value = `正在加载文件 ${progressPercentage}%`;
      emits("progress", "fetch", progressPercentage);
      break;
    case "parse":
      loadingText.value = "正在解析文件类型...";
      emits("progress", "parse", progressPercentage);
      break;
    case "extract":
      loadingText.value = "正在解压文件...";
      emits("progress", "extract", progressPercentage);
      break;
    case "build":
      loadingText.value = "正在构建文件树...";
      emits("progress", "build", progressPercentage);
      break;
  }
}

const handleFetchProgress: ProgressCallback = (processedSize, totalSize) => {
  if (isFiniteNumber(totalSize) && totalSize > 0 && isCurrent()) {
    reportProgress(
      "fetch",
      Math.min(Math.floor((processedSize / totalSize) * 100), 100),
    );
  }
};
</script>

<template>
  <div>
    <n-split
      v-if="showPreview"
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
          <div class="pangju-wh-100 tree-container">
            <n-input
              v-if="showSearch"
              v-model:value="pattern"
              placeholder="请输入文件名称"
              round
              clearable
              :size="searchInputSize"
              class="search-input"
            />
            <n-scrollbar>
              <n-tree
                block-line
                ellipsis
                expand-on-click
                :data="treeData"
                :show-line="showLine"
                :accordion="accordion"
                :render-switcher-icon="renderSwitcherIcon as RenderSwitcherIcon"
                :default-expand-all="defaultExpandAll"
                :node-props="nodeProps"
                :render-label="renderTreeLabel"
                :render-suffix="treeRenderSuffix as RenderSuffix"
                :on-update:expanded-keys="updatePrefixWithExpand"
                :show-irrelevant-nodes="showIrrelevantNodes"
                :pattern="pattern"
                :indent="treeIndent"
              />
            </n-scrollbar>
          </div>
        </n-spin>
        <div v-else class="pangju-wh-100 tree-container">
          <n-input
            v-if="showSearch"
            v-model:value="pattern"
            placeholder="请输入文件名称"
            round
            clearable
            :size="searchInputSize"
            class="search-input"
          />
          <n-scrollbar>
            <n-tree
              block-line
              ellipsis
              expand-on-click
              :data="treeData"
              :show-line="showLine"
              :accordion="accordion"
              :render-switcher-icon="renderSwitcherIcon as RenderSwitcherIcon"
              :default-expand-all="defaultExpandAll"
              :node-props="nodeProps"
              :render-suffix="treeRenderSuffix as RenderSuffix"
              :render-label="renderTreeLabel"
              :on-update:expanded-keys="updatePrefixWithExpand"
              :show-irrelevant-nodes="showIrrelevantNodes"
              :pattern="pattern"
              :indent="treeIndent"
            />
          </n-scrollbar>
        </div>
      </template>
      <template #2>
        <slot
          :extension="currentNode?.extension"
          :file="currentNode?.file"
          :original-name="currentNode?.label"
          :mime-type="currentNode?.mimeType"
          :file-encoding="currentNode?.fileEncoding"
        >
        </slot>
      </template>
    </n-split>
    <div v-else class="pangju-wh-100">
      <n-spin
        v-if="showLoading"
        :size="loadingSize"
        class="pangju-wh-100"
        :description="loadingText"
        content-class="pangju-wh-100"
        :show="loading"
      >
        <div class="pangju-wh-100 tree-container">
          <n-input
            v-if="showSearch"
            v-model:value="pattern"
            placeholder="请输入文件名称"
            :size="searchInputSize"
            round
            clearable
            class="search-input"
          />
          <n-scrollbar>
            <n-tree
              block-line
              ellipsis
              expand-on-click
              :data="treeData"
              :show-line="showLine"
              :accordion="accordion"
              :render-switcher-icon="renderSwitcherIcon as RenderSwitcherIcon"
              :render-label="renderTreeLabel"
              :default-expand-all="defaultExpandAll"
              :node-props="nodeProps"
              :render-suffix="treeRenderSuffix as RenderSuffix"
              :on-update:expanded-keys="updatePrefixWithExpand"
              :show-irrelevant-nodes="showIrrelevantNodes"
              :pattern="pattern"
              :indent="treeIndent"
            />
          </n-scrollbar>
        </div>
      </n-spin>
      <div v-else class="pangju-wh-100 tree-container">
        <n-input
          v-if="showSearch"
          v-model:value="pattern"
          placeholder="请输入文件名称"
          :size="searchInputSize"
          clearable
          round
          class="search-input"
        />
        <n-scrollbar>
          <n-tree
            block-line
            ellipsis
            expand-on-click
            :data="treeData"
            :show-line="showLine"
            :accordion="accordion"
            :render-switcher-icon="renderSwitcherIcon as RenderSwitcherIcon"
            :default-expand-all="defaultExpandAll"
            :render-label="renderTreeLabel"
            :node-props="nodeProps"
            :render-suffix="treeRenderSuffix as RenderSuffix"
            :on-update:expanded-keys="updatePrefixWithExpand"
            :show-irrelevant-nodes="showIrrelevantNodes"
            :pattern="pattern"
            :indent="treeIndent"
          />
        </n-scrollbar>
      </div>
    </div>
  </div>
</template>

<style lang="less" scoped>
.tree-container {
  padding: 8px;
  width: calc(100% - 16px);
  height: calc(100% - 16px);
}

.search-input {
  margin-bottom: 8px;
}
</style>
