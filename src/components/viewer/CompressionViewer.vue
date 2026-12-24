<script setup lang="ts">
import {
  NIcon,
  NSplit,
  NTree,
  NScrollbar,
  type TreeOption,
  NSpin,
  NInput,
} from "naive-ui";
import type { CompressionViewerProps } from "@/types/options.ts";
import { computed, h, onUnmounted, ref, type VNodeChild, watch } from "vue";
import {
  getExtensionByMimeType,
  readResponseBytesWithProgress,
} from "@/utils/utils.ts";
import type { Archive } from "libarchive.js";
import type {
  CompressionFileTreeOption,
  CompressionViewerSource,
  FetchResponseError,
  ProgressCallback,
} from "@/types/common.ts";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import {
  isBlob,
  isFile,
  isFunction,
  isNil,
  isNotNil,
  isPlainObject,
  isPromise,
  isString,
} from "es-toolkit/predicate";
import {
  detectFileType,
  getExtensionSync,
  getMimeType,
  getMimeTypeCharsetSync,
  OCTET_STREAM_MIME_TYPE,
} from "@pangju666/utils/file";
import { customAlphabet, nanoid } from "nanoid";
import {
  FileTrayFullOutline,
  Folder,
  FolderOpenOutline,
  DownloadOutline,
} from "@vicons/ionicons5";
import { delay } from "es-toolkit/promise";
import "@/assets/css/pangju.css";
import type { ArchiveReader } from "libarchive.js/dist/build/compiled/archive-reader";
import {
  supportedCompressionExtensions,
  supportedCompressionMimeTypes,
} from "@/utils/constants.ts";
import { downloadFile } from "@pangju666/utils/dom";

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

const filenameNanoid = customAlphabet(
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
);

