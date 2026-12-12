import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import FilePreview from "@/components/FilePreview.vue";

// 沙箱里的 @pangju666/utils 是 stub，blob 分支的 MIME 识别在这里固定为失败
vi.mock("@pangju666/utils", () => ({
  getMimeType: vi.fn(async () => {
    throw new Error("无法识别文件类型");
  }),
}));

const VIDEO = "https://stream.mux.com/x/highest.mp4";
const PDF = "https://disk.sample.cat/samples/docx/sample1.pdf";

const VideoStub = {
  name: "VideoViewer",
  props: ["src", "poster", "preload", "autoplay", "muted"],
  template: '<div class="video-stub" />',
};

const ErrorStub = {
  name: "ErrorViewer",
  props: ["reason", "filename", "src"],
  template: '<div class="error-stub" />',
};

const PdfStub = {
  name: "PdfViewer",
  props: ["src", "title"],
  template: '<div class="pdf-stub" />',
};

const UnknownStub = {
  name: "UnknownViewer",
  props: ["filename", "src", "mimeType"],
  template: '<div class="unknown-stub" />',
};

const stubs = {
  VideoViewer: VideoStub,
  ErrorViewer: ErrorStub,
  PdfViewer: PdfStub,
  UnknownViewer: UnknownStub,
};

describe("FilePreview", () => {
  it("video 的 viewerProps 取 video 段", async () => {
    const wrapper = mount(FilePreview, {
      props: {
        file: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" },
        viewerProps: { video: { preload: "metadata", autoplay: true } },
      },
      global: { stubs },
    });
    await nextTick();

    const video = wrapper.findComponent(VideoStub);

    expect(video.props("preload")).toBe("metadata");
    expect(video.props("autoplay")).toBe(true);
  });

  it("切换文件后清掉上一次的错误状态", async () => {
    const wrapper = mount(FilePreview, {
      props: { file: { name: "bad", source: "" } },
      global: { stubs },
    });
    await nextTick();

    expect(wrapper.find(".error-stub").exists()).toBe(true);

    await wrapper.setProps({
      file: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" },
    });
    await nextTick();

    expect(wrapper.find(".error-stub").exists()).toBe(false);
    expect(wrapper.find(".video-stub").exists()).toBe(true);
  });

  it("pdf 插槽拿到 filename", async () => {
    const wrapper = mount(FilePreview, {
      props: {
        file: { name: "a.pdf", source: PDF, mimeType: "application/pdf" },
      },
      slots: {
        pdf: `<template #pdf="{ filename }"><div class="pdf-slot">{{ filename }}</div></template>`,
      },
      global: { stubs },
    });
    await nextTick();

    expect(wrapper.find(".pdf-slot").text()).toBe("a.pdf");
  });

  it("带 charset 的 pdf 也命中 pdf 分支", async () => {
    const wrapper = mount(FilePreview, {
      props: {
        file: {
          name: "a.pdf",
          source: PDF,
          mimeType: "application/pdf; charset=binary",
        },
      },
      global: { stubs },
    });
    await nextTick();

    expect(wrapper.find(".pdf-stub").exists()).toBe(true);
    expect(wrapper.find(".error-stub").exists()).toBe(false);
  });

  it("带 charset 的 mimeType 仍命中音频分支", async () => {
    const wrapper = mount(FilePreview, {
      props: {
        file: {
          name: "a.mp3",
          source: VIDEO,
          mimeType: "audio/mpeg; charset=binary",
        },
      },
      global: {
        stubs: {
          ...stubs,
          AudioViewer: { template: '<div class="audio-stub" />' },
        },
      },
    });
    await nextTick();

    expect(wrapper.find(".audio-stub").exists()).toBe(true);
  });

  it("customViewerMatcher 数组能匹配带 charset 的 mimeType", async () => {
    const wrapper = mount(FilePreview, {
      props: {
        file: {
          name: "a.pdf",
          source: PDF,
          mimeType: "application/pdf; charset=binary",
        },
        customViewerMatcher: ["application/pdf"],
      },
      slots: {
        custom: '<div class="custom-slot">custom</div>',
      },
      global: { stubs },
    });
    await nextTick();

    expect(wrapper.find(".custom-slot").exists()).toBe(true);
    expect(wrapper.find(".pdf-stub").exists()).toBe(false);
  });

  it("命中 customViewerMatcher 但没给 custom 插槽时退回未知预览", async () => {
    const wrapper = mount(FilePreview, {
      props: {
        file: {
          name: "a.bin",
          source: PDF,
          mimeType: "application/octet-stream",
        },
        customViewerMatcher: ["application/octet-stream"],
      },
      global: { stubs },
    });
    await nextTick();

    expect(wrapper.find(".unknown-stub").exists()).toBe(true);
    expect(wrapper.find(".error-stub").exists()).toBe(false);
  });

  it("blob 且创建 Object URL 失败时落到错误页", async () => {
    const wrapper = mount(FilePreview, {
      props: {
        file: {
          name: "blob.bin",
          source: new File(["x"], "blob.bin"),
        },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "本地文件读取失败",
    );
  });

  it("blob 且识别 MIME 失败时落到错误页", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-file");

    const wrapper = mount(FilePreview, {
      props: {
        file: {
          name: "blob.bin",
          source: new File(["x"], "blob.bin"),
        },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "读取文件MIME类型失败",
    );
  });
});
