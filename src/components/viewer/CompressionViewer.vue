<script setup lang="ts">
import {
  NIcon,
  NSplit,
  NTree,
  NScrollbar,
  type TreeOption,
  NProgress,
} from "naive-ui";
import type { CompressionViewerProps } from "@/types/options.ts";
import { computed, h, onUnmounted, ref } from "vue";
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
} from "@vicons/ionicons5";
import "@/assets/css/pangju.css";
import type { ArchiveReader } from "libarchive.js/dist/build/compiled/archive-reader";
import {
  supportedCompressionExtensions,
  supportedCompressionMimeTypes,
} from "@/utils/constants.ts";
import "@/assets/css/pangju.css";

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
  showProgressBar: true,
  progressBarHeight: undefined,
  fileResolver: undefined,
  renderFolderIcon: (isCollapse: boolean) =>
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
   * 解析进度。`phase` 为当前阶段（`fetch` 读取压缩文件 / `extract` 解压 / `build` 构建文件树），
   * `loadingProgress` 为当前进度百分比（0~100）。
   */
  (
    e: "progress",
    phase: "fetch" | "extract" | "build",
    loadingProgress: number,
  ): void;
  /**
   * 点击叶子文件触发，依次回传文件对象、MIME 类型、扩展名与文件编码。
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

useSourceLoader<CompressionViewerSource | Blob | File | string, boolean>({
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
  onReset: async () => {
    await closeReader();
    currentProgress.value = 0;
    progressText.value = undefined;
    progressStatus.value = "default";
    treeData.value = [];
  },
  beforeMount: async () => {
    try {
      const Archive = (await import("libarchive.js")).Archive;
      Archive.init(props.archiveOptions);
      ArchiveClass.value = Archive;
      useLibArchive.value = true;
      return true;
    } catch (e) {
      emits("module-load-failed", "libarchive.js", e);
      return false;
    }
  },
  load: async (source, signal, isCurrent) => {
    try {
      return extract(source, signal, isCurrent);
    } catch (e) {
      progressStatus.value = "error";

      if (isPlainObject(e)) {
        emits("error", e as FetchResponseError);
      } else {
        emits("error", e);
      }
      return false;
    }
  },
  onReady: (ready) => {
    if (ready) {
      emits("ready");
    }
  },
  onError: (error) => {
    progressStatus.value = "error";
    emits("error", error);
  },
});

onUnmounted(() => {
  void closeReader();
});

/* libarchive.js 是否已就绪（模块加载成功，可用于解析压缩包） */
const useLibArchive = ref<boolean>(false);

/* libarchive.js 构造类（动态加载后赋值），未加载完成时为 `undefined` */
const ArchiveClass = ref<typeof Archive>();

/* 当前最新一代的归档读取器，未打开时为 `undefined` */
let reader: ArchiveReader | undefined;

/* 文件树数据源 */
const treeData = ref<CompressionFileTreeOption[]>([]);

/* 当前选中（预览）的叶子节点 */
const currentNode = ref<CompressionFileTreeOption>();

/* 当前阶段加载提示文案 */
const progressText = ref<string>();

/* 当前进度百分比（0~100） */
const currentProgress = ref<number>(0);

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

/* 是否处于加载中（进度在 0~100 之间，不含完成态） */
const loading = computed(
  () => currentProgress.value > 0 && currentProgress.value < 100,
);

/* 下载进度：按总字节换算为百分比后刷新进度条，并上报 fetch 阶段进度事件 */
const handleFetchProgress: ProgressCallback = (processedSize, totalSize) => {
  if (Number.isFinite(totalSize) && totalSize > 0) {
    currentProgress.value = Math.min(
      Math.floor((processedSize / totalSize) * 100),
      100,
    );
  }
  emits("progress", "fetch", currentProgress.value);
};

/*
 * 解析压缩包并构建文件树。
 * 接收压缩包来源（地址 / File / Blob / 描述对象）与本次中断信号；
 * 返回是否成功解析并渲染文件树，早退（类型不支持 / 需密码 / 空源）为 `false`。
 */
