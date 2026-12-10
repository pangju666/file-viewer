<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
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
import { DxfViewer } from "dxf-viewer";
import { Color } from "three";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { utf8Charset } from "@/utils/constants.ts";
import type { DxfLayerItem, DxfPreviewOptions } from "@/types/options.ts";
import "@/assets/css/pangju.css";

const props = withDefaults(
  defineProps<
    DxfPreviewOptions & {
      src: string;
    }
  >(),
  {
    showProgressBar: true,
    showLayerList: true,
    layerListWidth: 300,
    fonts: () => [],
    dxfViewerOptions: () => ({
      fileEncoding: utf8Charset,
      clearColor: new Color("#fff"),
      autoResize: true,
      colorCorrection: true,
      sceneOptions: {
        wireframeMesh: true,
      },
    }),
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
  (newVal) => {
    reset();

    if (!isNotBlankString(newVal)) {
      emits("error", new Error("DXF文件地址为空"));
      return;
    }

    loadDxf(newVal);
  },
);

let dxfViewer: DxfViewer | null = null;

const dxfContainerRef = ref<HTMLElement>();
const showAll = ref(true);
const layers = ref<DxfLayerItem[]>([]);

function initViewer() {
  dxfViewer = new DxfViewer(
    dxfContainerRef.value as HTMLElement,
    props.dxfViewerOptions,
  );

  dxfViewer.Subscribe("loaded", () => {
    layers.value = Array.from(dxfViewer?.GetLayers(true) ?? []).map(
      (layer) => ({
        ...layer,
        isVisible: layer.visible,
      }),
    );
    showAll.value = layers.value.every((layer) => layer.isVisible);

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
      //workerFactory: DxfViewer.SetupWorker()
    })
    .catch((reason) => {
      reset();

      emits(
        "error",
        reason instanceof Error ? reason : new Error(String(reason)),
      );
    });
}

function reset() {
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

const currentProgress = ref<number>(0);
const status = ref<string>();

const loading = computed(
  () => currentProgress.value > 0 && currentProgress.value < 100,
);

onMounted(() => {
  initViewer();

  if (!isNotBlankString(props.src)) {
    emits("error", new Error("DXF文件地址为空"));
    return;
  }

  loadDxf(props.src);
});

onUnmounted(() => {
  dxfViewer?.Destroy();
  dxfViewer = null;
});
</script>

<template>
  <div>
    <div v-if="showProgressBar" style="position: relative">
      <n-progress
        v-show="loading || !!status"
        class="progress-bar"
        type="line"
        :percentage="currentProgress"
        indicator-placement="inside"
        processing
      >
        {{ status }}
      </n-progress>
    </div>
    <n-layout :has-sider="showLayerList" class="pangju-wh-100">
      <n-layout-sider v-if="showLayerList" :width="layerListWidth" bordered>
        <div class="pangju-wh-100">
          <div class="layer-list-title">图 层</div>
          <n-scrollbar style="max-height: calc(100% - 18px - 16px - 16px)">
            <div v-show="layers.length > 0" class="layer-list-item">
              <n-checkbox
                v-model:checked="showAll"
                label="全部图层"
                @update:checked="handleToggleAll"
              />
            </div>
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
      <n-layout-content>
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
