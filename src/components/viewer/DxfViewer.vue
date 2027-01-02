<script lang="ts" setup>
import { computed, onUnmounted, ref, watch } from "vue";
import {
  NCheckbox,
  NEllipsis,
  NFlex,
  NLayout,
  NLayoutContent,
  NLayoutSider,
  NProgress,
  NScrollbar,
} from "naive-ui";
import type { DxfViewerProps } from "@/types/options.ts";
import type { DxfViewerSource } from "@/types/common.ts";
import "@/assets/css/pangju.css";
import type { DxfViewer, DxfViewerOptions, LayerInfo } from "dxf-viewer";
import type { Color } from "three";
import {
  isError,
  isFunction,
  isNil,
  isNotNil,
  isString,
} from "es-toolkit/predicate";
import { getProgressPercentage, hasFileUrl } from "@/utils/utils.ts";
import { DEFAULT_DXF_VIEWER_OPTIONS } from "@/utils/constants.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import { UTF_8_CHARSET } from "@pangju666/utils/dom";

type DxfLayerItem = LayerInfo & { isVisible: boolean };

const props = withDefaults(defineProps<DxfViewerProps>(), {
  showProgressBar: true,
  showLayerList: true,
  showAllLayers: false,
  layerListWidth: 300,
  progressBarHeight: undefined,
  viewerOptions: () => DEFAULT_DXF_VIEWER_OPTIONS,
});