async function extract(
  source: CompressionViewerSource | Blob | File | string,
  signal?: AbortSignal,
  isCurrent?: () => boolean,
): Promise<boolean> {
  if (isNil(ArchiveClass.value)) {
    return false;
  }

  let currentReader: ArchiveReader | undefined;

  /* 校验是否仍为最新一代：过期则关闭本次读取器并清空全局引用，避免旧代结果覆盖新代状态 */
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

  try {
    if (isNotBlankString(source)) {
      compressionFile = await loadWebFile(source, undefined, signal);
    } else if (isFile(source)) {
      compressionFile = source;
      currentProgress.value = 100;
      emits("progress", "fetch", currentProgress.value);
    } else if (isBlob(source)) {
      compressionFile = await getFile(source);
      currentProgress.value = 100;
      emits("progress", "fetch", currentProgress.value);
    } else if (isPlainObject(source)) {
      if (isNotBlankString(source?.file)) {
        compressionFile = await loadWebFile(
          source?.file,
          source?.mimeType,
          signal,
        );
      } else if (isFile(source?.file)) {
        compressionFile = source?.file;
        currentProgress.value = 100;
        emits("progress", "fetch", currentProgress.value);
      } else if (isBlob(source?.file)) {
        compressionFile = await getFile(source?.file, source?.mimeType);
        currentProgress.value = 100;
        emits("progress", "fetch", currentProgress.value);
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
  } catch (e) {
    if (currentReader) {
      await currentReader.close().catch(() => undefined);
    }

    throw e;
  }

  try {
    currentReader = await ArchiveClass.value.open(compressionFile);
    reader = currentReader;

    if (!(await ensureCurrent())) {
      return false;
    }

    if (await currentReader.hasEncryptedData()) {
      if (isBlob(source) || isString(source)) {
        await currentReader.close();
        if (reader === currentReader) {
          reader = undefined;
        }
        emits("password-required");
        return false;
      } else if (isPlainObject(source) && isNotBlankString(source?.password)) {
        await currentReader.usePassword(source.password);
      } else {
        await currentReader.close();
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

    currentProgress.value = 0;
    progressText.value = "文件解压中...";
    emits("progress", "extract", currentProgress.value);
    const result = await currentReader.extractFiles();
    if (!(await ensureCurrent())) {
      return false;
    }
    currentProgress.value = 100;
    emits("progress", "extract", currentProgress.value);

    await currentReader.close();
    reader = undefined;

    currentProgress.value = 0;
    progressText.value = "构建目录树中...";
    emits("progress", "build", currentProgress.value);
    const tree = await toTree(result);
    if (!(await ensureCurrent())) {
      return false;
    }
    treeData.value = tree;
    currentProgress.value = 100;
    emits("progress", "build", currentProgress.value);

    return true;
  } catch {
    if (currentReader) {
      await currentReader.close().catch(() => undefined);
    }

    throw new Error("文件解压失败");
  }
}

/* 将 libarchive 解出的扁平/嵌套结果转换为树节点列表 */
async function toTree(archives: Record<string, unknown>) {
  const nodes: CompressionFileTreeOption[] = [];
  await setChildren(nodes, archives);
  return nodes;
}

/* 递归把归档条目写入树节点数组：叶子挂文件与类型信息，目录递归填充子节点 */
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
    };
    if (isFile(archive)) {
      node.file = archive;

      const result = await detectFileType(archive);
      if (isNotNil(result)) {
        node.mimeType = result.mime ?? OCTET_STREAM_MIME_TYPE;
        node.extension = result.ext;
      } else {
        node.mimeType = OCTET_STREAM_MIME_TYPE;
        node.extension = getExtensionSync(entryName);
      }

      node.fileEncoding = getMimeTypeCharsetSync(node.mimeType);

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
          return props.renderFolderIcon(!props.defaultExpandAll);
        };
      }
      await setChildren(node.children as CompressionFileTreeOption[], archive);
    }

    nodes.push(node);
  }
}

