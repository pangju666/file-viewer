import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// 组件内 onMounted 会动态 import @videojs/html 模块；这里 mock 成加载失败，
// 进入 useVideoJs === false 的兜底原生 <video> 分支
vi.mock("@videojs/html/i18n", () => Promise.reject(new Error("mock load fail")));
vi.mock("@videojs/html/video/player", () => ({}));
vi.mock("@videojs/html/video/neutral-skin", () => ({}));
vi.mock("@videojs/html/media/hls-video", () => ({}));

import VideoViewer from "@/components/viewer/VideoViewer.vue";

const VIDEO = "https://example.com/a.mp4";
const VTT = "https://vjs.zencdn.net/v/oceans.vtt";

type Wrapper = ReturnType<typeof mount>;

const mountVideo = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(VideoViewer, { props: { source: VIDEO, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const findVideo = (wrapper: Wrapper) => wrapper.find("video");

const readyCount = (wrapper: Wrapper): number =>
  (wrapper.emitted("ready") as unknown[][] | undefined)?.length ?? 0;

describe("VideoViewer 兜底分支（videojs 加载失败）", () => {
  it("渲染兜底原生 video，src 与 poster 落位且不挂播放器组件", async () => {
    const wrapper = await mountVideo({ source: { url: VIDEO, poster: "https://example.com/poster.jpg" } });
    const video = findVideo(wrapper);

    expect(video.exists()).toBe(true);
    expect(video.attributes("src")).toBe(VIDEO);
    expect(video.attributes("poster")).toBe("https://example.com/poster.jpg");
    expect(video.attributes("controls")).toBeDefined();
    expect(video.attributes("preload")).toBe("metadata");
    expect(video.attributes("crossorigin")).toBe("anonymous");
    expect(video.attributes("playsinline")).toBeDefined();
    expect(video.classes()).toContain("pangju-wh-100");
    expect(wrapper.find("video-player").exists()).toBe(false);
    expect(wrapper.find("hls-video").exists()).toBe(false);

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@videojs/html");
    expect(error).toBeInstanceOf(Error);
  });

  it("兜底 video 内同步渲染字幕轨道", async () => {
    const wrapper = await mountVideo({
      source: { url: VIDEO, subtitles: { src: VTT, kind: "captions", srclang: "en", label: "English" } },
    });
    const track = findVideo(wrapper).find("track");

    expect(track.exists()).toBe(true);
    expect(track.attributes()).toMatchObject({
      kind: "captions",
      src: VTT,
      srclang: "en",
      label: "English",
    });
  });

  it("兜底 video 触发 canplay 后发出 ready", async () => {
    const wrapper = await mountVideo();

    await findVideo(wrapper).trigger("canplay");

    expect(readyCount(wrapper)).toBe(1);
  });

  it("兜底 video 报错时透传 MediaError", async () => {
    const wrapper = await mountVideo();
    const mediaError = { code: 4, message: "unsupported" } as MediaError;

    Object.defineProperty(findVideo(wrapper).element, "error", {
      value: mediaError,
      configurable: true,
    });
    await findVideo(wrapper).trigger("error");

    expect(wrapper.emitted("error")).toEqual([[mediaError]]);
  });
});
