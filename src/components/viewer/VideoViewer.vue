<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import "@/assets/css/pangju.css";
import type { VideoViewerProps } from "@/types/options.ts";
import type { VideoSubtitleTrack } from "@/types/common.ts";
import { getFileUrl, hasFileUrl } from "@/utils/utils.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { isNil, isNotNil, isPlainObject } from "es-toolkit/predicate";

const props = withDefaults(defineProps<VideoViewerProps>(), {
  lang: "zh",
  trackDefaultLang: "zh",
  defaultTrack: true,
  showPoster: true,
  showTitle: true,
  /* video 标签原生属性 */
  autoplay: false,
  loop: false,
  muted: false,
  crossorigin: "anonymous",
  preload: "metadata",
});

const emits = defineEmits<{
  /** 视频预览就绪 */
  (e: "ready"): void;
  /** 视频加载出错，`error` 为原生媒体错误对象 */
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

    if (!hasFileUrl(newVal)) {
      emits("empty-source");
    }
  },
  { deep: true },
);

onMounted(async () => {
  try {
    await import("@videojs/html/i18n");
    await import("@videojs/html/video/player");
    await import("@videojs/html/video/neutral-skin");
    await import("@videojs/html/media/hls-video");

    useVideoJs.value = true;
  } catch (e) {
    useVideoJs.value = false;
    emits("module-load-failed", "@videojs/html", e);
  }

  if (!hasFileUrl(props.source)) {
    emits("empty-source");
  }
});

const useVideoJs = ref<boolean | undefined>(undefined);

const readyEmitted = ref(false);

const subtitleTracks = computed(() => {
  if (!isPlainObject(props.source) || isNil(props.source?.subtitles)) {
    return [];
  }

  let subtitles: VideoSubtitleTrack[] = [];
  if (Array.isArray(props.source.subtitles)) {
    subtitles = props.source.subtitles;
  } else if (isPlainObject(props.source.subtitles)) {
    subtitles = [props.source.subtitles];
  }

  let defaultTrack = false;

  subtitles = subtitles
    .filter((subtitleTrack) => isNotBlankString(subtitleTrack?.src))
    .map((subtitleTrack) => {
      const isDefault = subtitleTrack.default === true && !defaultTrack;

      if (isDefault) {
        defaultTrack = true;
      }

      return {
        ...subtitleTrack,
        kind: isNotBlankString(subtitleTrack.kind)
          ? subtitleTrack.kind
          : "subtitles",
        srclang: isNotBlankString(subtitleTrack.srclang)
          ? subtitleTrack.srclang
          : !isNotBlankString(subtitleTrack.kind) ||
              subtitleTrack.kind === "subtitles"
            ? props.trackDefaultLang
            : undefined,
        default: isDefault,
      };
    });

  if (subtitles.length === 1 && !subtitles[0].default) {
    subtitles[0].default = props.defaultTrack;
  }

  return subtitles;
});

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

const poster = computed(() =>
  isPlainObject(props.source) && isNotBlankString(props.source?.poster)
    ? props.source?.poster
    : undefined,
);

const title = computed(() =>
  props.showTitle &&
  isPlainObject(props.source) &&
  isNotBlankString(props.source?.title)
    ? props.source?.title
    : undefined,
);

const handleCanPlay = () => {
  if (readyEmitted.value) {
    return;
  }

  readyEmitted.value = true;
  emits("ready");
};

const handleVideoError = (e: Event) => {
  readyEmitted.value = false;

  const error: MediaError | null = (e.currentTarget as HTMLVideoElement)?.error;
  if (isNotNil(error)) {
    emits("error", error);
  }
};
</script>

<template>
  <div class="video-viewer">
    <media-i18n v-if="useVideoJs === true" :lang="props.lang">
      <video-player :content-title="title" :poster="poster">
        <!-- eslint-disable-next-line vue/no-deprecated-slot-attribute -->
        <div v-if="!showPoster" slot="poster"></div>
        <video-neutral-skin class="html-video-skin">
          <hls-video
            v-if="isHls"
            :src="source"
            :stream-type="hlsStreamType"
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
            :src="source"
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
      :src="source"
      :poster="poster"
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
