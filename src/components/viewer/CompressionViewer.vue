<script setup lang="ts">
import {
  NButton,
  NEllipsis,
  NScrollbar,
  NIcon,
  NSpin,
  NTree,
  type TreeOption,
} from "naive-ui";
import type { CompressionViewerProps } from "@/types/options.ts";
import { computed, h, ref } from "vue";
import { getExtensionByMimeType, isEmptyBinarySource } from "@/utils/utils.ts";
import type { Archive } from "libarchive.js";
import type {
  CompressionArchiveTreeOption,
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
  isArrayBuffer,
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
  filenameNanoid,
  LIBARCHIVE_CN_CDN_WORKER_URL,
  SUPPORTED_COMPRESSION_EXTENSIONS,
  SUPPORTED_COMPRESSION_MIME_TYPES,
} from "@/utils/constants.ts";
import { downloadBlob, readResponseBytes } from "@pangju666/utils/dom";

const props = withDefaults(defineProps<CompressionViewerProps>(), {
  indent: undefined,
  defaultExpandAll: true,
  accordion: false,
  showLine: false,
  showLoading: true,
  virtualScroll: false,
  loadingSize: "large",
  fileLoader: undefined,
  showDownload: true,
  autoDetectType: true,
  detectFileType: undefined,
  customDownload: undefined,
  labelMaxWidth: 240,
  ellipsis: true,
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
    workerUrl: LIBARCHIVE_CN_CDN_WORKER_URL,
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
   * `loadingProgress` 为进度百分比（0~100），除 `fetch` 外的阶段拿不到分段进度，以 `0` 开始、`100` 结束。
   */
  (
    e: "progress",
    phase: "fetch" | "parse" | "extract" | "build",
    loadingProgress: number,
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
  CompressionViewerSource | Blob | File | ArrayBuffer | string,
  File
>({
  source: () => props.source,
  isEmptySource: isEmptyBinarySource,
  onEmptySource: () => {
    if (isCurrent()) {
      isReady.value = true;

      emits("empty-source");
    }
  },
  onReset: () => {
    isReady.value = false;
    loadingText.value = "";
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
    if (isNotNil(ArchiveClass) || isCurrent()) {
      return await loadSource(source, signal, isCurrent);
    }
    return Promise.reject();
  },
  onReady: async (result, source, isCurrent) => {
    if (!isCurrent()) {
      return Promise.reject();
    }

    if (!SUPPORTED_COMPRESSION_MIME_TYPES.includes(result.type)) {
      const extension = getExtensionSync(result?.name);
      if (!SUPPORTED_COMPRESSION_EXTENSIONS.includes(extension ?? "")) {
        if (isCurrent()) {
          emits("unsupported-type");
        }
        return Promise.reject();
      }
    }

    // eslint-disable-next-line no-useless-assignment
    let archives: Record<string, unknown> = {};
    if (isCurrent()) {
      reportProgress("extract", 0);

      archives = await extract(
        result,
        isCurrent,
        isPlainObject(source) && "password" in source
          ? source.password
          : undefined,
      );
    } else {
      return Promise.reject();
    }
    if (isCurrent()) {
      reportProgress("extract", 100);
    }

    let treeOptions: CompressionArchiveTreeOption[] = [];
    if (isCurrent()) {
      reportProgress("build", 0);
      await toTreeOption(treeOptions, archives, isCurrent);
    } else {
      return Promise.reject();
    }

    if (isCurrent()) {
      treeData.value = treeOptions;
      isReady.value = true;

      reportProgress("build", 100);

      emits("ready");
    }
  },
  onError: (error) => {
    if (isCurrent()) {
      isReady.value = true;

      emits("error", error);
    }
  },
});

let ArchiveClass: typeof Archive | undefined;

const treeData = ref<CompressionArchiveTreeOption[]>([]);

const currentNode = ref<CompressionArchiveTreeOption>();

const loadingText = ref<string>("");

const isReady = ref<boolean>(false);

const renderLabel = computed(() => {
  if (props.ellipsis || props.virtualScroll) {
    return (info: { option: TreeOption }) =>
      h(
        NEllipsis,
        {
          style: !props.virtualScroll
            ? {
                "max-width": `${props.labelMaxWidth}px`,
              }
            : {},
        },
        info.option.label,
      );
  }
  return undefined;
});

async function extract(
  file: File,
  isCurrent: () => boolean,
  password?: string,
): Promise<Record<string, unknown>> {
  if (isNil(ArchiveClass)) {
    return Promise.reject();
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

    return await reader.extractFiles();
  } catch {
    throw new Error("文件解压失败");
  } finally {
    reader?.close().catch(() => {});
  }
}

async function toTreeOption(
  nodes: CompressionArchiveTreeOption[],
  archives: Record<string, unknown>,
  isCurrent: () => boolean,
) {
  for (let entryName in archives) {
    const archive = archives[entryName];
    let node: CompressionArchiveTreeOption = {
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
      } else if (props.autoDetectType && isCurrent()) {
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

      setNodeSuffix(node);
    } else if (isPlainObject(archive)) {
      node.children = [];

      if (isFunction(props.renderFolderIcon)) {
        node.prefix = () => {
          return props.renderFolderIcon(entryName, !props.defaultExpandAll);
        };
      }

      setNodeSuffix(node);

      if (isCurrent()) {
        await toTreeOption(
          node.children as CompressionArchiveTreeOption[],
          archive,
          isCurrent,
        );
      }
    }

    nodes.push(node);
  }
}

function setNodeSuffix(option: CompressionArchiveTreeOption) {
  if (isFunction(props.renderSuffix)) {
    const suffixVNode = props.renderSuffix(option);
    if (isNotNil(suffixVNode)) {
      option.suffix = () => suffixVNode;
    }
  } else {
    if (props.showDownload) {
      if (option.isLeaf && isFile(option.file)) {
        option.suffix = () =>
          h(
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
                  props.customDownload(option.file as File);
                } else {
                  downloadBlob(option.file as File);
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
    }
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
            (meta.node as CompressionArchiveTreeOption).entryName,
            false,
          );
        };
      }
      break;
    case "collapse":
      if (isFunction(props.renderFolderIcon)) {
        meta.node.prefix = () => {
          return props.renderFolderIcon(
            (meta.node as CompressionArchiveTreeOption).entryName,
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
        currentNode.value = option as CompressionArchiveTreeOption;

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
  source: CompressionViewerSource | Blob | File | ArrayBuffer | string,
  signal: AbortSignal,
  isCurrent: () => boolean,
): Promise<File> {
  let file: File | undefined;

  if (isString(source)) {
    if (isCurrent()) {
      reportProgress("fetch", 0);
    }
    file = await fetchFile(source, undefined, signal);
  } else if (isFile(source)) {
    file = source;
  } else if (isBlob(source) || isArrayBuffer(source)) {
    if (isCurrent()) {
      reportProgress("parse", 0);
    }
    file = await getFile(source);
    if (isCurrent()) {
      reportProgress("parse", 100);
    }
  } else if (isPlainObject(source)) {
    if (isString(source?.source)) {
      if (isCurrent()) {
        reportProgress("fetch", 0);
      }
      file = await fetchFile(source?.source, source?.mimeType, signal);
    } else if (isFile(source?.source)) {
      file = source?.source;
    } else if (isBlob(source?.source) || isArrayBuffer(source?.source)) {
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

async function getFile(
  source: Blob | ArrayBuffer,
  mimeType?: string,
): Promise<File> {
  if (isFunction(props.fileLoader)) {
    const file = await props.fileLoader(source, mimeType, handleFetchProgress);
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
    <n-spin
      v-if="showLoading"
      :size="loadingSize"
      class="pangju-wh-100"
      :description="loadingText"
      content-class="pangju-wh-100"
      :show="loading || !isReady"
    >
      <slot :data="treeData">
        <n-tree
          v-if="virtualScroll"
          class="pangju-wh-100"
          virtual-scroll
          block-line
          expand-on-click
          :data="treeData"
          :show-line="showLine"
          :accordion="accordion"
          :default-expand-all="defaultExpandAll"
          :render-label="renderLabel"
          :node-props="nodeProps"
          :on-update:expanded-keys="updatePrefixWithExpand"
          :indent="indent"
        />
        <n-scrollbar v-else class="pangju-wh-100" x-scrollable>
          <n-tree
            block-line
            expand-on-click
            :data="treeData"
            :show-line="showLine"
            :accordion="accordion"
            :default-expand-all="defaultExpandAll"
            :render-label="renderLabel"
            :node-props="nodeProps"
            :on-update:expanded-keys="updatePrefixWithExpand"
            :indent="indent"
          />
        </n-scrollbar>
      </slot>
    </n-spin>
    <div v-else class="pangju-wh-100">
      <slot :data="treeData">
        <n-tree
          v-if="virtualScroll"
          class="pangju-wh-100"
          virtual-scroll
          block-line
          expand-on-click
          :data="treeData"
          :show-line="showLine"
          :accordion="accordion"
          :default-expand-all="defaultExpandAll"
          :render-label="renderLabel"
          :node-props="nodeProps"
          :on-update:expanded-keys="updatePrefixWithExpand"
          :indent="indent"
        />
        <n-scrollbar v-else class="pangju-wh-100" x-scrollable>
          <n-tree
            block-line
            expand-on-click
            :data="treeData"
            :show-line="showLine"
            :accordion="accordion"
            :default-expand-all="defaultExpandAll"
            :render-label="renderLabel"
            :node-props="nodeProps"
            :on-update:expanded-keys="updatePrefixWithExpand"
            :indent="indent"
          />
        </n-scrollbar>
      </slot>
    </div>
  </div>
</template>
