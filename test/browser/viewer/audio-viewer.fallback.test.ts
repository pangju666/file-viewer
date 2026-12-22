import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

// 组件 onMounted 内动态 import @videojs/html 模块；这里把首个动态 import mock 成
// reject，使组件进入 catch 分支、置位 `useVideoJs === false`，渲染兜底原生 `<audio>`。
// 其余 player/skin/hls 模块一并 mock 为空对象，防止引用报错。
// 注意：vi.mock 为文件级生效，兜底用例必须与主路径用例分文件存放。
vi.mock("@videojs/html/i18n", () => Promise.reject(new Error("mock load fail")));
vi.mock("@videojs/html/audio/player", () => ({}));
vi.mock("@videojs/html/audio/skin", () => ({}));
vi.mock("@videojs/html/media/hls-audio", () => ({}));

import AudioViewer from "@/components/viewer/AudioViewer.vue";
import { findByTag, mountBrowser, waitFor } from "../mount.ts";

// 内联 data URL，兜底分支只校验原生元素落位与属性，不要求真实解码
const AUDIO_SRC = "data:audio/mpeg;base64,SUQzBAAAAA";

describe("AudioViewer 兜底分支（browser，videojs 加载失败）", () => {
  it("渲染兜底原生 audio，src 落位且不挂播放器组件", async () => {
    const wrapper = await mountBrowser(AudioViewer, {
      props: { source: { url: AUDIO_SRC, title: "示例音频" } },
    });
    await flushPromises();

    await waitFor(() => expect(findByTag(wrapper, "audio")).toBeTruthy());

    const audio = findByTag(wrapper, "audio") as HTMLAudioElement;

    expect(audio.getAttribute("src")).toBe(AUDIO_SRC);
    expect(audio.getAttribute("controls")).toBeDefined();
    expect(audio.getAttribute("preload")).toBe("metadata");
    expect(audio.getAttribute("crossorigin")).toBe("anonymous");
    expect(audio.classList.contains("pangju-w-100")).toBe(true);
    // 兜底分支不应出现 @videojs/html 播放器包裹元素与 hls 元素
    expect(findByTag(wrapper, "audio-player")).toBeNull();
    expect(findByTag(wrapper, "hls-audio")).toBeNull();
    expect(wrapper.find(".title").text()).toBe("示例音频");

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@videojs/html");
    expect(error).toBeInstanceOf(Error);
  });
});
