<script lang="ts" setup>
import { onUnmounted, ref, watch } from "vue";
import "@/assets/css/pangju.css";
import type { SphereImageViewerProps } from "@/types/options.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import {
  isError,
  isNil,
  isNotNil,
  isPlainObject,
  isEmptyObject,
  isString,
} from "es-toolkit/predicate";
import type {
  AdapterConstructor,
  UpdatableViewerConfig,
  Viewer,
} from "@photo-sphere-viewer/core";
import type { SphereImageViewerSource } from "@/types/common.ts";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import { PHOTO_SPHERE_VIEWER_LANG_CN } from "@/utils/constants";

const props = withDefaults(defineProps<SphereImageViewerProps>(), {
  adapter: undefined,
  viewerOptions: () => ({
    lang: PHOTO_SPHERE_VIEWER_LANG_CN,
  }),
});

const emits = defineEmits<{
  /** 图片预览就绪 */
  (e: "ready"): void;
  /** 图片加载出错 */
  (e: "error", error: Error): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
  /** 全景图加载进度，`progressPercentage` 为进度百分比（0~100） */
  (e: "progress", progressPercentage: number): void;
}>();

const { isCurrent, result } = useSourceLoader<
  SphereImageViewerSource | string | Record<string, unknown>,
  SphereImageViewerSource
>({
  source: () => props.source,
  isEmptySource: (source) => {
    if (isNil(props.adapter)) {
      if (isPlainObject(source)) {
        return !isNotBlankString(source.panorama);
      } else {
        return !isNotBlankString(source);
      }
    }

    let id: string;
    if (Array.isArray(props.adapter)) {
      id = (props.adapter[0] as AdapterConstructor & { id: string }).id;
    } else {
      id = (props.adapter as AdapterConstructor & { id: string }).id;
    }

    if (id === "equirectangular" || id === "dual-fisheye") {
      if (isPlainObject(source)) {
        return !isNotBlankString(source.panorama);
      }
      return !isNotBlankString(source);
    } else {
      if (isPlainObject(source)) {
        return (
          !isPlainObject(source.panorama) || isEmptyObject(source.panorama)
        );
      }
      return !isPlainObject(source) || isEmptyObject(source);
    }
  },
  onEmptySource: () => {
    if (isCurrent()) {
      if (isNil(props.adapter)) {
        viewer?.setPanorama("").catch(() => {});
        emits("empty-source");
        return;
      }

      let id: string;
      if (Array.isArray(props.adapter)) {
        id = (props.adapter[0] as AdapterConstructor & { id: string }).id;
      } else {
        id = (props.adapter as AdapterConstructor & { id: string }).id;
      }

      if (id === "equirectangular" || id === "dual-fisheye") {
        viewer?.setPanorama("").catch(() => {});
        emits("empty-source");
        return;
      } else {
        viewer?.setPanorama({}).catch(() => {});
        emits("empty-source");
        return;
      }
    }
  },
  onMounted: async () => {
    try {
      ViewerClass = (await import("@photo-sphere-viewer/core")).Viewer;
      await import("@photo-sphere-viewer/core/index.css");
      return true;
    } catch (e) {
      emits("module-load-failed", "@photo-sphere-viewer/core", e);
      return false;
    }
  },
  load: (source) => {
    if (isPlainObject(source) && isNotNil(source.panorama)) {
      return source as SphereImageViewerSource;
    } else {
      return { panorama: source };
    }
  },
  onReady: async (result, _source, isCurrent) => {
    if (isNil(containerRef.value)) {
      return;
    }

    if (isCurrent()) {
      if (isNil(viewer)) {
        initViewer(
          containerRef.value,
          isCurrent,
          props.viewerOptions,
          result,
          props.adapter,
        );
      } else {
        await updateViewer(result, isCurrent);
      }
    }
  },
  onError: (error) => {
    if (isCurrent() && isError(error)) {
      emits("error", error);
    }
  },
});

