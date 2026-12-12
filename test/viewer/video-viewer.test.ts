import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { nextTick } from "vue";

import VideoViewer from "@/components/viewer/VideoViewer.vue";

const VIDEO =
  "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM/highest.mp4";
const POSTER = "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg";
// 与 story/VideoViewer.story.vue 里的字幕样本保持一致
const VTT = "https://vjs.zencdn.net/v/oceans.vtt";
const VTT_ZH = "https://example.com/oceans.zh.vtt";

// 与 story/VideoViewer.story.vue 里的 videoFixtures 保持一致
const videoFixtures = [
  {
    name: "Mux Demo",
    filename: "highest.mp4",
    mimeType: "video/mp4",
    source:
      "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM/highest.mp4",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
  {
    name: "Oceans",
    filename: "oceans.mp4",
    mimeType: "video/mp4",
    source: "https://vjs.zencdn.net/v/oceans.mp4",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
  {
    name: "Sintel Trailer",
    filename: "trailer.mp4",
    mimeType: "video/mp4",
    source: "https://media.w3.org/2010/05/sintel/trailer.mp4",
    poster: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
  },
];

type Wrapper = ReturnType<typeof mount>;

const mountVideo = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(VideoViewer, { props: { src: VIDEO, ...props } });
  await nextTick();
  return wrapper;
};

const findVideo = (wrapper: Wrapper) => wrapper.find("video");

const setMediaError = (wrapper: Wrapper, value: MediaError | null) => {
  Object.defineProperty(findVideo(wrapper).element, "error", {
    configurable: true,
    value,
  });
};

const firstError = (wrapper: Wrapper): unknown[] => {
  const events = wrapper.emitted("error") as unknown[][] | undefined;
  return events?.[0] ?? [];
};

const readyCount = (wrapper: Wrapper): number => {
  const events = wrapper.emitted("ready") as unknown[][] | undefined;
  return events?.length ?? 0;
};

describe("VideoViewer", () => {
  describe("结构", () => {
    it("渲染 video-player > video-skin > video", async () => {
      const wrapper = await mountVideo();

      expect(
        wrapper.find("video-player").find("video-skin").find("video").exists(),
      ).toBe(true);
    });

    it("video-player 与 video-skin 已注册为自定义元素", async () => {
      await mountVideo();

      expect(customElements.get("video-player")).toBeTruthy();
      expect(customElements.get("video-skin")).toBeTruthy();
    });

    it("视频元素带 playsinline，避免移动端全屏接管", async () => {
      const wrapper = await mountVideo();

      expect(findVideo(wrapper).attributes("playsinline")).toBeDefined();
    });

    it("布局落在 video-skin 上，video-player 不占盒子", async () => {
      const wrapper = await mountVideo();

      expect(wrapper.find("video-skin").classes()).toContain("video-skin");
    });

    it("根节点是 div，外部 class 有落点", async () => {
      const wrapper = mount(VideoViewer, {
        props: { src: VIDEO },
        attrs: { class: "pangju-wh-100" },
      });

      await nextTick();

      expect(wrapper.element.tagName).toBe("DIV");
      expect(wrapper.element.className).toContain("pangju-wh-100");
      expect(wrapper.find("video-player").exists()).toBe(true);
    });
  });

  describe("媒体地址", () => {
    it("字符串地址直接写入 video 的 src", async () => {
      const wrapper = await mountVideo();

      expect(findVideo(wrapper).attributes("src")).toBe(VIDEO);
    });

    it("UrlWithMimeType 取 url 写入，不会渲染成 [object Object]", async () => {
      const wrapper = await mountVideo({
        src: { url: VIDEO, mimeType: "video/mp4" },
      });

      expect(findVideo(wrapper).attributes("src")).toBe(VIDEO);
    });

    it("空字符串不写入 src，并报空地址", async () => {
      const wrapper = await mountVideo({ src: "" });

      expect(findVideo(wrapper).attributes("src")).toBeUndefined();

      const [error] = firstError(wrapper);

      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe("文件地址为空");
    });

    it("空白字符串按空地址处理", async () => {
      const wrapper = await mountVideo({ src: "   " });

      expect(findVideo(wrapper).attributes("src")).toBeUndefined();
      expect(firstError(wrapper)).toHaveLength(1);
    });

    it("对象地址的 url 为空时报空地址", async () => {
      const wrapper = await mountVideo({
        src: { url: "", mimeType: "video/mp4" },
      });

      expect(findVideo(wrapper).attributes("src")).toBeUndefined();
      expect(firstError(wrapper)).toHaveLength(1);
    });

    it("有效地址切成空地址时报一次错并清掉 src", async () => {
      const wrapper = await mountVideo();

      await wrapper.setProps({ src: "" });

      expect(findVideo(wrapper).attributes("src")).toBeUndefined();
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    it("空地址切成有效地址时写入 src，且不重复报错", async () => {
      const wrapper = await mountVideo({ src: "" });

      await wrapper.setProps({ src: VIDEO });

      expect(findVideo(wrapper).attributes("src")).toBe(VIDEO);
      expect(wrapper.emitted("error")).toHaveLength(1);
      expect(readyCount(wrapper)).toBe(0);
    });

    it.each(videoFixtures)(
      "$name：src 与 poster 都落到媒体元素上",
      async ({ source, poster }) => {
        const wrapper = await mountVideo({ src: source, poster });

        expect(findVideo(wrapper).attributes("src")).toBe(source);
        expect(findVideo(wrapper).attributes("poster")).toBe(poster);
      },
    );
  });

  describe("ready", () => {
    it("挂载后不立即 ready", async () => {
      const wrapper = await mountVideo();

      expect(wrapper.emitted("ready")).toBeUndefined();
    });

    it("canplay 触发 ready", async () => {
      const wrapper = await mountVideo();

      await findVideo(wrapper).trigger("canplay");

      expect(readyCount(wrapper)).toBe(1);
    });

    it("重复 canplay 只上报一次", async () => {
      const wrapper = await mountVideo();
      const video = findVideo(wrapper);

      await video.trigger("canplay");
      await video.trigger("canplay");

      expect(readyCount(wrapper)).toBe(1);
    });

    it("切换地址后重新可触发 ready", async () => {
      const wrapper = await mountVideo();

      await findVideo(wrapper).trigger("canplay");
      await wrapper.setProps({ src: "https://example.com/b.mp4" });
      await findVideo(wrapper).trigger("canplay");

      expect(readyCount(wrapper)).toBe(2);
    });

    it("切换地址后未 canplay 不额外上报", async () => {
      const wrapper = await mountVideo();

      await findVideo(wrapper).trigger("canplay");
      await wrapper.setProps({ src: "https://example.com/b.mp4" });

      expect(readyCount(wrapper)).toBe(1);
    });
  });

  describe("error", () => {
    it("透传媒体元素上的 MediaError", async () => {
      const wrapper = await mountVideo();
      const mediaError = { code: 4, message: "unsupported" } as MediaError;

      setMediaError(wrapper, mediaError);
      await findVideo(wrapper).trigger("error");

      expect(firstError(wrapper)[0]).toBe(mediaError);
    });

    it("没有 MediaError 时用 Error 兜底", async () => {
      const wrapper = await mountVideo();

      setMediaError(wrapper, null);
      await findVideo(wrapper).trigger("error");

      const [error] = firstError(wrapper);

      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe("视频资源加载失败");
    });
  });

  describe("poster 与 autoplay", () => {
    it("poster 透传到媒体元素", async () => {
      const wrapper = await mountVideo({ poster: POSTER });

      expect(findVideo(wrapper).attributes("poster")).toBe(POSTER);
    });

    it("默认不开启 autoplay", async () => {
      const wrapper = await mountVideo();

      expect(findVideo(wrapper).attributes("autoplay")).toBeUndefined();
    });

    it("autoplay 为 true 时开启 autoplay", async () => {
      const wrapper = await mountVideo({ autoplay: true });

      expect(findVideo(wrapper).attributes("autoplay")).toBeDefined();
    });
  });

  describe("字幕", () => {
    it("未传 subtitles 时不渲染 track，也不设置 crossorigin", async () => {
      const wrapper = await mountVideo();

      expect(wrapper.findAll("track")).toHaveLength(0);
      expect(findVideo(wrapper).attributes("crossorigin")).toBeUndefined();
    });

    it("单条字幕默认 kind 为 subtitles", async () => {
      const wrapper = await mountVideo({ subtitles: { src: VTT } });
      const tracks = wrapper.findAll("track");

      expect(tracks).toHaveLength(1);
      expect(tracks[0].attributes("kind")).toBe("subtitles");
      expect(tracks[0].attributes("src")).toBe(VTT);
      expect(tracks[0].attributes("default")).toBeUndefined();
    });

    it("kind / srclang / label / default 落到 track 上", async () => {
      const wrapper = await mountVideo({
        subtitles: {
          src: VTT,
          kind: "captions",
          srclang: "en",
          label: "English",
          default: true,
        },
      });
      const track = wrapper.find("track");

      expect(track.attributes()).toMatchObject({
        kind: "captions",
        src: VTT,
        srclang: "en",
        label: "English",
      });
      expect(track.attributes("default")).toBeDefined();
    });

    it("多条字幕按声明顺序渲染", async () => {
      const wrapper = await mountVideo({
        subtitles: [
          { src: VTT, kind: "captions", srclang: "en", label: "English" },
          { src: VTT_ZH, srclang: "zh-CN", label: "中文" },
        ],
      });
      const tracks = wrapper.findAll("track");

      expect(tracks).toHaveLength(2);
      expect(tracks[0].attributes("label")).toBe("English");
      expect(tracks[1].attributes("label")).toBe("中文");
      expect(tracks[1].attributes("srclang")).toBe("zh-CN");
      expect(tracks[1].attributes("kind")).toBe("subtitles");
    });

    it("空地址的字幕被丢弃，且不占用 default 名额", async () => {
      const wrapper = await mountVideo({
        subtitles: [
          { src: "  ", default: true },
          { src: VTT, default: true },
        ],
      });
      const tracks = wrapper.findAll("track");

      expect(tracks).toHaveLength(1);
      expect(tracks[0].attributes("src")).toBe(VTT);
      expect(tracks[0].attributes("default")).toBeDefined();
    });

    it("多条标记 default 时只保留第一条", async () => {
      const wrapper = await mountVideo({
        subtitles: [
          { src: VTT, default: true },
          { src: VTT_ZH, default: true },
        ],
      });
      const tracks = wrapper.findAll("track");

      expect(tracks[0].attributes("default")).toBeDefined();
      expect(tracks[1].attributes("default")).toBeUndefined();
    });

    it("crossorigin 落到媒体元素", async () => {
      const wrapper = await mountVideo({
        subtitles: { src: VTT },
        crossorigin: "anonymous",
      });

      expect(findVideo(wrapper).attributes("crossorigin")).toBe("anonymous");
    });

    it("挂载后增删 subtitles 同步 track", async () => {
      const wrapper = await mountVideo();

      await wrapper.setProps({ subtitles: { src: VTT, label: "English" } });

      expect(wrapper.findAll("track")).toHaveLength(1);

      await wrapper.setProps({ subtitles: undefined });

      expect(wrapper.findAll("track")).toHaveLength(0);
    });
  });

  describe("媒体属性", () => {
    it("默认不设置 preload / crossorigin / width / height", async () => {
      const wrapper = await mountVideo();
      const video = findVideo(wrapper);

      for (const name of ["preload", "crossorigin", "width", "height"]) {
        expect(video.attributes(name)).toBeUndefined();
      }
    });

    it("preload / width / height 落到媒体元素", async () => {
      const wrapper = await mountVideo({
        preload: "metadata",
        width: 640,
        height: 360,
      });
      const video = findVideo(wrapper);

      expect(video.attributes("preload")).toBe("metadata");
      expect(video.attributes("width")).toBe("640");
      expect(video.attributes("height")).toBe("360");
    });
  });

  describe("i18n", () => {
    it("media-i18n 已注册为自定义元素", async () => {
      await mountVideo();

      expect(customElements.get("media-i18n")).toBeTruthy();
    });

    it("默认用 zh-CN 包裹播放器", async () => {
      const wrapper = await mountVideo();
      const provider = wrapper.find("media-i18n");

      expect((provider.element as HTMLElement).lang).toBe("zh-CN");
      expect(provider.find("video-player").exists()).toBe(true);
    });

    it("language 覆盖 lang", async () => {
      const wrapper = await mountVideo({ language: "en" });

      expect((wrapper.find("media-i18n").element as HTMLElement).lang).toBe(
        "en",
      );
    });

    it("language 为空时不指定语言，跟随页面语言", async () => {
      const wrapper = await mountVideo({ language: "" });

      expect((wrapper.find("media-i18n").element as HTMLElement).lang).toBe("");
    });
  });

  describe("销毁", () => {
    it("卸载时不抛错", async () => {
      const wrapper = await mountVideo();

      expect(() => wrapper.unmount()).not.toThrow();
    });
  });
});