const emits = defineEmits<{
  /** DXF 图纸预览就绪 */
  (e: "ready"): void;
  /** 图纸加载出错，`error` 为错误对象 */
  (e: "error", error: Error): void;
  /** 图纸加载进度，`phase` 为当前阶段，`processedSize`/`totalSize` 为已处理与总大小 */
  (
    e: "progress",
    phase: "font" | "fetch" | "parse" | "prepare",
    processedSize: number,
    totalSize: number,
  ): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

const { isCurrent, result } = useSourceLoader<
  DxfViewerSource | string,
  DxfViewerSource
>({
  source: () => props.source,
  isEmptySource: (src) => !hasFileUrl(src),
  onEmptySource: () => {
    viewerReady.value = true;
    if (isCurrent()) {
      emits("empty-source");
    }
  },
  onReset: (src) => {
    viewerReady.value = false;
    progressText.value = undefined;
    currentProgress.value = 0;
    progressStatus.value = "default";
    showAll.value = true;
    indeterminate.value = false;
    layers.value = [];

    const encoding = getFileEncoding(src);

    if (currentEncoding !== encoding) {
      if (isNotNil(viewer)) {
        try {
          viewer?.Destroy();
          viewer = null;
        } catch (e) {
          console.warn("旧的 DxfViewer 实例销毁失败", e);
        }
      }
    } else {
      try {
        viewer?.Clear();
      } catch (e) {
        console.warn("旧的 DxfViewer 画布清空失败", e);
      }
    }
  },
  onMounted: async () => {
    try {
      ThreeColorClass = (await import("three")).Color;
    } catch (e) {
      console.warn("three 模块加载失败", e);
    }

    try {
      DxfViewerClass = (await import("dxf-viewer")).DxfViewer;
      return true;
    } catch (e) {
      viewerReady.value = true;

      emits("module-load-failed", "dxf-viewer", e);
      return false;
    }
  },
  load: async (src) => {
    if (isString(src)) {
      return {
        url: src,
        fileEncoding: UTF_8_CHARSET,
        fonts: null,
        workerFactory: null,
      };
    }
    return {
      url: src.url,
      fileEncoding: getFileEncoding(src),
      fonts: Array.isArray(src.fonts) ? src.fonts : null,
      workerFactory: isFunction(src.workerFactory) ? src.workerFactory : null,
    };
  },
  onReady: async (result, _source, isCurrent) => {
    if (isNil(containerRef.value)) {
      return;
    }

    if (isCurrent()) {
      if (currentEncoding !== result.fileEncoding) {
        currentEncoding = result.fileEncoding as string;
        if (isNotNil(viewer)) {
          try {
            viewer?.Destroy();
            viewer = null;
          } catch (e) {
            console.warn("旧的 DxfViewer 实例销毁失败", e);
          }
        }
      }

      if (isNil(viewer)) {
        initViewer(props.viewerOptions);
      }

      if (isNotNil(viewer) && isCurrent()) {
        await loadDxf(result);
      }
    }
  },
  onError: (error) => {
    viewerReady.value = true;
    if (isCurrent() && isError(error)) {
      progressStatus.value = "error";
      emits("error", error);
    }
  },
});

onUnmounted(() => {
  if (isNotNil(viewer)) {
    try {
      viewer?.Destroy();
      viewer = null;
    } catch (e) {
      console.warn("DxfViewer 实例销毁失败", e);
    }
  }
});

let ThreeColorClass: typeof Color | undefined;
let DxfViewerClass: typeof DxfViewer | undefined;

let viewer: DxfViewer | null = null;

const containerRef = ref<HTMLElement>();
const showAll = ref(true);
const indeterminate = ref(false);
const layers = ref<DxfLayerItem[]>([]);

const currentProgress = ref<number>(0);
const progressText = ref<string>();
const viewerReady = ref<boolean>(false);

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

let currentEncoding: string = UTF_8_CHARSET;

watch(
  () => containerRef.value,
  (val) => {
    if (isNil(val)) {
      return;
    }

    if (isCurrent()) {
      try {
        if (isNil(viewer)) {
          initViewer(props.viewerOptions);
        }
      } catch (e) {
        if (isError(e)) {
          progressStatus.value = "error";
          emits("error", e);
        }
      }

      if (isNotNil(result.value) && isCurrent()) {
        loadDxf(result.value);
      }
    }
  },
  { immediate: true },
);

watch(
  () => props.viewerOptions,
  (val) => {
    if (isCurrent()) {
      if (isNotNil(DxfViewerClass) && isNotNil(containerRef.value)) {
        if (isNotNil(viewer)) {
          try {
            viewer?.Destroy();
            viewer = null;
          } catch (e) {
            console.warn("旧的 DxfViewer 实例销毁失败", e);
          }
        }

        try {
          initViewer(val);
        } catch (e) {
          if (isError(e)) {
            progressStatus.value = "error";
            emits("error", e);
          }
        }
      }

      if (isNotNil(result.value) && isCurrent()) {
        loadDxf(result.value);
      }
    }
  },
  { deep: true },
);

const loading = computed(
  () => currentProgress.value > 0 && currentProgress.value < 100,
);

function initViewer(options?: DxfViewerOptions) {
  if (isNil(DxfViewerClass) || isNil(containerRef.value)) {
    return;
  }

  viewer = new DxfViewerClass(containerRef.value, {
    ...(options ?? {}),
    clearColor: isNotNil(options?.clearColor)
      ? options?.clearColor
      : isNotNil(ThreeColorClass)
        ? new ThreeColorClass("#fff")
        : undefined,
    fileEncoding: currentEncoding,
  });

  viewer.Subscribe("loaded", () => {
    if (!isCurrent()) {
      return;
    }

    if (props.showAllLayers) {
      layers.value = Array.from(viewer?.GetLayers(true) ?? []).map(
        (layerInfo) => {
          const layer = {
            ...layerInfo,
            isVisible: layerInfo.visible,
          };

          if (!layer.isVisible) {
            viewer?.ShowLayer(layer.name, true);
            layer.isVisible = true;
          }

          return layer;
        },
      );

      showAll.value = true;
      indeterminate.value = false;
    } else {
      layers.value = Array.from(viewer?.GetLayers(true) ?? []).map(
        (layerInfo) => ({
          ...layerInfo,
          isVisible: layerInfo.visible,
        }),
      );

      showAll.value = layers.value.every((layer) => layer.isVisible);
      indeterminate.value =
        !showAll.value && layers.value.some((layer) => layer.isVisible);
    }

    currentProgress.value = 100;
    progressText.value = undefined;
    progressStatus.value = "success";
    viewerReady.value = true;

    emits("ready");
  });
}

async function loadDxf(source: Exclude<DxfViewerSource, string>) {
  if (isNil(viewer)) {
    return;
  }

  try {
    await viewer.Load({
      url: source.url,
      fonts: source.fonts,
      workerFactory: source.workerFactory,
      progressCbk: (
        phase: "font" | "fetch" | "parse" | "prepare",
        processedSize: number,
        totalSize: number,
      ) => {
        if (!isCurrent()) {
          return;
        }

        const percentage = getProgressPercentage(processedSize, totalSize);
        if (!Number.isNaN(percentage)) {
          currentProgress.value = percentage;
        }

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
        }

        emits("progress", phase, processedSize, totalSize);
      },
    });
  } catch (error) {
    if (isCurrent()) {
      viewerReady.value = true;
      progressStatus.value = "error";
      emits("error", isError(error) ? error : new Error(String(error)));
    }
  }
}

