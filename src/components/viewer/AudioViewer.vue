<script lang="ts" setup>
import { computed, onMounted, ref, watch } from "vue";
import { NImage, NIcon, NEllipsis } from "naive-ui";
import { MusicalNotes } from "@vicons/ionicons5";
import type { AudioPreviewOptions } from "@/types/options.ts";
import "@/assets/css/pangju.css";
import { isNotNil } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";

const props = withDefaults(
  defineProps<
    AudioPreviewOptions & {
      src: string;
      title?: string;
      cover?: string;
    }
  >(),
  {
    title: undefined,
    cover: undefined,
    coverHeight: 180,
    coverSize: undefined,
    coverObjectFit: "cover",
    coverFallbackSrc: undefined,
    coverFallbackIcon: MusicalNotes,
    autoplay: false,
    controls: true,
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

    if (!isNotBlankString(newVal)) {
      emits("error", new Error("音频地址为空"));
      return;
    }
  },
);

const hasCover = computed(() => isNotBlankString(props.cover));
const coverDimension = computed(() => props.coverSize ?? props.coverHeight);

const playing = ref(false);
const readyEmitted = ref(false);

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

function handleError(e: Event) {
  const error: MediaError | null = (e.currentTarget as HTMLAudioElement)?.error;
  if (isNotNil(error)) {
    emits("error", error);
  }
}

onMounted(() => {
  if (!isNotBlankString(props.src)) {
    emits("error", new Error("音频地址为空"));
  }
});
</script>

<template>
  <div class="audio-viewer">
    <n-image
      v-if="hasCover"
      :src="cover"
      :style="{
        marginBottom: `${coverDimension / 2}px`,
        animationPlayState: playing ? 'running' : 'paused',
      }"
      :object-fit="coverObjectFit"
      :height="coverDimension"
      :width="coverDimension"
      preview-disabled
      class="cover cover-animation"
    >
      <template #error>
        <img
          v-if="coverFallbackSrc"
          :src="coverFallbackSrc"
          :height="coverDimension"
          :width="coverDimension"
          :style="{ objectFit: coverObjectFit }"
        />
        <n-icon
          v-else
          :size="coverDimension / 2"
          :component="coverFallbackIcon"
        />
      </template>
    </n-image>
    <n-icon
      v-else
      :size="coverDimension / 2"
      :style="{
        marginBottom: `${coverDimension / 2}px`,
      }"
      :component="coverFallbackIcon"
    />
    <n-ellipsis v-if="isNotBlankString(title)" class="pangju-mb-10">
      <span class="title">{{ title }}</span>
    </n-ellipsis>
    <audio
      :src="isNotBlankString(src) ? src : undefined"
      :controls="controls"
      :autoplay="autoplay"
      class="pangju-w-100"
      :preload="preload"
      @play="handleAudioPlay"
      @pause="handleAudioPause"
      @canplay="handleAudioCanplay"
      @error="handleError"
    />
  </div>
</template>

<style scoped lang="less">
.audio-viewer {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 5%;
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
    border-radius: 999px;
  }

  .cover-animation {
    animation: pangju-audio-viewer-cover-rotate 5s linear infinite;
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
