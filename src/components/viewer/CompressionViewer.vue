<script setup lang="ts">
import { NIcon, NSplit, NTree, NScrollbar, type TreeOption } from "naive-ui";
import type { CompressionViewerProps } from "@/types/options.ts";
import { computed, h, onMounted, onUnmounted, ref, watch } from "vue";
import { getExtensionByMimeType } from "@/utils/utils.ts";
import type { Archive } from "libarchive.js";
import type {
  CompressionFileTreeOption,
  CompressionSource,
  FetchResponseError,
} from "@/types/common.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import {
  isBlob,
  isFile,
  isFunction,
  isNil,
  isNotNil,
  isNumber,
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
import { customAlphabet, nanoid } from "nanoid";
import {
  FileTrayFullOutline,
  Folder,
  FolderOpenOutline,
} from "@vicons/ionicons5";
import "@/assets/css/pangju.css";
import type { ArchiveReader } from "libarchive.js/dist/build/compiled/archive-reader";
import { supportedCompressionMimeTypes } from "@/utils/constants.ts";

const filenameNanoid = customAlphabet(
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
);

const DEFAULT_HEIGHT = 300 as const;

const props = withDefaults(defineProps<CompressionViewerProps>(), {
  minSplitSize: 0.1,
  maxSplitSize: 0.9,
  defaultSplitSize: 0.8,
  defaultExpandAll: true,
  renderSwitcherIcon: undefined,
  treeHeight: 350,
  accordion: false,
  showLine: false,
  showPreview: false,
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
  /** 运行依赖模块动态加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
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

watch(
  () => props.source,
  async (val) => {
    generation += 1;
    treeData.value = [];
    await closeReader();

    fetchController?.abort();
    fetchController = new AbortController();

    await extract(val, fetchController.signal);
  },
  { deep: true },
);

onMounted(async () => {
  try {
    const Archive = (await import("libarchive.js")).Archive;
    Archive.init(props.archiveOptions);
    ArchiveClass.value = Archive;

    useLibArchive.value = true;
  } catch (e) {
    useLibArchive.value = false;
    emits("module-load-failed", "libarchive.js", e);
    return;
  }

  fetchController = new AbortController();
  await extract(props.source, fetchController.signal);
});

onUnmounted(() => {
  generation += 1;
  fetchController?.abort();
  void closeReader();
});

/** libarchive.js 是否已就绪（模块加载成功，可用于解析压缩包） */
const useLibArchive = ref<boolean>(false);

/** libarchive.js 构造类（动态加载后赋值），未加载完成时为 `undefined` */
const ArchiveClass = ref<typeof Archive>();

/** 当前最新一代的归档读取器，未打开时为 `undefined` */
let reader: ArchiveReader | undefined;

/** 提取代际序号：每次切换来源递增，在途旧代据此丢弃过期结果 */
let generation = 0;

/** 当前代际的 fetch 控制器，切换来源或卸载时中断旧请求 */
let fetchController: AbortController | undefined;

/** 文件树数据源 */
const treeData = ref<CompressionFileTreeOption[]>([]);

/** 当前选中（预览）的叶子节点 */
const currentNode = ref<CompressionFileTreeOption>();

const scrollbarStyle = computed(() => {
  if (isNumber(props.treeHeight)) {
    return `max-height: ${props.treeHeight}px`;
  } else if (isNotBlankString(props.treeHeight)) {
    return `max-height: ${props.treeHeight}`;
  } else {
    return `max-height: ${DEFAULT_HEIGHT}px`;
  }
});

/**
 * 解析压缩包并构建文件树。
 *
 * @param source 压缩包来源（地址 / File / Blob / 描述对象）
 * @param signal 用于中断本次在途 fetch 的 AbortSignal
 */
async function extract(
  source: CompressionSource | Blob | File | string,
  signal?: AbortSignal,
) {
  if (isNil(ArchiveClass.value)) {
    return;
  }

  const gen = generation;
  let currentReader: ArchiveReader | undefined;

  try {
    let compressionFile: File | undefined;

    if (isNotBlankString(source)) {
      const result = await fetchFile(source, undefined, signal);
      if (isFile(result)) {
        compressionFile = result;
      } else {
        emits("error", result);
        return;
      }
    } else if (isFile(source)) {
      compressionFile = source;
    } else if (isBlob(source)) {
      compressionFile = await getFile(source);
    } else if (isPlainObject(source)) {
      if (isNotBlankString(source?.file)) {
        const result = await fetchFile(source?.file, source?.mimeType, signal);
        if (isFile(result)) {
          compressionFile = result;
        } else {
          emits("error", result);
          return;
        }
      } else if (isFile(source?.file)) {
        compressionFile = source?.file;
      } else if (isBlob(source?.file)) {
        compressionFile = await getFile(source?.file, source?.mimeType);
      } else {
        emits("empty-source");
        return;
      }
    } else {
      emits("empty-source");
      return;
    }

    if (!supportedCompressionMimeTypes.includes(compressionFile.type)) {
      emits("unsupported-type");
      return;
    }

    if (gen !== generation) {
      return;
    }

    currentReader = await ArchiveClass.value.open(compressionFile);
    reader = currentReader;

    if (await currentReader.hasEncryptedData()) {
      if (isBlob(source) || isString(source)) {
        await currentReader.close();
        if (reader === currentReader) {
          reader = undefined;
        }
        emits("password-required");
        return;
      } else if (isPlainObject(source) && isNotBlankString(source?.password)) {
        await currentReader.usePassword(source.password);
      } else {
        await currentReader.close();
        if (reader === currentReader) {
          reader = undefined;
        }
        emits("password-required");
        return;
      }
    }

    const result = await currentReader.extractFiles();

    if (gen !== generation) {
      await currentReader.close();
      return;
    }

    await currentReader.close();
    reader = undefined;

    treeData.value = await toTree(result);
    emits("ready");
  } catch (e) {
    if (gen === generation && !signal?.aborted) {
      emits("error", e);
    }
  }
}

/** 将 libarchive 解出的扁平/嵌套结果转换为树节点列表 */
async function toTree(archives: Record<string, unknown>) {
  const nodes: CompressionFileTreeOption[] = [];
  await setChildren(nodes, archives);
  return nodes;
}

/** 递归把归档条目写入树节点数组：叶子挂文件与类型信息，目录递归填充子节点 */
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

/** 展开/折叠节点时同步切换文件夹图标（折叠态 ↔ 展开态） */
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

/** 树节点属性回调：点击叶子文件时记录当前节点并触发 `click-file` 事件 */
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

/**
 * 将 Blob 规整为 `File`：优先使用传入的 MIME 类型，否则嗅探二进制内容推断类型与扩展名。
 */
async function getFile(file: Blob | File, mimeType?: string): Promise<File> {
  if (isFile(file)) {
    return file;
  } else {
    let fileMimeType;
    let extension;

    if (isNotBlankString(mimeType)) {
      fileMimeType = mimeType;
      extension = getExtensionByMimeType(mimeType);
    } else {
      const result = await detectFileType(file);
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

    return new File([file], filename, {
      type: fileMimeType,
    });
  }
}

/**
 * 拉取远程压缩包并规整为 `File`；非 2xx 响应返回 `FetchResponseError`。
 *
 * @param url 资源地址
 * @param mimeType 传入的 MIME 类型，缺省时由响应体嗅探推断
 * @param signal 用于中断请求的 AbortSignal
 */
async function fetchFile(
  url: string,
  mimeType?: string,
  signal?: AbortSignal,
): Promise<File | FetchResponseError> {
  const response = await fetch(url, { redirect: "error", signal });
  if (response.ok) {
    const blob = await response.blob();
    const fileMimeType = isNotBlankString(mimeType)
      ? mimeType
      : await getMimeType(blob);
    const extension = getExtensionByMimeType(fileMimeType);
    if (isNotBlankString(extension)) {
      return new File([blob], filenameNanoid() + "." + extension, {
        type: fileMimeType,
      });
    } else {
      return new File([blob], filenameNanoid(), {
        type: fileMimeType,
      });
    }
  } else {
    return {
      status: response.status,
      text: await response.text(),
    };
  }
}

/** 关闭并清空当前最新的归档读取器 */
async function closeReader() {
  if (isNotNil(reader)) {
    await reader.close();
    reader = undefined;
  }
}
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
        <n-scrollbar :style="scrollbarStyle">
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
    <n-scrollbar v-else-if="useLibArchive" :style="scrollbarStyle">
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
  </div>
</template>
