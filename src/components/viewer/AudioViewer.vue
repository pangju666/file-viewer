<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import { NImage, NIcon, NEllipsis } from "naive-ui";
import { MusicalNote } from "@vicons/ionicons5";
import type { AudioPreviewOptions } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isNotNil, isPlainObject } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { m3u8MimeType } from "@/utils/constants.ts";
import type { UrlWithMimeType } from "@/types/common.ts";
import { getFileUrl, hasFileUrl } from "@/utils/utils.ts";

const props = withDefaults(
  defineProps<
    AudioPreviewOptions & {
      src: UrlWithMimeType | string;
      title?: string;
      cover?: string;
    }
  >(),
  {
    title: undefined,
    cover: undefined,
    coverSize: 180,
    coverObjectFit: "cover",
    coverFallbackSrc: undefined,
    coverFallbackIcon: MusicalNote,
    coverPlaceholderIcon: MusicalNote,
    language: "zh-CN",
    /* audio 标签原生属性 */
    autoplay: false,
    crossorigin: "anonymous",
    loop: false,
    muted: false,
    preload: "metadata",
  },
);

const emits = defineEmits<{
  (e: "ready"): void;
  (e: "error", error: Error | MediaError): void;
}>();

watch(
  () => props.src,
  (newVal) => {
    readyEmitted.value = false;
    playing.value = false;

    if (!hasFileUrl(newVal)) {
      emits("error", new Error("文件地址为空"));
      return;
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
    if (isPlainObject(props.src) && props.src?.mimeType === m3u8MimeType) {
      await import("@videojs/html/media/hls-audio");
    }

    useVideoJs.value = true;
  } catch (e) {
    useVideoJs.value = false;

    const error = e instanceof Error ? e : new Error(String(e));
    console.warn("@videojs/html 模块加载失败", error);
  }

  if (!hasFileUrl(props.src)) {
    emits("error", new Error("文件地址为空"));
  }
});

const playing = ref(false);
const readyEmitted = ref(false);

const isM3u8 = computed(() => {
  return isPlainObject(props.src) && props.src?.mimeType === m3u8MimeType;
});

const audioSource = computed(() => getFileUrl(props.src));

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
  const error: MediaError | null = (e.currentTarget as HTMLAudioElement)?.error;
  if (isNotNil(error)) {
    emits("error", error);
  }
}
</script>

<template>
  <div class="audio-viewer">
    <n-image
      :src="isNotBlankString(cover) ? cover : undefined"
      :style="{
        animationPlayState: playing ? 'running' : 'paused',
      }"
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
          :style="{ objectFit: coverObjectFit }"
        />
        <n-icon v-else :size="coverSize" :component="coverFallbackIcon" />
      </template>
      <template #placeholder>
        <n-icon :size="coverSize" :component="coverPlaceholderIcon" />
      </template>
    </n-image>
    <n-ellipsis v-if="isNotBlankString(title)" style="margin-bottom: 20px">
      <span class="title">{{ title }}</span>
    </n-ellipsis>
    <media-i18n v-if="useVideoJs === true" :lang="props.language">
      <audio-player class="pangju-w-100">
        <audio-skin class="html-audio-skin">
          <hls-audio
            v-if="isM3u8"
            :src="audioSource"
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
            :src="audioSource"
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
      :src="audioSource"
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
