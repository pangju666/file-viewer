import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// 组件内 onMounted 会动态 import @videojs/html 模块；这里 mock 成加载失败，
// 进入 useVideoJs === false 的兜底原生 <audio> 分支
vi.mock("@videojs/html/i18n", () => Promise.reject(new Error("mock load fail")));
vi.mock("@videojs/html/audio/player", () => ({}));
vi.mock("@videojs/html/audio/skin", () => ({}));
vi.mock("@videojs/html/media/hls-audio", () => ({}));

import AudioViewer from "@/components/viewer/AudioViewer.vue";

const AUDIO_SRC = "https://example.com/song.mp3";

type Wrapper = ReturnType<typeof mount>;

const mountAudio = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(AudioViewer, { props: { source: AUDIO_SRC, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const findAudio = (wrapper: Wrapper) => wrapper.find("audio");

const readyCount = (wrapper: Wrapper): number =>
  (wrapper.emitted("ready") as unknown[][] | undefined)?.length ?? 0;

describe("AudioViewer 兜底分支（videojs 加载失败）", () => {
  it("渲染兜底原生 audio，src 落位且不挂播放器组件", async () => {
    const wrapper = await mountAudio();
    const audio = findAudio(wrapper);

    expect(audio.exists()).toBe(true);
    expect(audio.attributes("src")).toBe(AUDIO_SRC);
    expect(audio.attributes("controls")).toBeDefined();
    expect(audio.attributes("preload")).toBe("metadata");
    expect(audio.attributes("crossorigin")).toBe("anonymous");
    expect(audio.classes()).toContain("pangju-w-100");
    expect(wrapper.find("audio-player").exists()).toBe(false);
    expect(wrapper.find("hls-audio").exists()).toBe(false);

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@videojs/html");
    expect(error).toBeInstanceOf(Error);
  });

  it("兜底 audio 触发 canplay 后发出 ready", async () => {
    const wrapper = await mountAudio();

    await findAudio(wrapper).trigger("canplay");

    expect(readyCount(wrapper)).toBe(1);
  });

  it("兜底 audio 报错时透传 MediaError", async () => {
    const wrapper = await mountAudio();
    const mediaError = {
      code: 4,
      message: "MEDIA_ERR_SRC_NOT_SUPPORTED",
    } as unknown as MediaError;

    Object.defineProperty(findAudio(wrapper).element, "error", {
      value: mediaError,
      configurable: true,
    });
    await findAudio(wrapper).trigger("error");

    expect(wrapper.emitted("error")).toEqual([[mediaError]]);
  });
});