function handleToggleLayer(layer: DxfLayerItem, newState: boolean) {
  layer.isVisible = newState;
  viewer?.ShowLayer(layer.name, newState);
  showAll.value = layers.value.every((item) => item.isVisible);
  indeterminate.value =
    !showAll.value && layers.value.some((layer) => layer.isVisible);
}

function handleToggleAll(newState: boolean) {
  showAll.value = newState;
  indeterminate.value = false;
  for (const layer of layers.value) {
    if (layer.isVisible !== newState) {
      handleToggleLayer(layer, newState);
    }
  }
}

function getFileEncoding(
  src?: DxfViewerSource | string,
  defaultEncoding: string = UTF_8_CHARSET,
) {
  if (isString(src)) {
    return defaultEncoding;
  }
  if (isNotBlankString(src?.fileEncoding)) {
    return src.fileEncoding;
  }
  return defaultEncoding;
}

defineExpose({
  viewer,
});
</script>

<template>
  <div>
    <n-progress
      v-if="showProgressBar"
      v-show="loading || !viewerReady"
      class="pangju-progress-bar"
      type="line"
      :percentage="currentProgress"
      indicator-placement="inside"
      :height="progressBarHeight"
      :processing="progressStatus === 'default'"
      :status="progressStatus"
    >
      {{ progressText }}
    </n-progress>
    <n-layout
      v-if="showLayerList"
      :has-sider="showLayerList"
      class="pangju-wh-100"
    >
      <n-layout-sider
        :width="layerListWidth"
        bordered
        collapse-mode="width"
        :collapsed-width="15"
        show-trigger="arrow-circle"
        :show-collapsed-content="false"
      >
        <div class="pangju-wh-100">
          <slot name="layers">
            <div class="layer-list-title">图 层</div>
            <div v-show="layers.length > 0" class="show-all-layer">
              <n-checkbox
                v-model:checked="showAll"
                :indeterminate="indeterminate"
                label="全部图层"
                @update:checked="handleToggleAll"
              />
            </div>
            <n-scrollbar style="height: calc(100% - 18px - 32px - 20px - 4px)">
              <n-flex vertical align="start">
                <div
                  v-for="layer in layers"
                  :key="layer.name"
                  class="layer-list-item"
                >
                  <n-checkbox
                    v-model:checked="layer.isVisible"
                    @update:checked="handleToggleLayer(layer, $event)"
                  >
                    <n-ellipsis>
                      {{ layer.displayName }}
                    </n-ellipsis>
                  </n-checkbox>
                </div>
              </n-flex>
            </n-scrollbar>
          </slot>
        </div>
      </n-layout-sider>
      <n-layout-content class="pangju-wh-100">
        <div ref="containerRef" class="pangju-wh-100"></div>
      </n-layout-content>
    </n-layout>
    <div v-else ref="containerRef" class="pangju-wh-100"></div>
  </div>
</template>

<style lang="less" scoped>
.layer-list-title {
  padding: 16px;
  font-size: 16px;
  color: #757575;
  font-weight: bold;
  line-height: 18px;
}

.show-all-layer {
  display: flex;
  padding: 2px 16px;
  height: 20px;
}

.layer-list-item {
  display: flex;
  padding: 2px 16px;
}
</style>
