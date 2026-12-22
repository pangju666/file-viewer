import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

// 组件 onMounted 内动态 import @videojs/html 模块；这里把首个动态 import mock 成
// reject，使组件进入 catch 分支、置位 `useVideoJs === false`，渲染兜底原生 `<video>`。
// 其余 player/skin/hls 模块一并 mock 为空对象，防止引用报错。
// 注意：vi.mock 为文件级生效，兜底用例必须与主路径用例分文件存放。
vi.mock("@videojs/html/i18n", () => Promise.reject(new Error("mock load fail")));
vi.mock("@videojs/html/video/player", () => ({}));
vi.mock("@videojs/html/video/neutral-skin", () => ({}));
vi.mock("@videojs/html/media/hls-video", () => ({}));

import VideoViewer from "@/components/viewer/VideoViewer.vue";
import { findByTag, mountBrowser, waitFor } from "../mount.ts";

// 内联 data URL，兜底分支只校验原生元素落位与属性，不要求真实解码
const VIDEO_SRC = "data:video/mp4;base64,AAAA";
const VTT = "https://vjs.zencdn.net/v/oceans.vtt";

describe("VideoViewer 兜底分支（browser，videojs 加载失败）", () => {
  it("渲染兜底原生 video，src 与 poster 落位且不挂播放器组件", async () => {
    const wrapper = await mountBrowser(VideoViewer, {
      props: {
        source: { url: VIDEO_SRC, poster: "https://example.com/poster.jpg" },
      },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

    const video = findByTag(wrapper, "video") as HTMLVideoElement;

    expect(video.getAttribute("src")).toBe(VIDEO_SRC);
    expect(video.getAttribute("poster")).toBe("https://example.com/poster.jpg");
    expect(video.getAttribute("controls")).toBeDefined();
    expect(video.getAttribute("preload")).toBe("metadata");
    expect(video.getAttribute("crossorigin")).toBe("anonymous");
    expect(video.getAttribute("playsinline")).toBeDefined();
    expect(video.classList.contains("pangju-wh-100")).toBe(true);
    // 兜底分支不应出现 @videojs/html 播放器包裹元素与 hls 元素
    expect(findByTag(wrapper, "video-player")).toBeNull();
    expect(findByTag(wrapper, "hls-video")).toBeNull();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@videojs/html");
    expect(error).toBeInstanceOf(Error);
  });

  it("兜底 video 内同步渲染字幕轨道并落位属性", async () => {
    const wrapper = await mountBrowser(VideoViewer, {
      props: {
        source: {
          url: VIDEO_SRC,
          subtitles: {
            src: VTT,
            kind: "captions",
            srclang: "en",
            label: "English",
          },
        },
      },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "video")).toBeTruthy());

    const track = wrapper.element.querySelector("track");
    expect(track).toBeTruthy();
    expect(track?.getAttribute("kind")).toBe("captions");
    expect(track?.getAttribute("src")).toBe(VTT);
    expect(track?.getAttribute("srclang")).toBe("en");
    expect(track?.getAttribute("label")).toBe("English");
  });
});
