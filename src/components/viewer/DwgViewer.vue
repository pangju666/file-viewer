<script lang="ts" setup>
import { computed, onUnmounted, ref } from "vue";
import type { DwgViewerProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isNil } from "es-toolkit/predicate";
import type { Dwg_File_Type, LibreDwgEx } from "@mlightcad/libredwg-web";
import { isNotBlankString } from "@pangju666/utils/predicate";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import type { FetchResponseError } from "@/types/common.ts";
import { useBinaryContentLoader } from "@/hooks/useBinaryContentLoader.ts";
import { omit } from "es-toolkit/object";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import { NSpin } from "naive-ui";
import { utf8Charset } from "@/utils/constants.ts";

const props = withDefaults(defineProps<DwgViewerProps>(), {
  libreDwgWasmUrl: undefined,
  dxfViewerOptions: undefined,
  imageViewerOptions: undefined,
  showLoading: true,
  loadingSize: "large",
  mode: "dxf",
});

const emits = defineEmits<{
  /** DWG 图纸预览就绪 */
  (e: "ready"): void;
  /** 图纸加载出错，`error` 为错误对象 */
  (e: "error", error?: unknown | FetchResponseError): void;
  /**
   * 图纸加载进度，`phase` 为当前阶段，`progressPercentage` 为进度百分比（0~100）；
   * 仅 `convert` 阶段拿不到分段进度，以 `0` 开始、`100` 结束，其余阶段为连续进度。
   */
  (
    e: "progress",
    phase: "font" | "fetch" | "parse" | "prepare" | "convert",
    progressPercentage: number,
  ): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

const { isCurrent, loading } = useBinaryContentLoader({
  source: () => props.source,
  onEmptySource: () => {
    viewerReady.value = true;
    emits("empty-source");
  },
  onReset: () => {
    releaseBlobUrl();
    viewerReady.value = false;
    loadingText.value = "";
  },
  onMounted: async () => {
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
      viewerReady.value = true;

      emits("module-load-failed", "@mlightcad/libredwg-web", e);
      return false;
    }

    if (props.mode === "dxf") {
      try {
        await import("dxf-viewer");
        canUseDxf.value = true;
      } catch (e) {
        canUseDxf.value = false;
        console.warn("dxf-viewer 模块加载失败", e);

        try {
          await import("viewerjs");
          await import("viewerjs/dist/viewer.css");
        } catch (e) {
          console.warn("viewerjs 模块加载失败", e);
        }
      }
    } else {
      try {
        await import("viewerjs");
        await import("viewerjs/dist/viewer.css");
      } catch (e) {
        console.warn("viewerjs 模块加载失败", e);
      }
    }

    return true;
  },
  onProgress: (processedSize, totalSize) =>
    handleProgress("fetch", processedSize, totalSize),
  onReady: async (result) => {
    if (isNil(libreDwg)) {
      viewerReady.value = true;
      return;
    }
    if (!isCurrent()) {
      viewerReady.value = true;
      return;
    }

    let blob: Blob;
    if (canUseDxf.value && props.mode === "dxf") {
      reportProgress("convert", 0);

      const dxfBytes = libreDwg.dwg_write_dxf(result);
      if (isNil(dxfBytes)) {
        throw new Error("DWG 转换为 DXF 失败");
      }

      blob = new Blob([dxfBytes as never], {
        type: "image/vnd.dxf",
      });

      reportProgress("convert", 100);
    } else {
      reportProgress("convert", 0);
      const dwgData = libreDwg.dwg_read_data(result, dwgFileType!);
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

      blob = new Blob([dwgSvg], {
        type: "image/svg+xml",
      });

      reportProgress("convert", 100);
    }

    try {
      blobUrl.value = URL.createObjectURL(blob);
    } catch (e) {
      console.error("创建 Object URL 失败:", e);
      throw new Error("创建图纸预览地址失败", { cause: e });
    }
  },
  onError: (error) => {
    viewerReady.value = true;
    emits("error", error instanceof Error ? error : new Error(String(error)));
  },
});

onUnmounted(() => {
  releaseBlobUrl();
});

const hasLibreDwg = ref<boolean>(false);

let libreDwg: LibreDwgEx | undefined;

let dwgFileType: Dwg_File_Type | undefined;

const blobUrl = ref<string>();

const canUseDxf = ref<boolean>(false);

const loadingText = ref<string>("");
const viewerReady = ref<boolean>(false);

const dxfViewerProps = computed(() => ({
  ...omit(props.dxfViewerOptions ?? {}, [
    "source" as never,
    "showProgressBar" as never,
  ]),
  showProgressBar: false,
}));

const imageViewerProps = computed(() =>
  omit(props?.imageViewerOptions ?? {}, ["source" as never]),
);

const dxfSource = computed(() => ({
  url: blobUrl.value ?? "",
  fileEncoding: utf8Charset,
}));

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

function reportProgress(
  phase: "font" | "fetch" | "parse" | "prepare" | "convert",
  progressPercentage: number,
) {
  switch (phase) {
    case "font":
      loadingText.value = `正在加载字体 ${progressPercentage}%`;
      emits("progress", "font", progressPercentage);
      break;
    case "prepare":
      loadingText.value = `正在渲染数据 ${progressPercentage}%`;
      emits("progress", "prepare", progressPercentage);
      break;
    case "fetch":
      loadingText.value = `正在加载文件 ${progressPercentage}%`;
      emits("progress", "fetch", progressPercentage);
      break;
    case "parse":
      loadingText.value = `正在解析文件 ${progressPercentage}%`;
      emits("progress", "parse", progressPercentage);
      break;
    case "convert":
      loadingText.value = "正在转换图纸...";
      emits("progress", "convert", progressPercentage);
      break;
  }
}

function handleProgress(
  phase: "font" | "fetch" | "parse" | "prepare",
  processedSize: number,
  totalSize: number,
) {
  if (Number.isFinite(totalSize) && totalSize > 0) {
    reportProgress(
      phase,
      Math.min(Math.floor((processedSize / totalSize) * 100), 100),
    );
  }
}

function handleReady() {
  if (!isCurrent()) {
    return;
  }

  viewerReady.value = true;
  emits("ready");
}

function handleError(error?: unknown) {
  if (!isCurrent()) {
    return;
  }

  viewerReady.value = true;
  emits("error", error instanceof Error ? error : new Error(String(error)));
}
</script>

<template>
  <div>
    <n-spin
      v-if="showLoading"
      :size="loadingSize"
      class="pangju-wh-100"
      :description="loadingText"
      content-class="pangju-wh-100"
      :show="loading || !viewerReady"
    >
      <div v-if="hasLibreDwg" class="pangju-wh-100">
        <dxf-viewer
          v-if="canUseDxf && props.mode === 'dxf'"
          v-bind="dxfViewerProps"
          :source="dxfSource"
          class="pangju-wh-100"
          @error="handleError"
          @ready="handleReady"
          @progress="handleProgress"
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
    </n-spin>
    <div v-else class="pangju-wh-100">
      <div v-if="hasLibreDwg" class="pangju-wh-100">
        <dxf-viewer
          v-if="canUseDxf && props.mode === 'dxf'"
          v-bind="dxfViewerProps"
          :source="dxfSource"
          class="pangju-wh-100"
          @error="handleError"
          @ready="handleReady"
          @progress="handleProgress"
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
  </div>
</template>
