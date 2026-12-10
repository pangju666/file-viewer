import { flushPromises, mount } from "@vue/test-utils";
import { h } from "vue";
import { describe, expect, it } from "vitest";
import AudioViewer from "@/components/viewer/AudioViewer.vue";

const AUDIO_SRC = "https://example.com/song.mp3";
const COVER_SRC = "https://example.com/cover.png";

type Wrapper = ReturnType<typeof mountAudio>;

const mountAudio = (props: Record<string, unknown> = {}) =>
  mount(AudioViewer, {
    props: {
      src: AUDIO_SRC,
      ...props,
    },
  });

const mountWithCover = (props: Record<string, unknown> = {}) =>
  mountAudio({ cover: COVER_SRC, ...props });

/** 触发封面图片的 error 事件，让 NImage 切换到 #error 插槽 */
const triggerCoverError = async (wrapper: Wrapper): Promise<void> => {
  await flushPromises();
  await wrapper.find(".n-image img").trigger("error");
  await flushPromises();
};

describe("AudioViewer", () => {
  describe("音频元素", () => {
    it("渲染 audio 并绑定 src", () => {
      const wrapper = mountAudio();

      expect(wrapper.find("audio").exists()).toBe(true);
      expect(wrapper.find("audio").attributes("src")).toBe(AUDIO_SRC);
    });

    it("空白 src 不写入属性，避免解析成文档地址", () => {
      const audio = mountAudio({ src: "   " }).find("audio");

      expect(audio.exists()).toBe(true);
      expect(audio.attributes("src")).toBeUndefined();
    });

    it("默认开启控件、不自动播放", () => {
      const audio = mountAudio().find("audio");

      expect(audio.attributes("controls")).toBeDefined();
      expect(audio.attributes("autoplay")).toBeUndefined();
    });

    it("可通过 props 关闭控件、开启自动播放", () => {
      const audio = mountAudio({ controls: false, autoplay: true }).find(
        "audio",
      );

      expect(audio.attributes("controls")).toBeUndefined();
      expect(audio.attributes("autoplay")).toBeDefined();
    });

    it("preload 默认 metadata，可覆盖", () => {
      expect(mountAudio().find("audio").attributes("preload")).toBe("metadata");
      expect(
        mountAudio({ preload: "none" }).find("audio").attributes("preload"),
      ).toBe("none");
    });
  });

  describe("标题", () => {
    it("渲染标题", () => {
      expect(
        mountAudio({ title: "Suzume No Tojimari" }).find(".title").text(),
      ).toBe("Suzume No Tojimari");
    });

    it("未传或空白标题时不渲染", () => {
      expect(mountAudio().find(".title").exists()).toBe(false);
      expect(mountAudio({ title: "   " }).find(".title").exists()).toBe(false);
    });
  });

  describe("封面尺寸", () => {
    it("默认无封面时渲染占位图标，边长取 coverHeight 的一半", () => {
      const icon = mountAudio().find(".n-icon");

      expect(mountAudio().find(".n-image").exists()).toBe(false);
      expect(icon.attributes("style")).toContain("font-size: 90px");
      expect(icon.attributes("style")).toContain("margin-bottom: 90px");
    });

    it("占位图标随 coverHeight 变化", () => {
      const wrapper = mountAudio({ coverHeight: 240 });
      const style = wrapper.find(".n-icon").attributes("style");

      expect(style).toContain("font-size: 120px");
      expect(style).toContain("margin-bottom: 120px");
    });

    it("coverSize 优先于 coverHeight", () => {
      const wrapper = mountAudio({ coverHeight: 120, coverSize: 300 });

      expect(wrapper.find(".n-icon").attributes("style")).toContain(
        "font-size: 150px",
      );

      const cover = mountWithCover({ coverHeight: 120, coverSize: 300 });
      const img = cover.find(".n-image img");

      expect(img.attributes("width")).toBe("300");
      expect(img.attributes("height")).toBe("300");
    });

    it("有封面时渲染图片，宽高同为封面对角尺寸", () => {
      const wrapper = mountWithCover();

      expect(wrapper.find(".n-image").exists()).toBe(true);
      expect(wrapper.find(".n-image img").attributes("src")).toBe(COVER_SRC);
      expect(wrapper.find(".n-image img").attributes("width")).toBe("180");
      expect(wrapper.find(".n-image img").attributes("height")).toBe("180");
    });

    it("封面下边距为封面尺寸的一半", () => {
      expect(mountWithCover().find(".cover").attributes("style")).toContain(
        "margin-bottom: 90px",
      );
      expect(
        mountWithCover({ coverSize: 240 }).find(".cover").attributes("style"),
      ).toContain("margin-bottom: 120px");
    });

    it("coverObjectFit 透传给封面图片", () => {
      const wrapper = mountWithCover({ coverObjectFit: "contain" });

      expect(wrapper.find(".n-image img").attributes("style")).toContain(
        "object-fit: contain",
      );
    });

    it("封面禁用大图预览", () => {
      expect(mountWithCover().find(".n-image").classes()).toContain(
        "n-image--preview-disabled",
      );
    });
  });

  describe("封面兜底", () => {
    it("加载失败且未配置兜底图时显示默认图标", async () => {
      const wrapper = mountWithCover({ coverSize: 200 });

      await triggerCoverError(wrapper);

      const icon = wrapper.find(".n-image .n-icon");
      expect(icon.exists()).toBe(true);
      expect(icon.attributes("style")).toContain("font-size: 100px");
      expect(icon.find("svg").exists()).toBe(true);
    });

    it("加载失败时优先使用 coverFallbackSrc，且按正方形渲染", async () => {
      const wrapper = mountWithCover({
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
      const CustomIcon = { render: () => h("span", { class: "custom-icon" }) };
      const wrapper = mountWithCover({ coverFallbackIcon: CustomIcon });

      await triggerCoverError(wrapper);

      expect(wrapper.find(".n-image .custom-icon").exists()).toBe(true);
    });
  });

  describe("事件", () => {
    it("音频可播放时触发 ready", async () => {
      const wrapper = mountAudio();

      await wrapper.find("audio").trigger("canplay");

      expect(wrapper.emitted("ready")).toHaveLength(1);
    });

    it("重复 canplay 只触发一次 ready", async () => {
      const wrapper = mountAudio();

      await wrapper.find("audio").trigger("canplay");
      await wrapper.find("audio").trigger("canplay");
      await wrapper.find("audio").trigger("canplay");

      expect(wrapper.emitted("ready")).toHaveLength(1);
    });

    it("切换 src 后 ready 可再次触发", async () => {
      const wrapper = mountAudio();

      await wrapper.find("audio").trigger("canplay");
      expect(wrapper.emitted("ready")).toHaveLength(1);

      await wrapper.setProps({ src: "https://example.com/other.mp3" });
      await wrapper.find("audio").trigger("canplay");

      expect(wrapper.emitted("ready")).toHaveLength(2);
    });

    it("音频报错时透传 MediaError", async () => {
      const wrapper = mountAudio();
      const audio = wrapper.find("audio").element as HTMLAudioElement;
      const mediaError = {
        code: 4,
        message: "MEDIA_ERR_SRC_NOT_SUPPORTED",
      } as unknown as MediaError;
      Object.defineProperty(audio, "error", {
        value: mediaError,
        configurable: true,
      });

      await wrapper.find("audio").trigger("error");

      expect(wrapper.emitted("error")).toEqual([[mediaError]]);
    });

    it("音频元素没有 error 对象时不触发 error", async () => {
      const wrapper = mountAudio();

      await wrapper.find("audio").trigger("error");

      expect(wrapper.emitted("error")).toBeUndefined();
    });
  });

  describe("播放状态", () => {
    it("封面动画常挂，靠 animation-play-state 启停", async () => {
      const wrapper = mountWithCover();
      const cover = () => wrapper.find(".cover");
      const audio = () => wrapper.find("audio");

      expect(cover().classes()).toContain("cover-animation");
      expect(cover().attributes("style")).toContain(
        "animation-play-state: paused",
      );

      await audio().trigger("play");
      expect(cover().classes()).toContain("cover-animation");
      expect(cover().attributes("style")).toContain(
        "animation-play-state: running",
      );

      await audio().trigger("pause");
      expect(cover().classes()).toContain("cover-animation");
      expect(cover().attributes("style")).toContain(
        "animation-play-state: paused",
      );
    });

    it("切换 src 后回到暂停态", async () => {
      const wrapper = mountWithCover();

      await wrapper.find("audio").trigger("play");
      expect(wrapper.find(".cover").attributes("style")).toContain("running");

      await wrapper.setProps({ src: "https://example.com/other.mp3" });

      expect(wrapper.find(".cover").attributes("style")).toContain("paused");
    });
  });
});
