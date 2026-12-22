import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import FileViewer from "@/components/FileViewer.vue";
import type { FileItem } from "@/types/common.ts";

const listStub = {
  name: "FileList",
  props: ["title", "data"],
  emits: ["click-file"],
  template: '<div class="file-list-stub" />',
};

const previewStub = {
  name: "FilePreview",
  props: ["source", "enableImage", "customViewerMatcher", "detectFileType"],
  emits: [
    "preview-loading-start",
    "preview-loading-end",
    "error",
    "module-loading-start",
    "module-loading-end",
    "file-type-detect-start",
    "file-type-detect-end",
  ],
  template: '<div class="file-preview-stub" />',
};

const splitStub = {
  name: "Split",
  template: '<div class="split-stub"><slot name="1" /><slot name="2" /></div>',
};

const spinStub = {
  name: "Spin",
  template: '<div class="spin-stub"><slot /></div>',
};

const stubs = {
  FileList: listStub,
  FilePreview: previewStub,
  Split: splitStub,
  Spin: spinStub,
};

const mountViewer = (props: Record<string, unknown> = {}) =>
  mount(FileViewer, {
    props: { data: [], ...props },
    global: { stubs },
  });

describe("FileViewer", () => {
  it("点击文件后转发 click-file，并把文件交给预览组件", async () => {
    const wrapper = mountViewer();
    const file: FileItem = {
      name: "a.pdf",
      source: "https://example.com/a.pdf",
      mimeType: "application/pdf",
    };

    wrapper.findComponent(listStub).vm.$emit("click-file", file);
    await flushPromises();

    expect(wrapper.emitted("click-file")).toEqual([[file]]);
    expect(wrapper.findComponent(previewStub).props("source")).toEqual(file);
  });

  it("预览的 loading 事件本地消费并同时向上转发", async () => {
    const wrapper = mountViewer();
    const file: FileItem = {
      name: "a.pdf",
      source: "https://example.com/a.pdf",
      mimeType: "application/pdf",
    };
    wrapper.findComponent(listStub).vm.$emit("click-file", file);
    await flushPromises();
    const preview = wrapper.findComponent(previewStub);

    preview.vm.$emit("preview-loading-start");
    expect(wrapper.emitted("preview-loading-start")).toHaveLength(1);

    preview.vm.$emit("preview-loading-end");
    expect(wrapper.emitted("preview-loading-end")).toHaveLength(1);

    preview.vm.$emit("error", new Error("preview failed"));
    expect(wrapper.emitted("error")).toHaveLength(1);
  });

  it("模块加载事件带上组件名向上转发", async () => {
    const wrapper = mountViewer();
    const file: FileItem = {
      name: "a.pdf",
      source: "https://example.com/a.pdf",
      mimeType: "application/pdf",
    };
    wrapper.findComponent(listStub).vm.$emit("click-file", file);
    await flushPromises();
    const preview = wrapper.findComponent(previewStub);

    preview.vm.$emit("module-loading-start", "PDF");
    expect(wrapper.emitted("module-loading-start")).toEqual([["PDF"]]);

    preview.vm.$emit("module-loading-end", "PDF");
    expect(wrapper.emitted("module-loading-end")).toEqual([["PDF"]]);
  });

  it("preview 段与 list 段属性分别透传到对应组件", async () => {
    const customViewerMatcher = vi.fn(() => false);
    const wrapper = mountViewer({
      enableImage: false,
      title: "文件列表",
      customViewerMatcher,
    });
    const file: FileItem = {
      name: "a.pdf",
      source: "https://example.com/a.pdf",
      mimeType: "application/pdf",
    };
    wrapper.findComponent(listStub).vm.$emit("click-file", file);
    await flushPromises();

    const preview = wrapper.findComponent(previewStub);
    const list = wrapper.findComponent(listStub);

    expect(preview.props("enableImage")).toBe(false);
    expect(preview.props("customViewerMatcher")).toBe(customViewerMatcher);
    expect(list.props("title")).toBe("文件列表");
  });

  it("detectFileType 透传到预览组件，识别结果经事件写回文件", async () => {
    const detectFileType = vi.fn(async () => "image/png");
    const wrapper = mountViewer({ detectFileType });
    const file: FileItem = {
      name: "b.png",
      source: new File(["x"], "b.png"),
      mimeType: "",
    };

    wrapper.findComponent(listStub).vm.$emit("click-file", file);
    await flushPromises();

    const preview = wrapper.findComponent(previewStub);
    // 组合层只负责把 detectFileType 透传给预览组件，实际识别由 FilePreview 完成
    expect(preview.props("detectFileType")).toBe(detectFileType);

    // 预览识别出类型后经 file-type-detect-end 事件把 mimeType 写回当前文件
    preview.vm.$emit("file-type-detect-start");
    preview.vm.$emit("file-type-detect-end", "image/png");
    expect(file.mimeType).toBe("image/png");
  });

  it("来源为空时识别流程不抛错，文件仍交给预览", async () => {
    const wrapper = mountViewer();
    const file: FileItem = { name: "c.txt", source: "", mimeType: "" };

    expect(() =>
      wrapper.findComponent(listStub).vm.$emit("click-file", file),
    ).not.toThrow();
    await flushPromises();

    expect(wrapper.findComponent(previewStub).props("source")).toEqual(file);
  });

  it("showLoading 关闭后预览事件照常向上转发", async () => {
    const wrapper = mountViewer({ showLoading: false });
    const file: FileItem = {
      name: "a.pdf",
      source: "https://example.com/a.pdf",
      mimeType: "application/pdf",
    };
    wrapper.findComponent(listStub).vm.$emit("click-file", file);
    await flushPromises();
    const preview = wrapper.findComponent(previewStub);

    preview.vm.$emit("preview-loading-start");
    preview.vm.$emit("error", new Error("preview failed"));

    expect(wrapper.emitted("preview-loading-start")).toHaveLength(1);
    expect(wrapper.emitted("error")).toHaveLength(1);
  });

  it("file-type-detect-end 事件向上转发", async () => {
    const wrapper = mountViewer();
    const file: FileItem = {
      name: "a.png",
      source: "https://example.com/a.png",
      mimeType: "image/png",
    };
    wrapper.findComponent(listStub).vm.$emit("click-file", file);
    await flushPromises();

    wrapper
      .findComponent(previewStub)
      .vm.$emit("file-type-detect-start");
    wrapper
      .findComponent(previewStub)
      .vm.$emit("file-type-detect-end", "image/png");

    expect(wrapper.emitted("file-type-detect-end")).toEqual([["image/png"]]);
  });

  it("切换文件后迟到的 preview-loading-end 不再触发上层事件", async () => {
    const wrapper = mountViewer();
    const fileA: FileItem = {
      name: "a.pdf",
      source: "https://example.com/a.pdf",
      mimeType: "application/pdf",
    };
    const fileB: FileItem = {
      name: "b.pdf",
      source: "https://example.com/b.pdf",
      mimeType: "application/pdf",
    };

    wrapper.findComponent(listStub).vm.$emit("click-file", fileA);
    await flushPromises();
    const previewA = wrapper.findComponent(previewStub);
    previewA.vm.$emit("preview-loading-start");

    wrapper.findComponent(listStub).vm.$emit("click-file", fileB);
    await flushPromises();

    // 旧预览迟到的 preview-loading-end 因序号失配被忽略
    previewA.vm.$emit("preview-loading-end");
    expect(wrapper.emitted("preview-loading-end")).toBeUndefined();
  });

  it("切换文件后迟到的 module-loading-end 不再触发上层事件", async () => {
    const wrapper = mountViewer();
    const fileA: FileItem = {
      name: "a.pdf",
      source: "https://example.com/a.pdf",
      mimeType: "application/pdf",
    };
    const fileB: FileItem = {
      name: "b.pdf",
      source: "https://example.com/b.pdf",
      mimeType: "application/pdf",
    };

    wrapper.findComponent(listStub).vm.$emit("click-file", fileA);
    await flushPromises();
    const previewA = wrapper.findComponent(previewStub);
    previewA.vm.$emit("module-loading-start", "PDF");

    wrapper.findComponent(listStub).vm.$emit("click-file", fileB);
    await flushPromises();

    previewA.vm.$emit("module-loading-end", "PDF");
    expect(wrapper.emitted("module-loading-end")).toBeUndefined();
  });
});