onUnmounted(() => {
  if (isNotNil(viewer)) {
    try {
      viewer?.destroy();
      viewer = null;
    } catch (e) {
      console.warn("Viewer 实例销毁失败", e);
    }
  }
});

let ViewerClass: typeof Viewer | undefined;

let viewer: Viewer | null = null;

const containerRef = ref<HTMLElement>();

watch(
  () => containerRef.value,
  (val) => {
    if (
      isNotNil(val) &&
      isNil(viewer) &&
      isNotNil(result.value) &&
      isCurrent()
    ) {
      try {
        initViewer(
          val,
          isCurrent,
          props.viewerOptions,
          result.value,
          props.adapter,
        );
      } catch (e) {
        if (isError(e)) {
          emits("error", e);
        }
      }
    }
  },
  { immediate: true },
);

watch(
  () => props.viewerOptions,
  (val) => {
    if (isCurrent()) {
      if (isNotNil(viewer)) {
        try {
          viewer?.destroy();
          viewer = null;
        } catch (e) {
          console.warn("旧的 Viewer 实例销毁失败", e);
        }
      }

      if (isNotNil(containerRef.value) && isNotNil(result.value)) {
        try {
          initViewer(
            containerRef.value,
            isCurrent,
            val,
            result.value,
            props.adapter,
          );
        } catch (e) {
          if (isError(e)) {
            emits("error", e);
          }
        }
      }
    }
  },
  { deep: true },
);

watch(
  () => props.adapter,
  (val) => {
    if (isCurrent()) {
      if (isNotNil(viewer)) {
        try {
          viewer?.destroy();
          viewer = null;
        } catch (e) {
          console.warn("旧的 Viewer 实例销毁失败", e);
        }
      }

      if (isNotNil(containerRef.value) && isNotNil(result.value)) {
        try {
          initViewer(
            containerRef.value,
            isCurrent,
            props.viewerOptions,
            result.value,
            val,
          );
        } catch (e) {
          if (isError(e)) {
            emits("error", e);
          }
        }
      }
    }
  },
);

function initViewer(
  container: HTMLElement,
  isCurrent: () => boolean,
  config?: Partial<UpdatableViewerConfig>,
  source?: SphereImageViewerSource,
  adapter?: AdapterConstructor | [AdapterConstructor, never],
) {
  if (isNotNil(ViewerClass)) {
    viewer = new ViewerClass({
      ...getViewerOptions(config, source),
      adapter: adapter,
      container: container,
      panorama: source?.panorama,
    });

    viewer.addEventListener(
      "ready",
      () => {
        if (!isCurrent()) {
          return;
        }

        emits("ready");
      },
      { once: true },
    );

    viewer.addEventListener("panorama-error", (event) => {
      if (isCurrent() && isError(event.error)) {
        emits("error", event.error);
      }
    });

    viewer.addEventListener("load-progress", (event) => {
      if (isCurrent() && isNotNil(event.progress)) {
        emits("progress", event.progress);
      }
    });
  }
}

async function updateViewer(
  source: SphereImageViewerSource,
  isCurrent: () => boolean,
) {
  viewer?.setOptions(getViewerOptions(props.viewerOptions, source));

  const ready = await viewer?.setPanorama(source?.panorama);
  if (ready && isCurrent()) {
    emits("ready");
  }
}

function getViewerOptions(
  config?: Partial<UpdatableViewerConfig>,
  source?: SphereImageViewerSource,
) {
  return {
    ...(config ?? {}),
    caption: isNotBlankString(source?.caption) ? source?.caption : undefined,
    description: isNotBlankString(source?.description)
      ? source?.description
      : undefined,
    downloadName: isNotBlankString(source?.downloadName)
      ? source?.downloadName
      : undefined,
    downloadUrl: isNotBlankString(source?.downloadUrl)
      ? source?.downloadUrl
      : isString(source?.panorama)
        ? source?.panorama
        : undefined,
  };
}
</script>

<template>
  <div>
    <div ref="containerRef" class="pangju-wh-100"></div>
  </div>
</template>
