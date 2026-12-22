<script lang="ts" setup>
import { computed, onUnmounted, ref } from "vue";
import type { DwgViewerProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isBlob, isNil } from "es-toolkit/predicate";
import { readResponseBytesWithProgress } from "@/utils/utils.ts";
import type { Dwg_File_Type, LibreDwgEx } from "@mlightcad/libredwg-web";
import { isNotBlankString } from "@pangju666/utils/predicate";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import type { FetchResponseError, ProgressCallback } from "@/types/common.ts";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import { omit } from "es-toolkit/object";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import { NProgress } from "naive-ui";
import { utf8Charset } from "@/utils/constants.ts";

const props = withDefaults(defineProps<DwgViewerProps>(), {
  libreDwgWasmUrl: undefined,
  dxfViewerOptions: undefined,
  imageViewerOptions: undefined,
  showProgressBar: true,
  progressBarHeight: undefined,
});

const emits = defineEmits<{
  /** DWG 图纸预览就绪 */
  (e: "ready"): void;
  /** 图纸加载出错，`error` 为错误对象 */
  (e: "error", error?: unknown | FetchResponseError): void;
  /** 图纸加载进度，`phase` 为当前阶段，`loadingProgress` 为进度百分比（0~100） */
  (
    e: "progress",
    phase: "font" | "fetch" | "parse" | "prepare" | "convert",
    loadingProgress: number,
  ): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

useSourceLoader<Blob | string, boolean>({
  watchDeep: false,
  source: () => props.source,
  isEmptySource: (src) => !isNotBlankString(src) && !isBlob(src),
  onEmptySource: () => {
    emits("empty-source");
  },
  onReset: () => {
    // 新一轮加载前释放旧 DXF Object URL，避免旧图残留与地址泄漏
    releaseBlobUrl();
    currentProgress.value = 0;
    progressText.value = undefined;
    progressStatus.value = "default";
  },
  beforeMount: async () => {
    try {
      const { Dwg_File_Type, LibreDwg } =
        await import("@mlightcad/libredwg-web");
      libreDwg = await LibreDwg.create(
        isNotBlankString(props.libreDwgWasmUrl)
          ? props.libreDwgWasmUrl
          : undefined,
      );
      dwgFileType = Dwg_File_Type.DWG;

      hasLibreDwg.value = true;
    } catch (e) {
      hasLibreDwg.value = false;

      emits("module-load-failed", "@mlightcad/libredwg-web", e);
      return false;
    }

    try {
      await import("dxf-viewer");
      canUseDxf.value = true;
    } catch (e) {
      canUseDxf.value = false;

      console.warn("dxf-viewer 模块加载失败", e);
    }

    return true;
  },
  load: async (source, signal, isCurrent) => {
    if (isNil(libreDwg)) {
      return false;
    }

    const effective = isCurrent ?? (() => true);

    let dwgBuffer: ArrayBuffer;

    if (isNotBlankString(source)) {
      const response = await fetch(source, { redirect: "error", signal });
      if (!response.ok) {
        throw { status: response.status, text: await response.text() };
      }
      const bytes = await readResponseBytesWithProgress(
        response,
        handleFetchProgress,
      );
      if (!effective()) {
        return false;
      }
      if (isNil(bytes)) {
        throw { status: response.status, text: "无法读取响应内容" };
      } else {
        dwgBuffer = bytes.buffer;
      }
    } else if (isBlob(source)) {
      dwgBuffer = await source.arrayBuffer();
      if (!effective()) {
        return false;
      }
    } else {
      emits("empty-source");
      return false;
    }

    let blob: Blob;
    if (canUseDxf.value) {
      reportProgress("convert", 0, 0);

      const dxfBytes = libreDwg.dwg_write_dxf(dwgBuffer);
      if (!effective()) {
        return false;
      }
      if (isNil(dxfBytes)) {
        throw new Error("DWG 转换为 DXF 失败");
      }

      blob = new Blob([dxfBytes as never], {
        type: "image/vnd.dxf",
      });
    } else {
      reportProgress("convert", 0, 0);
      const dwgData = libreDwg.dwg_read_data(dwgBuffer, dwgFileType);
      if (isNil(dwgData)) {
        throw new Error("DWG 图纸数据解析失败");
      }

      const dwgDatabase = libreDwg.convert(dwgData);
      try {
        libreDwg.dwg_free(dwgData);
      } catch (e) {
        console.warn("释放 DWG 数据内存失败", e);
      }

      const dwgSvg = libreDwg.dwg_to_svg(dwgDatabase);
      if (!isNotBlankString(dwgSvg)) {
        throw new Error("DWG 转换为 SVG 失败");
      }

      if (!effective()) {
        return false;
      }

      blob = new Blob([dwgSvg], {
        type: "image/svg+xml",
      });
    }

    try {
      blobUrl.value = URL.createObjectURL(blob);
      currentProgress.value = 100;
      progressText.value = undefined;
      emits("progress", "convert", 100);
      return true;
    } catch (e) {
      console.warn("创建 Object URL 失败:", e);
      throw new Error("创建图纸预览地址失败", { cause: e });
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
  releaseBlobUrl();
});

/* @mlightcad/libredwg-web 模块是否就绪（wasm 实例创建成功，可用于解析 DWG） */
const hasLibreDwg = ref<boolean>(false);

/* LibreDwgEx 实例，模块加载成功后赋值，未就绪为 `undefined` */
let libreDwg: LibreDwgEx;

/* DWG 文件类型枚举，读取图纸数据时使用 */
let dwgFileType: Dwg_File_Type;

/* 转换后 DXF / SVG 预览内容的 Object URL */
const blobUrl = ref<string>();

/* dxf-viewer 依赖是否加载成功，命中则优先走内嵌 DXF 预览 */
const canUseDxf = ref<boolean>(false);

/* 当前加载进度（0~100） */
const currentProgress = ref<number>(0);

/* 当前阶段状态文案（加载字体 / 加载文件 / 解析文件 / 渲染数据 / 转换图纸） */
const progressText = ref<string>();

/* 进度条状态：加载中为 `default`，完成 / 出错等分别置 `success` / `error` 等 */
const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

/* 透传给内嵌 DxfViewer 的属性（剔除受控 `source`，并强制关闭其子进度条） */
const dxfViewerProps = computed(() => ({
  ...omit(props.dxfViewerOptions ?? {}, [
    "source" as never,
    "showProgressBar" as never,
  ]),
  showProgressBar: false,
}));

/* 透传给内嵌 ImageViewer（SVG 兜底预览）的属性 */
const imageViewerProps = computed(() =>
  omit(props?.imageViewerOptions ?? {}, ["source" as never]),
);

/* 是否处于加载中（进度在 0~100 之间，不含完成态） */
const loading = computed(
  () => currentProgress.value > 0 && currentProgress.value < 100,
);

/* 内嵌 DxfViewer 的来源：预览地址与 UTF-8 编码 */
const dxfSource = computed(() => ({
  url: blobUrl.value ?? "",
  fileEncoding: utf8Charset,
}));

/* 释放当前持有的 DXF Object URL 并清空引用 */
function releaseBlobUrl() {
  if (isNotBlankString(blobUrl.value)) {
    try {
      URL.revokeObjectURL(blobUrl.value);
    } catch (e) {
      console.warn("释放 Object URL 失败:", e);
    }
  }
  blobUrl.value = undefined;
}

/* 下载进度：按总字节换算百分比后刷新进度条，并以百分比上报 fetch 阶段进度事件 */
const handleFetchProgress: ProgressCallback = (processedSize, totalSize) => {
  reportProgress("fetch", processedSize, totalSize);
};

/* 统一进度回写：字节换算百分比并刷新状态文案，再以百分比向上转发 `progress` 事件 */
function reportProgress(
  phase: "font" | "fetch" | "parse" | "prepare" | "convert",
  processedSize: number,
  totalSize: number,
) {
  if (Number.isFinite(totalSize) && totalSize > 0) {
    currentProgress.value = Math.min(
      Math.floor((processedSize / totalSize) * 100),
      100,
    );
  }

  if (currentProgress.value === 100) {
    progressText.value = undefined;
  } else {
    switch (phase) {
      case "font":
        progressText.value = "正在加载字体...";
        break;
      case "prepare":
        progressText.value = "正在渲染数据...";
        break;
      case "fetch":
        progressText.value = "正在加载文件...";
        break;
      case "parse":
        progressText.value = "正在解析文件...";
        break;
      case "convert":
        progressText.value = "正在转换图纸...";
        break;
    }
  }

  emits("progress", phase, currentProgress.value);
}

/* 子预览器就绪：完成进度条并转发 `ready` 事件 */
function handleReady() {
  currentProgress.value = 100;
  progressText.value = undefined;
  emits("ready");
}

/* 子预览器出错：清空进度状态并转发 `error` 事件 */
function handleError(error?: unknown) {
  progressStatus.value = "error";
  emits("error", error);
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
        processing
        :status="progressStatus"
      >
        {{ progressText }}
      </n-progress>
    </div>
    <div v-if="hasLibreDwg" class="pangju-wh-100">
      <dxf-viewer
        v-if="canUseDxf && blobUrl"
        v-bind="dxfViewerProps"
        :source="dxfSource"
        class="pangju-wh-100"
        @error="handleError"
        @ready="handleReady"
        @progress="reportProgress"
      />
      <image-viewer
        v-else-if="blobUrl"
        v-bind="imageViewerProps"
        :source="blobUrl"
        class="pangju-wh-100"
        @error="handleError"
        @ready="handleReady"
      />
    </div>
  </div>
</template>
