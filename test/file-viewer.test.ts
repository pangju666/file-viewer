import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import FileViewer from "@/components/FileViewer.vue";
import type { FileItem } from "@/types/file.ts";

const listStub = {
  name: "FileList",
  emits: ["click-file"],
  template: '<div class="file-list-stub" />',
};

const previewStub = {
  name: "FilePreview",
  props: ["file"],
  emits: ["loading-start", "loading-end", "loading-error"],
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
    expect(wrapper.findComponent(previewStub).props("file")).toEqual(file);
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

    preview.vm.$emit("loading-start");
    expect(wrapper.emitted("loading-start")).toHaveLength(1);

    preview.vm.$emit("loading-end");
    expect(wrapper.emitted("loading-end")).toHaveLength(1);

    preview.vm.$emit("loading-error");
    expect(wrapper.emitted("loading-error")).toHaveLength(1);
  });

  it("detectFileType 自定义识别返回后写回 mimeType", async () => {
    const detectFileType = vi.fn(async () => "image/png");
    const wrapper = mountViewer({ detectFileType });
    const file: FileItem = {
      name: "b.png",
      source: new File(["x"], "b.png"),
      mimeType: "",
    };

    wrapper.findComponent(listStub).vm.$emit("click-file", file);
    await flushPromises();

    expect(detectFileType).toHaveBeenCalledWith(file);
    expect(file.mimeType).toBe("image/png");
  });

  it("来源为空时识别流程不抛错，文件仍交给预览", async () => {
    const wrapper = mountViewer();
    const file: FileItem = { name: "c.txt", source: "", mimeType: "" };

    expect(() =>
      wrapper.findComponent(listStub).vm.$emit("click-file", file),
    ).not.toThrow();
    await flushPromises();

    expect(wrapper.findComponent(previewStub).props("file")).toEqual(file);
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

    preview.vm.$emit("loading-start");
    preview.vm.$emit("loading-error");

    expect(wrapper.emitted("loading-start")).toHaveLength(1);
    expect(wrapper.emitted("loading-error")).toHaveLength(1);
  });
});
