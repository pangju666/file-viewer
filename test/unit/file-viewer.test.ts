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

const tabsStub = {
  name: "Tabs",
  props: ["value"],
  emits: ["update:value", "close"],
  template: '<div class="tabs-stub"><slot /></div>',
};

const tabPaneStub = {
  name: "TabPane",
  props: ["name"],
  template: '<div class="tab-pane-stub"><slot /></div>',
};

const stubs = {
  FileList: listStub,
  FilePreview: previewStub,
  Split: splitStub,
  Spin: spinStub,
  Tabs: tabsStub,
  TabPane: tabPaneStub,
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
      previewOptions: { enableImage: false, customViewerMatcher },
      listOptions: { title: "文件列表" },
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
    const wrapper = mountViewer({ previewOptions: { detectFileType } });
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

  it("单预览切换文件后迟到的 preview-loading-end 不再触发上层事件", async () => {
    const wrapper = mountViewer({ showTabs: false });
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

    // 旧面板已被新文件替换，迟到的 preview-loading-end 被忽略
    previewA.vm.$emit("preview-loading-end");
    expect(wrapper.emitted("preview-loading-end")).toBeUndefined();
  });

  it("单预览切换文件后迟到的 module-loading-end 不再触发上层事件", async () => {
    const wrapper = mountViewer({ showTabs: false });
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

  describe("多标签模式（showTabs 默认 true）", () => {
    const makeFile = (id: string, name: string): FileItem => ({
      id,
      name,
      source: `https://example.com/${name}`,
      mimeType: "application/pdf",
    });

    it("点击不同文件新增对应面板，且激活项为最后点击的文件", async () => {
      const wrapper = mountViewer();
      const fileA = makeFile("a", "a.pdf");
      const fileB = makeFile("b", "b.pdf");

      wrapper.findComponent(listStub).vm.$emit("click-file", fileA);
      wrapper.findComponent(listStub).vm.$emit("click-file", fileB);
      await flushPromises();

      const previews = wrapper.findAllComponents(previewStub);
      expect(previews).toHaveLength(2);
      expect(previews.map((p) => p.props("source"))).toEqual([fileA, fileB]);
      expect(wrapper.findComponent(tabsStub).props("value")).toBe("b");
    });

    it("重复点击同一文件只复用已有面板，不重复新增", async () => {
      const wrapper = mountViewer();
      const fileA = makeFile("a", "a.pdf");

      wrapper.findComponent(listStub).vm.$emit("click-file", fileA);
      wrapper.findComponent(listStub).vm.$emit("click-file", fileA);
      await flushPromises();

      expect(wrapper.findAllComponents(previewStub)).toHaveLength(1);
      expect(wrapper.findComponent(tabsStub).props("value")).toBe("a");
    });

    it("关闭非激活标签后仅移除该面板，激活项保持不变", async () => {
      const wrapper = mountViewer();
      const fileA = makeFile("a", "a.pdf");
      const fileB = makeFile("b", "b.pdf");
      const fileC = makeFile("c", "c.pdf");

      [fileA, fileB, fileC].forEach((file) =>
        wrapper.findComponent(listStub).vm.$emit("click-file", file),
      );
      await flushPromises();

      wrapper.findComponent(tabsStub).vm.$emit("close", "b");
      await flushPromises();

      const sources = wrapper
        .findAllComponents(previewStub)
        .map((p) => p.props("source"));
      expect(sources).toHaveLength(2);
      expect(sources).not.toContainEqual(fileB);
      expect(wrapper.findComponent(tabsStub).props("value")).toBe("c");
    });

    it("关闭当前激活标签后回退到相邻面板", async () => {
      const wrapper = mountViewer();
      const fileA = makeFile("a", "a.pdf");
      const fileB = makeFile("b", "b.pdf");
      const fileC = makeFile("c", "c.pdf");

      [fileA, fileB, fileC].forEach((file) =>
        wrapper.findComponent(listStub).vm.$emit("click-file", file),
      );
      await flushPromises();

      // 关闭当前激活的 c，回退到相邻的 b
      wrapper.findComponent(tabsStub).vm.$emit("close", "c");
      await flushPromises();

      expect(wrapper.findComponent(tabsStub).props("value")).toBe("b");
    });

    it("各面板的 loading 事件互不串扰", async () => {
      const wrapper = mountViewer();
      const fileA = makeFile("a", "a.pdf");
      const fileB = makeFile("b", "b.pdf");

      wrapper.findComponent(listStub).vm.$emit("click-file", fileA);
      wrapper.findComponent(listStub).vm.$emit("click-file", fileB);
      await flushPromises();

      const [previewA, previewB] = wrapper.findAllComponents(previewStub);

      previewA.vm.$emit("preview-loading-start");
      previewB.vm.$emit("preview-loading-start");
      expect(wrapper.emitted("preview-loading-start")).toHaveLength(2);

      previewA.vm.$emit("preview-loading-end");
      expect(wrapper.emitted("preview-loading-end")).toHaveLength(1);

      previewB.vm.$emit("preview-loading-end");
      expect(wrapper.emitted("preview-loading-end")).toHaveLength(2);
    });

    it("关闭标签后该面板迟到的结束事件不再转发", async () => {
      const wrapper = mountViewer();
      const fileA = makeFile("a", "a.pdf");
      const fileB = makeFile("b", "b.pdf");

      wrapper.findComponent(listStub).vm.$emit("click-file", fileA);
      wrapper.findComponent(listStub).vm.$emit("click-file", fileB);
      await flushPromises();

      const [previewA] = wrapper.findAllComponents(previewStub);
      previewA.vm.$emit("preview-loading-start");

      wrapper.findComponent(tabsStub).vm.$emit("close", "a");
      await flushPromises();

      previewA.vm.$emit("preview-loading-end");
      expect(wrapper.emitted("preview-loading-end")).toBeUndefined();
    });
  });
});
