<script lang="ts" setup>
import { computed, onUnmounted, ref } from "vue";
import type { DwgViewerProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isNil, isPlainObject } from "es-toolkit/predicate";
import type { Dwg_File_Type, LibreDwgEx } from "@mlightcad/libredwg-web";
import { isFiniteNumber, isNotBlankString } from "@pangju666/utils/predicate";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import type {
  DwgViewerSource,
  DxfViewerSource,
  FetchResponseError,
  ImageViewerSource,
} from "@/types/common.ts";
import { useBinaryContentLoader } from "@/hooks/useBinaryContentLoader.ts";
import { omit } from "es-toolkit/object";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import { NSpin } from "naive-ui";
import { UTF_8_CHARSET } from "@pangju666/utils/dom";

const props = withDefaults(defineProps<DwgViewerProps>(), {
  dxfViewerOptions: undefined,
  imageViewerOptions: undefined,
  showLoading: true,
  loadingSize: "large",
  mode: "dxf",
  contentLoader: undefined,
  contentClass: undefined,
  contentStyle: undefined,
});

const emits = defineEmits<{
  /** DWG 图纸预览就绪 */
  (e: "ready"): void;
  /** 图纸加载出错，`error` 为错误对象 */
  (e: "error", error?: Error | FetchResponseError): void;
  /**
   * 图纸加载进度，`phase` 为当前阶段，`loadingProgress` 为进度百分比（0~100）。
   *
   * - `fetch`：来源为文件地址（URL）时下载文件并上报分块进度；传入本地 `Blob`/`ArrayBuffer` 时不触发；
   * - `"font" | "parse" | "prepare"`：仅 `dxf` 模式由内嵌 DXF 预览器回传；
   * - `convert`：图纸转换阶段，两种模式均触发，拿不到分段进度，以 `0` 开始、`100` 结束。
   * 其余阶段为连续进度。
   */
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

const { isCurrent, loading, currentSource } =
  useBinaryContentLoader<DwgViewerSource>({
    source: () => props.source,
    onEmptySource: () => {
      viewerReady.value = true;
      if (isCurrent()) {
        emits("empty-source");
      }
    },
    onReset: () => {
      releaseBlobUrl();
      viewerReady.value = false;
      loadingText.value = "";
    },
    contentLoader: props.contentLoader,
    onMounted: async () => {
      try {
        const { Dwg_File_Type, LibreDwg } =
          await import("@mlightcad/libredwg-web");
        libreDwg = await LibreDwg.create();
        dwgFileType = Dwg_File_Type.DWG;
      } catch (e) {
        viewerReady.value = true;

        emits("module-load-failed", "@mlightcad/libredwg-web", e);
        return false;
      }

      if (props.mode === "dxf") {
        try {
          await import("dxf-viewer");
          hasDxfViewer.value = true;
        } catch (e) {
          hasDxfViewer.value = false;
          viewerReady.value = true;

          emits("module-load-failed", "dxf-viewer", e);
          return false;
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
    onReady: (result) => {
      if (isNil(libreDwg) || !isCurrent()) {
        viewerReady.value = true;
        return;
      }

      loadingText.value = "正在转换图纸...";
      reportProgress("convert", 0);

      let blob: Blob;
      if (props.mode === "dxf") {
        const dxfBytes = libreDwg.dwg_write_dxf(result);
        if (isNil(dxfBytes)) {
          throw new Error("DWG 转换为 DXF 失败");
        }

        blob = new Blob([dxfBytes as never], {
          type: "image/vnd.dxf",
        });
      } else {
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
      }

      if (isCurrent()) {
        try {
          blobUrl.value = URL.createObjectURL(blob);
        } catch (e) {
          console.error("创建 Object URL 失败:", e);
          throw new Error("创建图纸预览地址失败", { cause: e });
        }

        reportProgress("convert", 100);
        if (props.mode === "image") {
          viewerReady.value = true;
        }
      }
    },
    onError: (error) => {
      viewerReady.value = true;
      if (isCurrent()) {
        emits("error", error);
      }
    },
  });

onUnmounted(() => {
  releaseBlobUrl();
});

const hasDxfViewer = ref<boolean>(false);

let libreDwg: LibreDwgEx | undefined;

let dwgFileType: Dwg_File_Type | undefined;

const blobUrl = ref<string>();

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

const dxfSource = computed<DxfViewerSource>(() => {
  if (isPlainObject(currentSource.value)) {
    return {
      url: blobUrl.value ?? "",
      fileEncoding:
        "fileEncoding" in currentSource.value
          ? currentSource.value?.fileEncoding
          : undefined,
      fonts:
        "fonts" in currentSource.value ? currentSource.value?.fonts : undefined,
      workerFactory:
        "workerFactory" in currentSource.value
          ? currentSource.value?.workerFactory
          : undefined,
    };
  } else {
    return {
      url: blobUrl.value ?? "",
      fileEncoding: UTF_8_CHARSET,
    };
  }
});

const imageSource = computed<ImageViewerSource>(() => {
  if (isPlainObject(currentSource.value)) {
    return {
      url: blobUrl.value ?? "",
      title:
        "title" in currentSource.value ? currentSource.value?.title : undefined,
    };
  } else {
    return {
      url: blobUrl.value ?? "",
    };
  }
});

const spinContentClass = computed(
  () =>
    `pangju-wh-100 "${isNotBlankString(props.contentClass) ? props.contentClass : ""}`,
);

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
  if (!isCurrent()) {
    return;
  }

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
  if (isFiniteNumber(totalSize) && totalSize > 0) {
    reportProgress(
      phase,
      Math.min(Math.floor((processedSize / totalSize) * 100), 100),
    );
  }
}

function handleReady() {
  if (isCurrent()) {
    viewerReady.value = true;
    emits("ready");
  }
}

function handleError(error?: Error) {
  if (isCurrent()) {
    releaseBlobUrl();
    viewerReady.value = true;

    if (isNil(error)) {
      emits("error");
    } else {
      emits("error", error);
    }
  }
}
</script>

<template>
  <div>
    <n-spin
      v-if="showLoading"
      :size="loadingSize"
      class="pangju-wh-100"
      :description="loadingText"
      :content-class="spinContentClass"
      :content-style="contentStyle"
      :show="loading || !viewerReady"
    >
      <div class="pangju-wh-100">
        <dxf-viewer
          v-if="hasDxfViewer && props.mode === 'dxf'"
          v-bind="dxfViewerProps"
          :source="dxfSource"
          class="pangju-wh-100"
          @error="handleError"
          @ready="handleReady"
          @progress="handleProgress"
        />
        <image-viewer
          v-else-if="props.mode === 'image' && blobUrl"
          v-bind="imageViewerProps"
          :source="imageSource"
          class="pangju-wh-100"
          @error="handleError"
          @ready="handleReady"
        />
      </div>
    </n-spin>
    <div v-else class="pangju-wh-100">
      <slot v-if="props.mode === 'dxf'" name="dxf" :url="blobUrl">
        <dxf-viewer
          v-if="hasDxfViewer"
          v-bind="dxfViewerProps"
          :source="dxfSource"
          class="pangju-wh-100"
          @error="handleError"
          @ready="handleReady"
          @progress="handleProgress"
        />
      </slot>
      <slot v-else name="image" :url="blobUrl">
        <image-viewer
          v-if="blobUrl"
          v-bind="imageViewerProps"
          :source="imageSource"
          class="pangju-wh-100"
          @error="handleError"
          @ready="handleReady"
        />
      </slot>
    </div>
  </div>
</template>
