<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import "@/assets/css/pangju.css";
import type { VideoPreviewOptions } from "@/types/options.ts";
import type { UrlWithMimeType, VideoSubtitleTrack } from "@/types/common.ts";
import { getFileUrl, hasFileUrl } from "@/utils/utils.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { isNil, isPlainObject } from "es-toolkit/predicate";
import { m3u8MimeType } from "@/utils/constants.ts";

const props = withDefaults(
  defineProps<
    VideoPreviewOptions & {
      src: UrlWithMimeType | string;
      poster?: string;
      title?: string;
    }
  >(),
  {
    language: "zh-CN",
    subtitles: undefined,
    poster: undefined,
    title: undefined,
    /* video 标签原生属性 */
    autoplay: false,
    loop: false,
    muted: false,
    crossorigin: "anonymous",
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

    if (!hasFileUrl(newVal)) {
      emits("error", new Error("文件地址为空"));
    }
  },
  { deep: true },
);

onMounted(async () => {
  try {
    await import("@videojs/html/i18n");
    await import("@videojs/html/video/player");
    await import("@videojs/html/video/neutral-skin");
    if (isPlainObject(props.src) && props.src?.mimeType === m3u8MimeType) {
      await import("@videojs/html/media/hls-video");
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

const useVideoJs = ref<boolean | undefined>(undefined);

const readyEmitted = ref(false);

const subtitleTracks = computed<VideoSubtitleTrack[]>(() => {
  if (isNil(props.subtitles)) {
    return [];
  }

  const value = props.subtitles;
  const tracks = Array.isArray(value) ? value : [value];
  let defaultTaken = false;

  return tracks
    .filter((track) => isNotBlankString(track.src))
    .map((track) => {
      const isDefault = track.default === true && !defaultTaken;

      if (isDefault) {
        defaultTaken = true;
      }

      return {
        ...track,
        kind: track.kind ?? "subtitles",
        default: isDefault,
      };
    });
});

const isM3u8 = computed(() => {
  return isPlainObject(props.src) && props.src?.mimeType === m3u8MimeType;
});

const videoSource = computed(() => getFileUrl(props.src));

const handleCanPlay = () => {
  if (readyEmitted.value) {
    return;
  }

  readyEmitted.value = true;
  emits("ready");
};

const handleVideoError = (event: Event) => {
  const mediaError = (event.currentTarget as HTMLVideoElement | null)?.error;

  emits("error", mediaError ?? new Error("视频资源加载失败"));
};
</script>

<template>
  <div class="video-viewer">
    <media-i18n v-if="useVideoJs === true" :lang="props.language">
      <video-player
        :content-title="isNotBlankString(title) ? title : undefined"
        :poster="isNotBlankString(poster) ? poster : undefined"
      >
        <video-neutral-skin class="html-video-skin">
          <hls-video
            v-if="isM3u8"
            :src="videoSource"
            :autoplay="autoplay"
            :preload="preload"
            :loop="loop"
            :muted="muted"
            :crossorigin="crossorigin"
            :width="width"
            :height="height"
            playsinline
            @canplay="handleCanPlay"
            @error="handleVideoError"
          >
            <track
              v-for="track in subtitleTracks"
              :key="`${track.src}-${track.kind}`"
              :kind="track.kind"
              :src="track.src"
              :srclang="track.srclang"
              :label="track.label"
              :default="track.default"
            />
          </hls-video>
          <video
            v-else
            :src="videoSource"
            :autoplay="autoplay"
            :preload="preload"
            :loop="loop"
            :muted="muted"
            :crossorigin="crossorigin"
            :width="width"
            :height="height"
            playsinline
            @canplay="handleCanPlay"
            @error="handleVideoError"
          >
            <track
              v-for="track in subtitleTracks"
              :key="`${track.src}-${track.kind}`"
              :kind="track.kind"
              :src="track.src"
              :srclang="track.srclang"
              :label="track.label"
              :default="track.default"
            />
          </video>
        </video-neutral-skin>
      </video-player>
    </media-i18n>
    <video
      v-else-if="useVideoJs === false"
      :src="videoSource"
      :poster="isNotBlankString(poster) ? poster : undefined"
      :autoplay="autoplay"
      :preload="preload"
      :loop="loop"
      class="pangju-wh-100"
      controls
      :muted="muted"
      :crossorigin="crossorigin"
      :width="width"
      :height="height"
      playsinline
      @canplay="handleCanPlay"
      @error="handleVideoError"
    >
      <track
        v-for="track in subtitleTracks"
        :key="`${track.src}-${track.kind}`"
        :kind="track.kind"
        :src="track.src"
        :srclang="track.srclang"
        :label="track.label"
        :default="track.default"
      />
    </video>
  </div>
</template>

<style lang="less" scoped>
.video-viewer {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;

  .html-video-skin {
    display: block;
    width: 100%;
    height: 100%;
    aspect-ratio: 16 / 9;
  }

  .html-video-skin:not(:defined) {
    visibility: hidden;
  }
}
</style>
