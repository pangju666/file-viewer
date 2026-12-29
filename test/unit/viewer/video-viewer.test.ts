import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { nextTick } from "vue";
import { isPlainObject } from "es-toolkit/predicate";
import { videoFixtures } from "../../fixtures/video.ts";
// 预热 videojs 模块：组件内 onMounted 动态 import 命中缓存后即可注册自定义元素
import "@videojs/html/i18n";
import "@videojs/html/video/player";
import "@videojs/html/video/neutral-skin";
import "@videojs/html/media/hls-video";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import { SUPPORTED_VIDEO_MIME_TYPES } from "@/utils/constants.ts";

const VIDEO =
  "https://stream.mux.com/BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM/highest.mp4";
// 与 story/VideoViewer.story.vue 里的字幕样本保持一致
const VTT = "https://vjs.zencdn.net/v/oceans.vtt";
const VTT_ZH = "https://example.com/oceans.zh.vtt";
// 内联 data URL：jsdom 不解码真实视频字节，用例只校验地址落位与渲染分支
const MP4_DATA_URL = "data:video/mp4;base64,AAAA";

type Wrapper = ReturnType<typeof mount>;

const mountVideo = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(VideoViewer, { props: { source: VIDEO, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const findVideo = (wrapper: Wrapper) => wrapper.find("video");

const findHlsVideo = (wrapper: Wrapper) => wrapper.find("hls-video");

/** 读取 video-player 上的 poster 属性（poster 留在 player，不透传给内层 video） */
const playerPoster = (wrapper: Wrapper): string | undefined =>
  (
    wrapper.find("video-player").element as HTMLElement & {
      poster?: string;
    }
  ).poster;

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
    it("渲染 video-player > video-neutral-skin > video", async () => {
      const wrapper = await mountVideo();

      expect(
        wrapper
          .find("video-player")
          .find("video-neutral-skin")
          .find("video")
          .exists(),
      ).toBe(true);
    });

    it("video-player 与 video-neutral-skin 已注册为自定义元素", async () => {
      await mountVideo();

      expect(customElements.get("video-player")).toBeTruthy();
      expect(customElements.get("video-neutral-skin")).toBeTruthy();
    });

    it("视频元素带 playsinline，避免移动端全屏接管", async () => {
      const wrapper = await mountVideo();

      expect(findVideo(wrapper).attributes("playsinline")).toBeDefined();
    });

    it("布局落在 video-neutral-skin 上，video-player 不占盒子", async () => {
      const wrapper = await mountVideo();

      expect(wrapper.find("video-neutral-skin").classes()).toContain(
        "html-video-skin",
      );
    });

    it("根节点是 div，外部 class 有落点", async () => {
      const wrapper = mount(VideoViewer, {
        props: { source: VIDEO },
        attrs: { class: "pangju-wh-100" },
      });

      await flushPromises();
      await nextTick();

      expect(wrapper.element.tagName).toBe("DIV");
      expect(wrapper.element.className).toContain("pangju-wh-100");
      expect(wrapper.find("video-player").exists()).toBe(true);
    });
  });

  describe("标题", () => {
    it("传入标题时落到播放器的 content-title", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, title: "示例标题" },
      });

      expect(wrapper.find("video-player").attributes("content-title")).toBe(
        "示例标题",
      );
    });

    it("未传或空白标题时不设置 content-title", async () => {
      expect(
        (await mountVideo()).find("video-player").attributes("content-title"),
      ).toBeUndefined();
      expect(
        (await mountVideo({ source: { url: VIDEO, title: "   " } }))
          .find("video-player")
          .attributes("content-title"),
      ).toBeUndefined();
    });
  });

  describe("海报（poster）", () => {
    it("传入海报时落到 player 的 poster 属性", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, poster: "https://example.com/poster.jpg" },
      });

      expect(playerPoster(wrapper)).toBe("https://example.com/poster.jpg");
    });

    it("未传或空白海报时不设置 poster", async () => {
      expect(playerPoster(await mountVideo())).toBeUndefined();
      expect(
        playerPoster(
          await mountVideo({ source: { url: VIDEO, poster: "   " } }),
        ),
      ).toBeUndefined();
    });
  });

  describe("媒体地址", () => {
    it("字符串地址直接写入 video 的 src", async () => {
      const wrapper = await mountVideo();

      expect(findVideo(wrapper).attributes("src")).toBe(VIDEO);
    });

    it("空字符串不写入 source，并发出 empty-source", async () => {
      const wrapper = await mountVideo({ source: "" });

      expect(findVideo(wrapper).attributes("src")).toBeUndefined();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("空白字符串按空地址处理，不写入 source", async () => {
      const wrapper = await mountVideo({ source: "   " });

      expect(findVideo(wrapper).attributes("src")).toBeUndefined();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("有效地址切成空地址时清空 source 并发出 empty-source", async () => {
      const wrapper = await mountVideo();

      await wrapper.setProps({ source: "" });

      expect(findVideo(wrapper).attributes("src")).toBeUndefined();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("空地址切成有效地址时写入 source，且不补发错误", async () => {
      const wrapper = await mountVideo({ source: "" });

      await wrapper.setProps({ source: VIDEO });

      expect(findVideo(wrapper).attributes("src")).toBe(VIDEO);
      expect(wrapper.emitted("error")).toBeUndefined();
      expect(readyCount(wrapper)).toBe(0);
    });

    it("对象 source 缺少 url 时按空地址发出 empty-source", async () => {
      const wrapper = await mountVideo({
        source: { mimeType: "video/mp4" },
      });

      expect(findVideo(wrapper).attributes("src")).toBeUndefined();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("对象 source 的 url 为空白字符串时按空地址发出 empty-source", async () => {
      const wrapper = await mountVideo({
        source: { url: "   ", mimeType: "video/mp4" },
      });

      expect(findVideo(wrapper).attributes("src")).toBeUndefined();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it.each(videoFixtures)(
      "$filename：src 落到媒体元素上",
      async ({ source, mimeType, media }) => {
        const hls = media?.hls;
        const wrapper = await mountVideo({
          source: {
            url: source,
            mimeType,
            ...(hls == null ? {} : { hls }),
          },
        });
        const isHls = hls === true || isPlainObject(hls);
        const target = isHls ? findHlsVideo(wrapper) : findVideo(wrapper);

        expect(target.exists()).toBe(true);
        const targetSrc = isHls
          ? (target.element as HTMLElement & { src?: string }).src
          : target.attributes("src");
        expect(targetSrc).toBe(source);
      },
    );
  });

  describe("HLS（m3u8）", () => {
    it("hls 配置启用时渲染 hls-video 并写入 src，且不渲染普通 video", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, hls: true },
      });
      const hls = findHlsVideo(wrapper);

      expect(hls.exists()).toBe(true);
      expect((hls.element as HTMLElement & { src?: string }).src).toBe(VIDEO);
      expect(hls.findAll("track")).toHaveLength(0);
      expect(findVideo(wrapper).exists()).toBe(false);
    });

    it("非 hls 配置时不渲染 hls-video", async () => {
      const wrapper = await mountVideo();

      expect(findHlsVideo(wrapper).exists()).toBe(false);
    });

    it("hls 配置下 canplay 仍触发 ready", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, hls: true },
      });

      await findHlsVideo(wrapper).trigger("canplay");

      expect(readyCount(wrapper)).toBe(1);
    });

    it("hls 对象配置透传流媒体类型到播放器", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, hls: { streamType: "on-demand" } },
      });
      const hls = findHlsVideo(wrapper).element as HTMLElement & {
        src?: string;
        streamType?: string;
      };

      expect(hls.src).toBe(VIDEO);
      expect(hls.streamType).toBe("on-demand");
    });

    it("hls 对象未提供 streamType 时使用播放器默认类型", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, hls: {} },
      });
      const hls = findHlsVideo(wrapper).element as HTMLElement & {
        src?: string;
        streamType?: string;
      };

      expect(hls.src).toBe(VIDEO);
      expect(hls.streamType).toBe("unknown");
    });
  });

  describe("Data URL", () => {
    it("字符串 data URL 渲染普通 video，src 原样落位且不报错", async () => {
      const wrapper = await mountVideo({ source: MP4_DATA_URL });

      expect(findVideo(wrapper).exists()).toBe(true);
      expect(findVideo(wrapper).attributes("src")).toBe(MP4_DATA_URL);
      expect(findHlsVideo(wrapper).exists()).toBe(false);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("对象形态 data URL 取 url 写入 video，不渲染 hls-video", async () => {
      const wrapper = await mountVideo({
        source: { url: MP4_DATA_URL, mimeType: "video/mp4" },
      });

      expect(findVideo(wrapper).exists()).toBe(true);
      expect(findVideo(wrapper).attributes("src")).toBe(MP4_DATA_URL);
      expect(findHlsVideo(wrapper).exists()).toBe(false);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("data URL 触发 canplay 后正常发出 ready", async () => {
      const wrapper = await mountVideo({ source: MP4_DATA_URL });

      await findVideo(wrapper).trigger("canplay");

      expect(readyCount(wrapper)).toBe(1);
    });
  });

  describe("类型矩阵", () => {
    it.each(SUPPORTED_VIDEO_MIME_TYPES)(
      "%s：渲染普通 video 并写入 src，不进入 hls-video",
      async (mimeType) => {
        const wrapper = await mountVideo({
          source: { url: VIDEO, mimeType },
        });

        expect(findVideo(wrapper).exists()).toBe(true);
        expect(findVideo(wrapper).attributes("src")).toBe(VIDEO);
        expect(findHlsVideo(wrapper).exists()).toBe(false);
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
      await wrapper.setProps({ source: "https://example.com/b.mp4" });
      await findVideo(wrapper).trigger("canplay");

      expect(readyCount(wrapper)).toBe(2);
    });

    it("切换地址后未 canplay 不额外上报", async () => {
      const wrapper = await mountVideo();

      await findVideo(wrapper).trigger("canplay");
      await wrapper.setProps({ source: "https://example.com/b.mp4" });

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

    it("没有 MediaError 时不触发 error", async () => {
      const wrapper = await mountVideo();

      setMediaError(wrapper, null);
      await findVideo(wrapper).trigger("error");

      expect(firstError(wrapper)).toHaveLength(0);
    });

    it("报错后 ready 标志复位，再次 canplay 可重新触发 ready", async () => {
      const wrapper = await mountVideo();
      const video = findVideo(wrapper);

      await video.trigger("canplay");
      expect(readyCount(wrapper)).toBe(1);

      const mediaError = {
        code: 4,
        message: "MEDIA_ERR_SRC_NOT_SUPPORTED",
      } as unknown as MediaError;
      setMediaError(wrapper, mediaError);
      await video.trigger("error");
      expect(wrapper.emitted("error")).toEqual([[mediaError]]);

      // 错误终态复位 ready 标志：再次 canplay 应重新发出 ready
      await video.trigger("canplay");
      expect(readyCount(wrapper)).toBe(2);
    });
  });

  describe("autoplay", () => {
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
    it("未传 subtitles 时不渲染 track", async () => {
      const wrapper = await mountVideo();

      expect(wrapper.findAll("track")).toHaveLength(0);
    });

    it("单条字幕默认 kind 为 subtitles", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, subtitles: { src: VTT } },
      });
      const tracks = wrapper.findAll("track");

      expect(tracks).toHaveLength(1);
      expect(tracks[0].attributes("kind")).toBe("subtitles");
      expect(tracks[0].attributes("src")).toBe(VTT);
    });

    it("kind / srclang / label / default 落到 track 上", async () => {
      const wrapper = await mountVideo({
        source: {
          url: VIDEO,
          subtitles: {
            src: VTT,
            kind: "captions",
            srclang: "en",
            label: "English",
            default: true,
          },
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

    it("无 srclang 且 kind 缺省时兜底为默认轨道语言 zh", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, subtitles: { src: VTT } },
      });
      const track = wrapper.find("track");

      expect(track.attributes("kind")).toBe("subtitles");
      expect(track.attributes("srclang")).toBe("zh");
    });

    it("无 srclang 且 kind 为 captions 时不兜底轨道语言", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, subtitles: { src: VTT, kind: "captions" } },
      });
      const track = wrapper.find("track");

      expect(track.attributes("kind")).toBe("captions");
      expect(track.attributes("srclang")).toBeUndefined();
    });

    it("无 srclang 时按 trackDefaultLang 兜底轨道语言", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, subtitles: { src: VTT } },
        trackDefaultLang: "en",
      });
      const track = wrapper.find("track");

      expect(track.attributes("srclang")).toBe("en");
    });

    it("单条未标 default 时默认启用字幕轨道", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, subtitles: { src: VTT } },
      });
      const track = wrapper.find("track");

      expect(track.attributes("default")).toBeDefined();
    });

    it("defaultTrack 为 false 时单条未标 default 的字幕不作为默认轨道", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, subtitles: { src: VTT } },
        defaultTrack: false,
      });
      const track = wrapper.find("track");

      expect(track.attributes("default")).toBeUndefined();
    });

    it("多条字幕未标 default 时都不作为默认轨道", async () => {
      const wrapper = await mountVideo({
        source: {
          url: VIDEO,
          subtitles: [
            { src: VTT, label: "English" },
            { src: VTT_ZH, label: "中文" },
          ],
        },
      });
      const tracks = wrapper.findAll("track");

      expect(tracks[0].attributes("default")).toBeUndefined();
      expect(tracks[1].attributes("default")).toBeUndefined();
    });

    it("多条字幕按声明顺序渲染", async () => {
      const wrapper = await mountVideo({
        source: {
          url: VIDEO,
          subtitles: [
            { src: VTT, kind: "captions", srclang: "en", label: "English" },
            { src: VTT_ZH, srclang: "zh-CN", label: "中文" },
          ],
        },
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
        source: {
          url: VIDEO,
          subtitles: [
            { src: "  ", default: true },
            { src: VTT, default: true },
          ],
        },
      });
      const tracks = wrapper.findAll("track");

      expect(tracks).toHaveLength(1);
      expect(tracks[0].attributes("src")).toBe(VTT);
      expect(tracks[0].attributes("default")).toBeDefined();
    });

    it("多条标记 default 时只保留第一条", async () => {
      const wrapper = await mountVideo({
        source: {
          url: VIDEO,
          subtitles: [
            { src: VTT, default: true },
            { src: VTT_ZH, default: true },
          ],
        },
      });
      const tracks = wrapper.findAll("track");

      expect(tracks[0].attributes("default")).toBeDefined();
      expect(tracks[1].attributes("default")).toBeUndefined();
    });

    it("crossorigin 落到媒体元素", async () => {
      const wrapper = await mountVideo({
        source: { url: VIDEO, subtitles: { src: VTT } },
        crossorigin: "anonymous",
      });

      expect(findVideo(wrapper).attributes("crossorigin")).toBe("anonymous");
    });

    it("挂载后增删 subtitles 同步 track", async () => {
      const wrapper = await mountVideo();

      await wrapper.setProps({
        source: { url: VIDEO, subtitles: { src: VTT, label: "English" } },
      });

      expect(wrapper.findAll("track")).toHaveLength(1);

      await wrapper.setProps({ source: { url: VIDEO, subtitles: undefined } });

      expect(wrapper.findAll("track")).toHaveLength(0);
    });

    it("hls-video 分支内同步渲染字幕轨道", async () => {
      const wrapper = await mountVideo({
        source: {
          url: VIDEO,
          hls: true,
          subtitles: {
            src: VTT,
            kind: "captions",
            srclang: "en",
            label: "English",
          },
        },
      });
      const track = findHlsVideo(wrapper).find("track");

      expect(track.exists()).toBe(true);
      expect(track.attributes()).toMatchObject({
        kind: "captions",
        src: VTT,
        srclang: "en",
        label: "English",
      });
      expect(findVideo(wrapper).exists()).toBe(false);
    });
  });

  describe("媒体属性", () => {
    it("默认 preload 为 metadata、crossorigin 为 anonymous，width/height 不设置", async () => {
      const wrapper = await mountVideo();
      const video = findVideo(wrapper);

      expect(video.attributes("preload")).toBe("metadata");
      expect(video.attributes("crossorigin")).toBe("anonymous");
      expect(video.attributes("width")).toBeUndefined();
      expect(video.attributes("height")).toBeUndefined();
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

    it("loop 默认关闭，开启后落到媒体元素", async () => {
      expect(findVideo(await mountVideo()).attributes("loop")).toBeUndefined();
      expect(
        findVideo(await mountVideo({ loop: true })).attributes("loop"),
      ).toBeDefined();
    });

    it("muted 通过 DOM property 透传", async () => {
      const wrapper = await mountVideo({ muted: true });

      expect((findVideo(wrapper).element as HTMLVideoElement).muted).toBe(true);
    });
  });

  describe("i18n", () => {
    it("media-i18n 已注册为自定义元素", async () => {
      await mountVideo();

      expect(customElements.get("media-i18n")).toBeTruthy();
    });

    it("默认用 zh 包裹播放器", async () => {
      const wrapper = await mountVideo();
      const provider = wrapper.find("media-i18n");

      expect((provider.element as HTMLElement).lang).toBe("zh");
      expect(provider.find("video-player").exists()).toBe(true);
    });

    it("lang 覆盖默认语言", async () => {
      const wrapper = await mountVideo({ lang: "en" });

      expect((wrapper.find("media-i18n").element as HTMLElement).lang).toBe(
        "en",
      );
    });

    it("lang 为空时不指定语言，跟随页面语言", async () => {
      const wrapper = await mountVideo({ lang: "" });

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