/* 展开/折叠节点时同步切换文件夹图标（折叠态 ↔ 展开态） */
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
          return props.renderFolderIcon(false);
        };
      }
      break;
    case "collapse":
      if (isFunction(props.renderFolderIcon)) {
        meta.node.prefix = () => {
          return props.renderFolderIcon(true);
        };
      }
      break;
  }
}

/* 树节点属性回调：点击叶子文件时记录当前节点并触发 `click-file` 事件 */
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

/* 将 Blob 规整为 `File`：优先使用传入的 MIME 类型，否则嗅探二进制内容推断类型与扩展名。 */
async function getFile(source: Blob | File, mimeType?: string): Promise<File> {
  if (isFile(source)) {
    return source;
  } else {
    if (isFunction(props.fileResolver)) {
      const result = props.fileResolver(source, mimeType, handleFetchProgress);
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

/*
 * 拉取远程压缩包并规整为 `File`；非 2xx 响应会抛出 `FetchResponseError`，
 * 网络/中断等异常由骨架统一拦截上报。
 * 接收资源地址、传入的 MIME 类型（缺省时由响应体嗅探推断）与中断信号。
 */
async function loadWebFile(
  url: string,
  mimeType?: string,
  signal?: AbortSignal,
): Promise<File> {
  if (isFunction(props.fileResolver)) {
    const result = props.fileResolver(url, mimeType, handleFetchProgress);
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

  const fileMimeType = isNotBlankString(mimeType)
    ? mimeType
    : await getMimeType(bytes);
  const extension = getExtensionByMimeType(fileMimeType);
  if (isNotBlankString(extension)) {
    return new File([bytes], filenameNanoid() + "." + extension, {
      type: fileMimeType,
    });
  }
  return new File([bytes], filenameNanoid(), { type: fileMimeType });
}

/* 关闭并清空当前最新的归档读取器 */
async function closeReader() {
  if (isNotNil(reader)) {
    await reader.close();
    reader = undefined;
  }
}
</script>

<template>
  <div>
    <div v-if="showProgressBar" style="position: relative">
      <n-progress
        v-show="loading"
        class="pangju-progress-bar"
        type="line"
        :percentage="currentProgress"
        indicator-placement="inside"
        :height="progressBarHeight"
        :border-radius="0"
        :status="progressStatus"
        processing
      >
        {{ progressText }}
      </n-progress>
    </div>
    <div class="pangju-wh-100">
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
            <n-scrollbar>
              <n-tree
                class="pangju-h-100"
                block-line
                expand-on-click
                ellipsis
                :data="treeData"
                :show-line="showLine"
                :accordion="accordion"
                :render-switcher-icon="renderSwitcherIcon"
                :default-expand-all="defaultExpandAll"
                :render-suffix="renderSuffix"
                :node-props="nodeProps"
                :on-update:expanded-keys="updatePrefixWithExpand"
              />
            </n-scrollbar>
          </slot>
        </template>
        <template #2>
          <slot
            name="preview"
            :extension="currentNode?.extension"
            :file="currentNode?.file as File"
            :original-name="currentNode?.label"
            :mime-type="currentNode?.mimeType"
            :file-encoding="currentNode?.fileEncoding"
          >
          </slot>
        </template>
      </n-split>
      <slot v-else-if="useLibArchive" name="tree" :tree-data="treeData">
        <n-scrollbar>
          <n-tree
            class="pangju-wh-100"
            block-line
            ellipsis
            expand-on-click
            :data="treeData"
            :show-line="showLine"
            :accordion="accordion"
            :render-switcher-icon="renderSwitcherIcon"
            :default-expand-all="defaultExpandAll"
            :node-props="nodeProps"
            :render-suffix="renderSuffix"
            :on-update:expanded-keys="updatePrefixWithExpand"
          />
        </n-scrollbar>
      </slot>
    </div>
  </div>
</template>
