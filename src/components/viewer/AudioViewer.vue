<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import { NImage, NIcon, NEllipsis } from "naive-ui";
import { MusicalNote } from "@vicons/ionicons5";
import type { AudioViewerProps } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isNotNil, isPlainObject } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { getFileUrl, hasFileUrl } from "@/utils/utils.ts";

const props = withDefaults(defineProps<AudioViewerProps>(), {
  coverSize: 180,
  coverObjectFit: "cover",
  coverFallbackSrc: undefined,
  coverFallbackIcon: MusicalNote,
  coverPlaceholderIcon: MusicalNote,
  lang: "zh",
  showCover: true,
  showTitle: true,
  /* audio 标签原生属性 */
  autoplay: false,
  crossorigin: "anonymous",
  loop: false,
  muted: false,
  preload: "metadata",
});

const emits = defineEmits<{
  /** 音频预览就绪 */
  (e: "ready"): void;
  /** 音频加载出错，`error` 为原生媒体错误对象 */
  (e: "error", error: MediaError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

watch(
  () => props.source,
  async (newVal) => {
    readyEmitted.value = false;
    playing.value = false;

    if (!hasFileUrl(newVal)) {
      emits("empty-source");
    }
  },
  { deep: true },
);

const useVideoJs = ref<boolean | undefined>(undefined);

onMounted(async () => {
  try {
    await import("@videojs/html/i18n");
    await import("@videojs/html/audio/player");
    await import("@videojs/html/audio/skin");
    await import("@videojs/html/media/hls-audio");

    useVideoJs.value = true;
  } catch (e) {
    useVideoJs.value = false;
    emits("module-load-failed", "@videojs/html", e);
  }

  if (!hasFileUrl(props.source)) {
    emits("empty-source");
  }
});

const playing = ref(false);

const readyEmitted = ref(false);

const isHls = computed(() => {
  return (
    isPlainObject(props.source) &&
    (props.source?.hls === true || isPlainObject(props.source?.hls))
  );
});

const source = computed(() => getFileUrl(props.source));

const hlsStreamType = computed(() => {
  if (
    isPlainObject(props.source) &&
    isPlainObject(props.source?.hls) &&
    isNotBlankString(props.source?.hls?.streamType)
  ) {
    return props.source?.hls?.streamType;
  }
  return undefined;
});

const cover = computed(() =>
  isPlainObject(props.source) && isNotBlankString(props.source?.cover)
    ? props.source?.cover
    : undefined,
);

const title = computed(() =>
  isPlainObject(props.source) && isNotBlankString(props.source?.title)
    ? props.source?.title
    : undefined,
);

const coverStyle = computed(() => ({
  animationPlayState:
    readyEmitted.value && playing.value ? "running" : "paused",
}));

const coverErrorImageStyle = computed(() => ({
  objectFit: props.coverObjectFit,
}));

function handleAudioCanplay() {
  if (readyEmitted.value) {
    return;
  }
  readyEmitted.value = true;

  emits("ready");
}

const handleAudioPlay = () => {
  playing.value = true;
};

const handleAudioPause = () => {
  playing.value = false;
};

function handleAudioError(e: Event) {
  readyEmitted.value = false;

  const error: MediaError | null = (e.currentTarget as HTMLAudioElement)?.error;
  if (isNotNil(error)) {
    emits("error", error);
  }
}
</script>

<template>
  <div class="audio-viewer">
    <slot v-if="showCover" name="cover" :cover="cover">
      <n-image
        :src="cover"
        :style="coverStyle"
        :object-fit="coverObjectFit"
        :height="coverSize"
        :width="coverSize"
        preview-disabled
        class="cover"
      >
        <template #error>
          <img
            v-if="isNotBlankString(coverFallbackSrc)"
            :src="coverFallbackSrc"
            :height="coverSize"
            :width="coverSize"
            :style="coverErrorImageStyle"
          />
          <n-icon v-else :size="coverSize" :component="coverFallbackIcon" />
        </template>
        <template #placeholder>
          <n-icon :size="coverSize" :component="coverPlaceholderIcon" />
        </template>
      </n-image>
    </slot>
    <slot
      v-if="isNotBlankString(title) && showTitle"
      name="title"
      :title="title"
    >
      <n-ellipsis style="margin-bottom: 20px">
        <span class="title">{{ title }}</span>
      </n-ellipsis>
    </slot>
    <media-i18n v-if="useVideoJs === true" :lang="props.lang">
      <audio-player class="pangju-w-100">
        <audio-skin class="html-audio-skin">
          <hls-audio
            v-if="isHls"
            :src="source"
            :stream-type="hlsStreamType"
            :autoplay="autoplay"
            :preload="preload"
            :crossorigin="crossorigin"
            :muted="muted"
            :loop="loop"
            @play="handleAudioPlay"
            @pause="handleAudioPause"
            @canplay="handleAudioCanplay"
            @error="handleAudioError"
          >
          </hls-audio>
          <audio
            v-else
            :src="source"
            :autoplay="autoplay"
            :preload="preload"
            :crossorigin="crossorigin"
            :muted="muted"
            :loop="loop"
            @play="handleAudioPlay"
            @pause="handleAudioPause"
            @canplay="handleAudioCanplay"
            @error="handleAudioError"
          ></audio>
        </audio-skin>
      </audio-player>
    </media-i18n>
    <audio
      v-else-if="useVideoJs === false"
      :src="source"
      :autoplay="autoplay"
      class="pangju-w-100"
      controls
      :preload="preload"
      :crossorigin="crossorigin"
      :muted="muted"
      :loop="loop"
      @play="handleAudioPlay"
      @pause="handleAudioPause"
      @canplay="handleAudioCanplay"
      @error="handleAudioError"
    ></audio>
  </div>
</template>

<style scoped lang="less">
.audio-viewer {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  padding: 15px;

  .title {
    font-size: 24px;
    text-align: center;
    color: #3c3c3c;
    line-height: 30px;
    font-weight: bold;
  }

  .cover {
    display: block;
    margin-bottom: 30px;
    border-radius: 999px;
    animation: pangju-audio-viewer-cover-rotate 5s linear infinite;
  }

  .html-audio-skin {
    display: block;
    width: 100%;
  }

  @keyframes pangju-audio-viewer-cover-rotate {
    0% {
      transform: rotate(0deg);
    }

    100% {
      transform: rotate(360deg);
    }
  }
}
</style>
