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
import type { DxfLayerItem, DxfViewerSource } from "@/types/common.ts";
import "@/assets/css/pangju.css";
import type { DxfViewer } from "dxf-viewer";
import type { Color } from "three";
import { isNil, isNotNil, isString } from "es-toolkit/predicate";
import { getFileUrl } from "@/utils/utils.ts";
import { utf8Charset } from "@/utils/constants.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";

const props = withDefaults(defineProps<DxfViewerProps>(), {
  showProgressBar: true,
  showLayerList: true,
  showAllLayers: false,
  layerListWidth: 300,
  progressBarHeight: undefined,
  fonts: () => [],
  workerFactory: null,
  viewerOptions: undefined,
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

const { isCurrent } = useSourceLoader<DxfViewerSource | string, void>({
  source: () => props.source,
  isEmptySource: (src) => isNil(getFileUrl(src)),
  onEmptySource: () => {
    emits("empty-source");
  },
  onReset: (src) => {
    progressText.value = undefined;
    currentProgress.value = 0;
    progressStatus.value = "default";
    showAll.value = true;
    layers.value = [];
    pendingUrl = undefined;

    const encoding = getFileEncoding(src);
    if (currentEncoding !== encoding) {
      currentEncoding = encoding;

      dxfViewer?.Destroy();
      dxfViewer = null;

      if (isNotNil(dxfContainerRef.value)) {
        initViewer();
      }
    } else {
      dxfViewer?.Clear();
    }
  },
  onMounted: async () => {
    try {
      ThreeColorClass = (await import("three")).Color;
    } catch (e) {
      emits("module-load-failed", "three", e);
    }

    try {
      DxfViewerClass = (await import("dxf-viewer")).DxfViewer;
      hasDxfViewer.value = true;
    } catch (e) {
      hasDxfViewer.value = false;
      emits("module-load-failed", "dxf-viewer", e);
      return false;
    }

    currentEncoding = getFileEncoding(props.source);

    if (isNotNil(dxfContainerRef.value)) {
      initViewer();
    }

    return true;
  },
  load: async (src) => {
    const fileUrl = getFileUrl(src);
    if (isNil(fileUrl)) {
      return;
    }

    if (isNotNil(dxfViewer)) {
      await loadDxf(fileUrl);
    } else {
      pendingUrl = fileUrl;
    }
  },
  onError: (error) => {
    progressStatus.value = "error";

    emits("error", error instanceof Error ? error : new Error(String(error)));
  },
});

onUnmounted(() => {
  dxfViewer?.Destroy();
  dxfViewer = null;
});

const hasDxfViewer = ref<boolean>(false);

let ThreeColorClass: typeof Color | undefined;
let DxfViewerClass: typeof DxfViewer | undefined;

let dxfViewer: DxfViewer | null = null;

const dxfContainerRef = ref<HTMLElement>();
const showAll = ref(true);
const layers = ref<DxfLayerItem[]>([]);

const currentProgress = ref<number>(0);
const progressText = ref<string>();

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

let currentEncoding: string = utf8Charset;

let pendingUrl: string | undefined;

watch(
  () => dxfContainerRef.value,
  (val) => {
    if (isNil(val)) {
      return;
    }

    initViewer();

    if (isNotNil(pendingUrl)) {
      const url = pendingUrl;
      pendingUrl = undefined;
      loadDxf(url);
    }
  },
  { immediate: true },
);

const loading = computed(
  () => currentProgress.value > 0 && currentProgress.value < 100,
);

function initViewer() {
  if (
    isNil(DxfViewerClass) ||
    isNil(dxfContainerRef.value) ||
    isNotNil(dxfViewer)
  ) {
    return;
  }

  dxfViewer = new DxfViewerClass(dxfContainerRef.value, {
    ...(props.viewerOptions ?? {
      clearColor: isNotNil(ThreeColorClass)
        ? new ThreeColorClass("#fff")
        : undefined,
      autoResize: true,
      colorCorrection: true,
      sceneOptions: {
        wireframeMesh: true,
      },
    }),
    fileEncoding: currentEncoding,
  });

  dxfViewer.Subscribe("loaded", () => {
    if (!isCurrent()) {
      return;
    }

    if (props.showAllLayers) {
      layers.value = Array.from(dxfViewer?.GetLayers(true) ?? []).map(
        (layerInfo) => {
          const layer = {
            ...layerInfo,
            isVisible: layerInfo.visible,
          };

          if (!layer.isVisible) {
            dxfViewer?.ShowLayer(layer.name, true);
            layer.isVisible = true;
          }

          return layer;
        },
      );

      showAll.value = true;
    } else {
      layers.value = Array.from(dxfViewer?.GetLayers(true) ?? []).map(
        (layerInfo) => ({
          ...layerInfo,
          isVisible: layerInfo.visible,
        }),
      );

      showAll.value = layers.value.every((layer) => layer.isVisible);
    }

    currentProgress.value = 100;
    progressText.value = undefined;

    emits("ready");
  });
}

async function loadDxf(dxfUrl: string) {
  try {
    if (!isCurrent() || isNil(dxfViewer)) {
      return;
    }

    await dxfViewer.Load({
      url: dxfUrl,
      fonts: props.fonts,
      workerFactory: props.workerFactory,
      progressCbk: (
        phase: "font" | "fetch" | "parse" | "prepare",
        processedSize: number,
        totalSize: number,
      ) => {
        if (!isCurrent()) {
          return;
        }

        if (Number.isFinite(totalSize) && totalSize > 0) {
          const percentage = (processedSize / totalSize) * 100;
          currentProgress.value = Math.min(Math.floor(percentage), 100);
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
          }
        }

        emits("progress", phase, processedSize, totalSize);
      },
    });
  } catch (error) {
    if (!isCurrent()) {
      return;
    }

    progressStatus.value = "error";
    emits("error", error instanceof Error ? error : new Error(String(error)));
  }
}

function handleToggleLayer(layer: DxfLayerItem, newState: boolean) {
  layer.isVisible = newState;
  dxfViewer?.ShowLayer(layer.name, newState);
  showAll.value = layers.value.every((item) => item.isVisible);
}

function handleToggleAll(newState: boolean) {
  showAll.value = newState;
  for (const layer of layers.value) {
    if (layer.isVisible !== newState) {
      handleToggleLayer(layer, newState);
    }
  }
}

function getFileEncoding(
  src?: DxfViewerSource | string,
  defaultEncoding: string = utf8Charset,
) {
  if (isString(src)) {
    return defaultEncoding;
  }
  if (isNotBlankString(src?.fileEncoding)) {
    return src.fileEncoding;
  }
  return defaultEncoding;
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
    <n-layout
      v-if="hasDxfViewer"
      :has-sider="showLayerList"
      class="pangju-wh-100"
    >
      <n-layout-sider v-if="showLayerList" :width="layerListWidth" bordered>
        <div class="pangju-wh-100">
          <div class="layer-list-title">图 层</div>
          <div v-show="layers.length > 0" class="show-all-layer">
            <n-checkbox
              v-model:checked="showAll"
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
        </div>
      </n-layout-sider>
      <n-layout-content class="pangju-wh-100">
        <div ref="dxfContainerRef" class="pangju-wh-100"></div>
      </n-layout-content>
    </n-layout>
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
