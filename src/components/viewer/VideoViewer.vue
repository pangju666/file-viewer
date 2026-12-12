<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import "@videojs/html/video/player";
import "@videojs/html/video/neutral-skin";
import "@videojs/html/i18n";
import type {
  VideoPreviewOptions,
  VideoSubtitleTrack,
} from "@/types/options.ts";
import { hasFileUrl } from "@/utils/utils.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { isNil } from "es-toolkit/predicate";

const props = withDefaults(
  defineProps<
    VideoPreviewOptions & {
      src: string;
      poster?: string;
    }
  >(),
  {
    language: "zh-CN",
    autoplay: false,
    subtitles: undefined,
    poster: undefined,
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
);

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

onMounted(() => {
  if (!hasFileUrl(props.src)) {
    emits("error", new Error("文件地址为空"));
  }
});
</script>

<template>
  <div>
    <media-i18n :lang="props.language">
      <video-player>
        <video-neutral-skin class="video-skin">
          <video
            :src="isNotBlankString(src) ? src : undefined"
            :poster="poster"
            :autoplay="autoplay"
            :preload="preload"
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
  </div>
</template>

<style lang="less" scoped>
.video-skin {
  display: block;
  width: 100%;
  height: 100%;
  aspect-ratio: 16 / 9;
}

.video-skin:not(:defined) {
  visibility: hidden;
}
</style>
