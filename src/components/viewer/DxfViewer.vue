<script lang="ts" setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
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
import type { DxfPreviewOptions } from "@/types/options.ts";
import type { DxfLayerItem, UrlWithFileEncoding } from "@/types/common.ts";
import "@/assets/css/pangju.css";
import type { DxfViewer } from "dxf-viewer";
import type { Color } from "three";
import { isNil, isNotNil } from "es-toolkit/predicate";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";

const props = withDefaults(
  defineProps<
    DxfPreviewOptions & {
      src: UrlWithFileEncoding | string;
    }
  >(),
  {
    showProgressBar: true,
    showLayerList: true,
    showAllLayers: false,
    layerListWidth: 300,
    progressBarHeight: undefined,
    fonts: () => [],
    workerFactory: null,
    viewerOptions: undefined,
  },
);

const emits = defineEmits<{
  (e: "ready"): void;
  (e: "error", error: Error): void;
  (
    e: "progress",
    phase: "font" | "fetch" | "parse" | "prepare",
    processedSize: number,
    totalSize: number,
  ): void;
}>();

watch(
  () => props.src,
  (newVal, oldVal) => {
    if (isNil(DxfViewerClass)) {
      return;
    }

    const fileUrl = getFileUrl(newVal);
    if (isNil(fileUrl)) {
      emits("error", new Error("文件地址为空"));
      return;
    }

    const oldFileEncoding = getFileEncoding(oldVal);
    const newFileEncoding = getFileEncoding(newVal);
    if (oldFileEncoding !== newFileEncoding) {
      dxfViewer?.Destroy();
      dxfViewer = null;

      if (isNotNil(dxfContainerRef.value)) {
        nextTick(() => {
          initViewer(newFileEncoding);

          loadDxf(fileUrl);
        });
      }
    } else {
      clearDxf();

      loadDxf(fileUrl);
    }
  },
  { deep: true },
);

const hasDxfViewer = ref<boolean>(false);

let ThreeColorClass: typeof Color | undefined;
let DxfViewerClass: typeof DxfViewer | undefined;

let dxfViewer: DxfViewer | null = null;

const dxfContainerRef = ref<HTMLElement>();
const showAll = ref(true);
const layers = ref<DxfLayerItem[]>([]);

const currentProgress = ref<number>(0);
const status = ref<string>();

const loading = computed(
  () => currentProgress.value > 0 && currentProgress.value < 100,
);

function initViewer(fileEncoding: string) {
  if (isNil(DxfViewerClass)) {
    return;
  }

  dxfViewer = new DxfViewerClass(dxfContainerRef.value as HTMLElement, {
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
    fileEncoding,
  });

  dxfViewer.Subscribe("loaded", () => {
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
    status.value = undefined;

    emits("ready");
  });
}

function loadDxf(dxfUrl: string) {
  dxfViewer
    ?.Load({
      url: dxfUrl,
      fonts: props.fonts,
      workerFactory: props.workerFactory,
      progressCbk: (
        phase: "font" | "fetch" | "parse" | "prepare",
        processedSize: number,
        totalSize: number,
      ) => {
        if (Number.isFinite(totalSize) && totalSize > 0) {
          const percentage = (processedSize / totalSize) * 100;
          currentProgress.value = Math.min(Math.floor(percentage), 100);
        }

        if (currentProgress.value === 100) {
          status.value = undefined;
        } else {
          switch (phase) {
            case "font":
              status.value = "正在加载字体...";
              break;
            case "prepare":
              status.value = "准备渲染数据...";
              break;
            case "fetch":
              status.value = "正在加载文件...";
              break;
            case "parse":
              status.value = "正在解析文件...";
              break;
          }
        }

        emits("progress", phase, processedSize, totalSize);
      },
    })
    .catch((reason) => {
      clearDxf();

      emits(
        "error",
        reason instanceof Error ? reason : new Error(String(reason)),
      );
    });
}

function clearDxf() {
  status.value = undefined;
  currentProgress.value = 0;
  showAll.value = true;
  layers.value = [];

  dxfViewer?.Clear();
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

onMounted(async () => {
  try {
    ThreeColorClass = (await import("three")).Color;
  } catch (e) {
    const error = e instanceof Error ? e : new Error(String(e));
    console.warn("three 模块加载失败", error);
  }

  try {
    DxfViewerClass = (await import("dxf-viewer")).DxfViewer;
    hasDxfViewer.value = true;
  } catch (e) {
    hasDxfViewer.value = false;

    const error = e instanceof Error ? e : new Error(String(e));
    console.error("dxf-viewer 模块加载失败", error);
  }

  if (isNotNil(DxfViewerClass)) {
    const fileUrl = getFileUrl(props.src);

    if (isNil(fileUrl)) {
      emits("error", new Error("文件地址为空"));
      return;
    }

    nextTick(() => {
      initViewer(getFileEncoding(props.src));

      loadDxf(fileUrl);
    });
  }
});

onUnmounted(() => {
  dxfViewer?.Destroy();
  dxfViewer = null;
});
</script>

<template>
  <div v-if="hasDxfViewer">
    <div v-if="showProgressBar" style="position: relative">
      <n-progress
        v-show="loading || !!status"
        class="progress-bar"
        type="line"
        :percentage="currentProgress"
        indicator-placement="inside"
        :height="progressBarHeight"
        :border-radius="0"
        processing
      >
        {{ status }}
      </n-progress>
    </div>
    <n-layout :has-sider="showLayerList" class="pangju-wh-100">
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

.progress-bar {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 9999;
}
</style>
