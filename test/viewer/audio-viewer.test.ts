import { flushPromises, mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
import { describe, expect, it } from "vitest";
import { audioFixtures } from "../fixtures/audio.ts";
// 预热 videojs 模块：组件内 onMounted 动态 import 命中缓存后即可注册自定义元素
import "@videojs/html/i18n";
import "@videojs/html/audio/player";
import "@videojs/html/audio/skin";
import "@videojs/html/media/hls-audio";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import {
  m3u8MimeType,
  supportedAudioMimeTypes,
} from "@/utils/constants.ts";

const AUDIO_SRC = "https://example.com/song.mp3";
const COVER_SRC = "https://example.com/cover.png";
// 内联 data URL：jsdom 不解码真实音频字节，用例只校验地址落位与渲染分支
const MP3_DATA_URL = "data:audio/mpeg;base64,SUQzBAAAAA";

type Wrapper = Awaited<ReturnType<typeof mountAudio>>;

const mountAudio = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(AudioViewer, {
    props: { src: AUDIO_SRC, ...props },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const mountWithCover = async (props: Record<string, unknown> = {}) =>
  mountAudio({ cover: COVER_SRC, ...props });

const findAudio = (wrapper: Wrapper) => wrapper.find("audio");

const findHlsAudio = (wrapper: Wrapper) => wrapper.find("hls-audio");

/** 触发封面图片的 error 事件，让 NImage 切换到 #error 插槽 */
const triggerCoverError = async (wrapper: Wrapper): Promise<void> => {
  await flushPromises();
  await wrapper.find(".n-image img").trigger("error");
  await flushPromises();
};

const firstError = (wrapper: Wrapper): unknown[] => {
  const events = wrapper.emitted("error") as unknown[][] | undefined;
  return events?.[0] ?? [];
};

const readyCount = (wrapper: Wrapper): number =>
  (wrapper.emitted("ready") as unknown[][] | undefined)?.length ?? 0;

describe("AudioViewer", () => {
  describe("结构与媒体地址", () => {
    it("渲染 media-i18n > audio-player > audio-skin > audio", async () => {
      const wrapper = await mountAudio();
      const i18n = wrapper.find("media-i18n");

      expect(i18n.exists()).toBe(true);
      expect(
        i18n.find("audio-player").find("audio-skin").find("audio").exists(),
      ).toBe(true);
    });

    it("字符串地址直接写入 audio 的 src", async () => {
      const wrapper = await mountAudio();

      expect(findAudio(wrapper).attributes("src")).toBe(AUDIO_SRC);
    });

    it("空白 src 不写入属性，避免解析成文档地址", async () => {
      const audio = (await mountAudio({ src: "   " })).find("audio");

      expect(audio.exists()).toBe(true);
      expect(audio.attributes("src")).toBeUndefined();
    });
  });

  describe("媒体属性", () => {
    it("默认不自动播放，可通过 props 开启", async () => {
      expect(
        findAudio(await mountAudio()).attributes("autoplay"),
      ).toBeUndefined();
      expect(
        findAudio(await mountAudio({ autoplay: true })).attributes("autoplay"),
      ).toBeDefined();
    });

    it("preload 默认 metadata，可覆盖", async () => {
      expect((await mountAudio()).find("audio").attributes("preload")).toBe(
        "metadata",
      );
      expect(
        (await mountAudio({ preload: "none" }))
          .find("audio")
          .attributes("preload"),
      ).toBe("none");
    });

    it("crossorigin 透传到音频元素", async () => {
      const wrapper = await mountAudio({ crossorigin: "anonymous" });

      expect(findAudio(wrapper).attributes("crossorigin")).toBe("anonymous");
    });

    it("loop 默认关闭，开启后落到音频元素", async () => {
      const wrapper = await mountAudio();

      expect(findAudio(wrapper).attributes("loop")).toBeUndefined();
      expect(
        (await mountAudio({ loop: true })).find("audio").attributes("loop"),
      ).toBeDefined();
    });

    it("muted 通过 DOM property 透传", async () => {
      const wrapper = await mountAudio({ muted: true });

      expect((findAudio(wrapper).element as HTMLAudioElement).muted).toBe(true);
    });
  });

  describe("标题", () => {
    it("渲染标题", async () => {
      expect(
        (await mountAudio({ title: "Suzume No Tojimari" }))
          .find(".title")
          .text(),
      ).toBe("Suzume No Tojimari");
    });

    it("未传或空白标题时不渲染", async () => {
      expect((await mountAudio()).find(".title").exists()).toBe(false);
      expect((await mountAudio({ title: "   " })).find(".title").exists()).toBe(
        false,
      );
    });
  });

  describe("封面尺寸", () => {
    it("默认无封面时占位图标边长等于 coverSize", async () => {
      const wrapper = await mountAudio();
      const cover = wrapper.find(".cover");
      const icon = wrapper.find(".n-icon");

      expect(cover.exists()).toBe(true);
      expect(icon.attributes("style")).toContain("font-size: 180px");
    });

    it("有封面时渲染图片，宽高同为封面尺寸", async () => {
      const wrapper = await mountWithCover();

      expect(wrapper.find(".n-image").exists()).toBe(true);
      expect(wrapper.find(".n-image img").attributes("src")).toBe(COVER_SRC);
      expect(wrapper.find(".n-image img").attributes("width")).toBe("180");
      expect(wrapper.find(".n-image img").attributes("height")).toBe("180");
    });

    it("coverObjectFit 透传给封面图片", async () => {
      const wrapper = await mountWithCover({ coverObjectFit: "contain" });

      expect(wrapper.find(".n-image img").attributes("style")).toContain(
        "object-fit: contain",
      );
    });

    it("封面禁用大图预览", async () => {
      const wrapper = await mountWithCover();

      expect(wrapper.find(".n-image").classes()).toContain(
        "n-image--preview-disabled",
      );
    });

    it("cover 为空白字符串时走占位图标，不渲染有效封面", async () => {
      const wrapper = await mountAudio({ cover: "   " });
      const img = wrapper.find(".n-image img");

      // NImage 内部总会挂一个隐藏 img，这里只校验它没有有效封面地址
      expect(img.exists()).toBe(true);
      expect(img.attributes("src")).toBeUndefined();
      expect(wrapper.find(".n-image .n-icon").exists()).toBe(true);
    });
  });

  describe("封面兜底", () => {
    it("加载失败且未配置兜底图时显示默认图标", async () => {
      const wrapper = await mountWithCover({ coverSize: 200 });

      await triggerCoverError(wrapper);

      const icon = wrapper.find(".n-image .n-icon");
      expect(icon.exists()).toBe(true);
      expect(icon.attributes("style")).toContain("font-size: 200px");
      expect(icon.find("svg").exists()).toBe(true);
    });

    it("加载失败时优先使用 coverFallbackSrc，且按正方形渲染", async () => {
      const wrapper = await mountWithCover({
        coverSize: 260,
        coverFallbackSrc: "https://example.com/fallback.png",
        coverObjectFit: "contain",
      });

      await triggerCoverError(wrapper);

      const fallback = wrapper.find(
        '.n-image img[src="https://example.com/fallback.png"]',
      );
      expect(fallback.exists()).toBe(true);
      expect(fallback.attributes("height")).toBe("260");
      expect(fallback.attributes("width")).toBe("260");
      expect(fallback.attributes("style")).toContain("object-fit: contain");
    });

    it("支持自定义兜底图标组件", async () => {
      const CustomIcon = {
        render: () => h("span", { class: "custom-icon" }),
      };
      const wrapper = await mountWithCover({ coverFallbackIcon: CustomIcon });

      await triggerCoverError(wrapper);

      expect(wrapper.find(".n-image .custom-icon").exists()).toBe(true);
    });
  });

  describe("封面占位", () => {
    it("支持自定义占位图标组件", async () => {
      const CustomPlaceholder = {
        render: () => h("span", { class: "custom-placeholder-icon" }),
      };
      const wrapper = await mountWithCover({
        coverPlaceholderIcon: CustomPlaceholder,
      });

      expect(wrapper.find(".n-image .custom-placeholder-icon").exists()).toBe(
        true,
      );
    });
  });

  describe("事件", () => {
    it("挂载后不立即发出 ready", async () => {
      const wrapper = await mountAudio();

      expect(wrapper.emitted("ready")).toBeUndefined();
    });

    it("音频可播放时触发 ready", async () => {
      const wrapper = await mountAudio();

      await findAudio(wrapper).trigger("canplay");

      expect(readyCount(wrapper)).toBe(1);
    });

    it("重复 canplay 只触发一次 ready", async () => {
      const wrapper = await mountAudio();
      const audio = findAudio(wrapper);

      await audio.trigger("canplay");
      await audio.trigger("canplay");
      await audio.trigger("canplay");

      expect(readyCount(wrapper)).toBe(1);
    });

    it("切换 src 后 ready 可再次触发", async () => {
      const wrapper = await mountAudio();

      await findAudio(wrapper).trigger("canplay");
      expect(readyCount(wrapper)).toBe(1);

      await wrapper.setProps({ src: "https://example.com/other.mp3" });
      await findAudio(wrapper).trigger("canplay");

      expect(readyCount(wrapper)).toBe(2);
    });

    it("切换地址后未 canplay 不额外上报 ready", async () => {
      const wrapper = await mountAudio();

      await findAudio(wrapper).trigger("canplay");
      await wrapper.setProps({ src: "https://example.com/other.mp3" });

      expect(readyCount(wrapper)).toBe(1);
    });

    it("音频报错时透传 MediaError", async () => {
      const wrapper = await mountAudio();
      const audio = findAudio(wrapper).element as HTMLAudioElement;
      const mediaError = {
        code: 4,
        message: "MEDIA_ERR_SRC_NOT_SUPPORTED",
      } as unknown as MediaError;
      Object.defineProperty(audio, "error", {
        value: mediaError,
        configurable: true,
      });

      await findAudio(wrapper).trigger("error");

      expect(wrapper.emitted("error")).toEqual([[mediaError]]);
    });

    it("音频元素没有 error 对象时不触发 error", async () => {
      const wrapper = await mountAudio();

      await findAudio(wrapper).trigger("error");

      expect(wrapper.emitted("error")).toBeUndefined();
    });
  });

  describe("HLS（m3u8）", () => {
    it("mimeType 为 m3u8 时渲染 hls-audio 并写入 src，且不渲染普通 audio", async () => {
      const wrapper = await mountAudio({
        src: { url: AUDIO_SRC, mimeType: m3u8MimeType },
      });
      const hls = findHlsAudio(wrapper);

      expect(hls.exists()).toBe(true);
      expect(hls.attributes("src")).toBe(AUDIO_SRC);
      expect(findAudio(wrapper).exists()).toBe(false);
    });

    it("非 m3u8 时不渲染 hls-audio", async () => {
      const wrapper = await mountAudio();

      expect(findHlsAudio(wrapper).exists()).toBe(false);
    });

    it("m3u8 下 canplay 仍触发 ready", async () => {
      const wrapper = await mountAudio({
        src: { url: AUDIO_SRC, mimeType: m3u8MimeType },
      });

      await findHlsAudio(wrapper).trigger("canplay");

      expect(readyCount(wrapper)).toBe(1);
    });
  });

  describe("Data URL", () => {
    it("字符串 data URL 渲染普通 audio，src 原样落位且不报错", async () => {
      const wrapper = await mountAudio({ src: MP3_DATA_URL });

      expect(findAudio(wrapper).exists()).toBe(true);
      expect(findAudio(wrapper).attributes("src")).toBe(MP3_DATA_URL);
      expect(findHlsAudio(wrapper).exists()).toBe(false);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("对象形态 data URL 取 url 写入 audio，不渲染 hls-audio", async () => {
      const wrapper = await mountAudio({
        src: { url: MP3_DATA_URL, mimeType: "audio/mpeg" },
      });

      expect(findAudio(wrapper).exists()).toBe(true);
      expect(findAudio(wrapper).attributes("src")).toBe(MP3_DATA_URL);
      expect(findHlsAudio(wrapper).exists()).toBe(false);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("data URL 触发 canplay 后正常发出 ready", async () => {
      const wrapper = await mountAudio({ src: MP3_DATA_URL });

      await findAudio(wrapper).trigger("canplay");

      expect(readyCount(wrapper)).toBe(1);
    });
  });

  describe("音频类型矩阵", () => {
    it.each(supportedAudioMimeTypes)(
      "%s：非 m3u8 类型走普通 audio 分支并写入 src",
      async (mimeType) => {
        const wrapper = await mountAudio({
          src: { url: AUDIO_SRC, mimeType },
        });

        expect(findAudio(wrapper).exists()).toBe(true);
        expect(findAudio(wrapper).attributes("src")).toBe(AUDIO_SRC);
        expect(findHlsAudio(wrapper).exists()).toBe(false);
      },
    );
  });

  describe("播放状态", () => {
    it("封面动画常挂，靠 animation-play-state 启停", async () => {
      const wrapper = await mountWithCover();
      const cover = () => wrapper.find(".cover");
      const audio = () => wrapper.find("audio");

      expect(cover().classes()).toContain("cover");
      expect(cover().attributes("style")).toContain(
        "animation-play-state: paused",
      );

      await audio().trigger("play");
      expect(cover().classes()).toContain("cover");
      expect(cover().attributes("style")).toContain(
        "animation-play-state: running",
      );

      await audio().trigger("pause");
      expect(cover().classes()).toContain("cover");
      expect(cover().attributes("style")).toContain(
        "animation-play-state: paused",
      );
    });

    it("切换 src 后回到暂停态", async () => {
      const wrapper = await mountWithCover();

      await wrapper.find("audio").trigger("play");
      expect(wrapper.find(".cover").attributes("style")).toContain("running");

      await wrapper.setProps({ src: "https://example.com/other.mp3" });

      expect(wrapper.find(".cover").attributes("style")).toContain("paused");
    });
  });

  describe("空地址", () => {
    it("挂载时空地址上报文件地址为空", async () => {
      const wrapper = await mountAudio({ src: "" });

      expect(firstError(wrapper)[0]).toBeInstanceOf(Error);
      expect((firstError(wrapper)[0] as Error).message).toBe("文件地址为空");
    });

    it("有效地址切成空地址时报错并清空 src", async () => {
      const wrapper = await mountAudio();

      await wrapper.setProps({ src: "" });

      expect(findAudio(wrapper).attributes("src")).toBeUndefined();
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    it("空地址切成有效地址时写入 src，且不重复报错", async () => {
      const wrapper = await mountAudio({ src: "" });

      await wrapper.setProps({ src: AUDIO_SRC });

      expect(findAudio(wrapper).attributes("src")).toBe(AUDIO_SRC);
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    it("对象 src 缺少 url 时按空地址报错", async () => {
      const wrapper = await mountAudio({
        src: { mimeType: "audio/mpeg" },
      });

      expect(findAudio(wrapper).attributes("src")).toBeUndefined();
      expect(firstError(wrapper)[0]).toBeInstanceOf(Error);
      expect((firstError(wrapper)[0] as Error).message).toBe("文件地址为空");
    });

    it("对象 src 的 url 为空白字符串时按空地址报错", async () => {
      const wrapper = await mountAudio({
        src: { url: "   ", mimeType: "audio/mpeg" },
      });

      expect(findAudio(wrapper).attributes("src")).toBeUndefined();
      expect(firstError(wrapper)[0]).toBeInstanceOf(Error);
      expect((firstError(wrapper)[0] as Error).message).toBe("文件地址为空");
    });
  });

  describe("i18n", () => {
    it("media-i18n 已注册为自定义元素", async () => {
      await mountAudio();

      expect(customElements.get("media-i18n")).toBeTruthy();
    });

    it("默认用 zh-CN 包裹播放器", async () => {
      const wrapper = await mountAudio();
      const provider = wrapper.find("media-i18n");

      expect((provider.element as HTMLElement).lang).toBe("zh-CN");
      expect(provider.find("audio-player").exists()).toBe(true);
    });

    it("language 覆盖 lang", async () => {
      const wrapper = await mountAudio({ language: "en" });

      expect(
        (wrapper.find("media-i18n").element as HTMLElement).lang,
      ).toBe("en");
    });

    it("language 为空时不指定语言，跟随页面语言", async () => {
      const wrapper = await mountAudio({ language: "" });

      expect((wrapper.find("media-i18n").element as HTMLElement).lang).toBe(
        "",
      );
    });
  });

  describe("真实样本渲染", () => {
    it.each(audioFixtures)(
      "$filename：src、标题与封面都落到对应节点",
      async ({ name, source, cover, mimeType }) => {
        const wrapper = await mountAudio({
          src: { url: source, mimeType },
          title: name,
          cover,
        });
        const target =
          mimeType === m3u8MimeType
            ? findHlsAudio(wrapper)
            : findAudio(wrapper);

        expect(target.exists()).toBe(true);
        expect(target.attributes("src")).toBe(source);
        expect(wrapper.find(".title").text()).toBe(name);
        expect(wrapper.find(".n-image img").attributes("src")).toBe(cover);
      },
    );
  });

  describe("销毁", () => {
    it("卸载时不抛错", async () => {
      const wrapper = await mountAudio();

      expect(() => wrapper.unmount()).not.toThrow();
    });
  });
});