const props = withDefaults(defineProps<CompressionViewerProps>(), {
  minSplitSize: 0.1,
  maxSplitSize: 0.9,
  defaultSplitSize: 0.8,
  defaultExpandAll: true,
  renderSwitcherIcon: undefined,
  accordion: false,
  showLine: false,
  showPreview: false,
  showLoading: true,
  loadingSize: "large",
  fileLoader: undefined,
  showIrrelevantNodes: false,
  showSearch: true,
  autoDetectType: true,
  detectFileType: undefined,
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
  (e: "error", error?: unknown | FetchResponseError): void;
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
   * 供 `preview` 插槽或外部预览使用。
   */
  (
    e: "click-file",
    file: File,
    mimeType?: string,
    extension?: string,
    fileEncoding?: string,
  ): void;
}>();

const { loading } = useSourceLoader<
  CompressionViewerSource | Blob | File | string,
  boolean
>({
  source: () => props.source,
  isEmptySource: (src) => {
    if (isPlainObject(src)) {
      const source = src as CompressionViewerSource;
      return !isNotBlankString(source?.file) && !isBlob(source?.file);
    }
    return isNil(src) || (isString(src) && !isNotBlankString(src));
  },
  onEmptySource: () => {
    emits("empty-source");
  },
  onReset: () => {
    closeReader();
    loadingText.value = "";
    pattern.value = "";
    treeData.value = [];
  },
  onMounted: async () => {
    try {
      const Archive = (await import("libarchive.js")).Archive;
      Archive.init(props.archiveOptions);
      ArchiveClass = Archive;
      useLibArchive.value = true;
      return true;
    } catch (e) {
      emits("module-load-failed", "libarchive.js", e);
      return false;
    }
  },
  load: async (source, signal, isCurrent) => {
    return await extract(source, signal, isCurrent);
  },
  onReady: (ready) => {
    if (ready) {
      emits("ready");
    }
  },
  onError: (error) => {
    emits("error", error);
  },
});

onUnmounted(() => {
  closeReader();
});

const useLibArchive = ref<boolean>(false);

let ArchiveClass: typeof Archive | undefined;

let reader: ArchiveReader | undefined;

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

const defaultRenderSuffix = ({ option }: { option: TreeOption }) =>
  h(
    NIcon,
    {
      class: "pangju-cursor-pointer",
      onClick: async () => {
        if (option.isLeaf && !option.disabled) {
          const node = option as CompressionFileTreeOption;
          if (isNotNil(node.file)) {
            if (isFunction(props.customDownload)) {
              props.customDownload(node.file);
            } else {
              const downloadUrl = URL.createObjectURL(node.file);
              downloadFile(downloadUrl, node.file.name);
              await delay(1000);
              URL.revokeObjectURL(downloadUrl);
            }
          }
        }
      },
    },
    {
      default: () => h(DownloadOutline),
    },
  );

const treeRenderSuffix = computed(
  () => props.renderSuffix ?? defaultRenderSuffix,
);

async function extract(
  source: CompressionViewerSource | Blob | File | string,
  signal?: AbortSignal,
  isCurrent?: () => boolean,
) {
  if (isNil(ArchiveClass)) {
    return false;
  }

  let currentReader: ArchiveReader | undefined;

  const ensureCurrent = async (): Promise<boolean> => {
    if (isCurrent?.() ?? true) {
      return true;
    }
    if (currentReader) {
      await currentReader.close().catch(() => undefined);
    }
    if (reader === currentReader) {
      reader = undefined;
    }
    return false;
  };

  let compressionFile: File | undefined;

  if (isNotBlankString(source)) {
    reportProgress("fetch", 0);
    compressionFile = await fetchFile(source, undefined, signal);
  } else if (isFile(source)) {
    compressionFile = source;
  } else if (isBlob(source)) {
    reportProgress("parse", 0);
    compressionFile = await getFile(source);
    reportProgress("parse", 100);
  } else if (isPlainObject(source)) {
    if (isNotBlankString(source?.file)) {
      reportProgress("fetch", 0);
      compressionFile = await fetchFile(source?.file, source?.mimeType, signal);
    } else if (isFile(source?.file)) {
      compressionFile = source?.file;
    } else if (isBlob(source?.file)) {
      reportProgress("parse", 0);
      compressionFile = await getFile(source?.file, source?.mimeType);
      reportProgress("parse", 100);
    } else {
      emits("empty-source");
      return false;
    }
  } else {
    emits("empty-source");
    return false;
  }

  if (!(await ensureCurrent())) {
    return false;
  }

  if (!supportedCompressionMimeTypes.includes(compressionFile.type)) {
    const extension = getExtensionSync(compressionFile?.name);
    if (!supportedCompressionExtensions.includes(extension ?? "")) {
      emits("unsupported-type");
      return false;
    }
  }

  let result: Record<string, unknown>;
  try {
    currentReader = await ArchiveClass.open(compressionFile);
    reader = currentReader;

    if (!(await ensureCurrent())) {
      return false;
    }

    if (await currentReader.hasEncryptedData()) {
      if (isBlob(source) || isString(source)) {
        currentReader.close().catch(() => {});
        if (reader === currentReader) {
          reader = undefined;
        }
        emits("password-required");
        return false;
      } else if (isPlainObject(source) && isNotBlankString(source?.password)) {
        await currentReader.usePassword(source.password);
      } else {
        currentReader.close().catch(() => {});
        if (reader === currentReader) {
          reader = undefined;
        }
        emits("password-required");
        return false;
      }
    }

    if (!(await ensureCurrent())) {
      return false;
    }

    reportProgress("extract", 0);
    result = await currentReader.extractFiles();
    if (!(await ensureCurrent())) {
      return false;
    }
    reportProgress("extract", 100);

    currentReader.close().catch(() => {});
    reader = undefined;
  } catch {
    if (currentReader) {
      await currentReader.close().catch(() => undefined);
    }

    throw new Error("文件解压失败");
  }

  reportProgress("build", 0);
  const tree = await toTree(result);
  if (!(await ensureCurrent())) {
    return false;
  }
  treeData.value = tree;
  reportProgress("build", 100);
  return true;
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

        node.fileEncoding = getMimeTypeCharsetSync(node.mimeType);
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

async function getFile(source: Blob | File, mimeType?: string): Promise<File> {
  if (isFile(source)) {
    return source;
  } else {
    if (isFunction(props.fileLoader)) {
      const result = props.fileLoader(source, mimeType, handleFetchProgress);
      const file = isPromise(result) ? await result : result;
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
    const result = props.fileLoader(url, mimeType, handleFetchProgress);
    const file = isPromise(result) ? await result : result;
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

  const bytes = await readResponseBytesWithProgress(
    response,
    handleFetchProgress,
  );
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

function closeReader() {
  if (isNotNil(reader)) {
    reader.close().catch(() => {});
    reader = undefined;
  }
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
  if (Number.isFinite(totalSize) && totalSize > 0) {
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
      v-if="showPreview && useLibArchive"
      direction="horizontal"
      class="pangju-h-100"
      :default-size="defaultSplitSize"
      :max="maxSplitSize"
      :min="minSplitSize"
    >
      <template #1>
        <slot name="tree" :tree-data="treeData">
          <n-spin
            v-if="showLoading"
            :size="loadingSize"
            class="pangju-wh-100"
            :description="loadingText"
            content-class="pangju-wh-100"
            :show="loading"
          >
            <div class="pangju-wh-100">
              <n-input
                v-if="showSearch"
                v-model:value="pattern"
                placeholder="请输入文件名称"
              />
              <n-scrollbar>
                <n-tree
                  block-line
                  ellipsis
                  expand-on-click
                  :data="treeData"
                  :show-line="showLine"
                  :accordion="accordion"
                  :render-switcher-icon="
                    renderSwitcherIcon as RenderSwitcherIcon
                  "
                  :default-expand-all="defaultExpandAll"
                  :node-props="nodeProps"
                  :render-suffix="treeRenderSuffix as RenderSuffix"
                  :on-update:expanded-keys="updatePrefixWithExpand"
                  :show-irrelevant-nodes="showIrrelevantNodes"
                  :pattern="pattern"
                />
              </n-scrollbar>
            </div>
          </n-spin>
          <div v-else class="pangju-wh-100">
            <n-input
              v-if="showSearch"
              v-model:value="pattern"
              placeholder="请输入文件名称"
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
                :on-update:expanded-keys="updatePrefixWithExpand"
                :show-irrelevant-nodes="showIrrelevantNodes"
                :pattern="pattern"
              />
            </n-scrollbar>
          </div>
        </slot>
      </template>
      <template #2>
        <slot
          name="preview"
          :extension="currentNode?.extension"
          :file="currentNode?.file"
          :original-name="currentNode?.label"
          :mime-type="currentNode?.mimeType"
          :file-encoding="currentNode?.fileEncoding"
        >
        </slot>
      </template>
    </n-split>
    <slot v-else-if="useLibArchive" name="tree" :tree-data="treeData">
      <n-spin
        v-if="showLoading"
        :size="loadingSize"
        class="pangju-wh-100"
        :description="loadingText"
        content-class="pangju-wh-100"
        :show="loading"
      >
        <div class="pangju-wh-100">
          <n-input
            v-if="showSearch"
            v-model:value="pattern"
            placeholder="请输入文件名称"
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
              :on-update:expanded-keys="updatePrefixWithExpand"
              :show-irrelevant-nodes="showIrrelevantNodes"
              :pattern="pattern"
            />
          </n-scrollbar>
        </div>
      </n-spin>
      <div v-else class="pangju-wh-100">
        <n-input
          v-if="showSearch"
          v-model:value="pattern"
          placeholder="请输入文件名称"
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
            :on-update:expanded-keys="updatePrefixWithExpand"
            :show-irrelevant-nodes="showIrrelevantNodes"
            :pattern="pattern"
          />
        </n-scrollbar>
      </div>
    </slot>
  </div>
</template>
