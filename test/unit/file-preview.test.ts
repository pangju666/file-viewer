import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick, type Component } from "vue";
import type { FileItem } from "@/types/common.ts";

// 预热 videojs 模块，使 FilePreview 内的动态 import 命中缓存后快速 resolve
import "@videojs/html/i18n";
import "@videojs/html/audio/player";
import "@videojs/html/audio/skin";
import "@videojs/html/video/player";
import "@videojs/html/video/neutral-skin";

import FilePreview from "@/components/FilePreview.vue";

// 沙箱里的 @pangju666/utils 整体 stub：blob 分支的 MIME 识别固定失败，
// 文件名后缀解析同样不做真实检测，避免加载真实模块依赖的 file-type 包。
// 主包与 `/file` 子路径分别 mock（源码同时从两者导入）。
vi.mock("@pangju666/utils", () => ({
  getMimeType: vi.fn(async () => {
    throw new Error("无法识别文件类型");
  }),
  getExtension: vi.fn(async () => undefined),
  getMimeTypeCharset: vi.fn(async () => "utf-8"),
  isNotEmptyArray: (value: unknown) => Array.isArray(value) && value.length > 0,
}));

vi.mock("@pangju666/utils/file", () => ({
  OCTET_STREAM_MIME_TYPE: "application/octet-stream",
  getMimeType: vi.fn(async () => {
    throw new Error("无法识别文件类型");
  }),
  getExtension: vi.fn(async () => undefined),
  getMimeTypeCharset: vi.fn(async () => "utf-8"),
  detectFileType: vi.fn(async () => undefined),
  getExtensionSync: vi.fn(() => undefined),
  getMimeTypeCharsetSync: vi.fn(() => "utf-8"),
  isAnyMimeTypeSync: (mimeType: unknown, list: unknown[]) => {
    if (typeof mimeType !== "string" || !Array.isArray(list)) return false;
    const base = mimeType.split(";")[0].trim().toLowerCase();
    return list.some((expected) => {
      if (typeof expected !== "string") return false;
      const target = expected.split(";")[0].trim().toLowerCase();
      if (target === "*/*") return true;
      const [mediaType, subtype] = target.split("/");
      if (subtype === "*") return base.startsWith(`${mediaType}/`);
      return base === target;
    });
  },
}));

// 压缩包分支就绪态会动态 import libarchive.js，测试环境直接 stub 成空模块使其 resolve
vi.mock("libarchive.js", () => ({}));

// 装配层 loadModule 按需动态加载的重型第三方包与样式，单测只验证路由与事件分发，
// 不真实初始化这些查看器；统一桩成空模块，避免 jsdom 加载 3D / CAD / 编辑器依赖而挂起。
vi.mock("xmind-embed-viewer", () => ({}));
vi.mock("three", () => ({}));
vi.mock("dxf-viewer", () => ({}));
vi.mock("viewerjs", () => ({ default: class {} }));
vi.mock("viewerjs/dist/viewer.css", () => ({}));
vi.mock("@mlightcad/libredwg-web", () => ({}));
vi.mock("@babylonjs/core", () => ({}));
vi.mock("@babylonjs/loaders", () => ({}));
vi.mock("@babylonjs/viewer", () => ({}));
vi.mock("@babylonjs/lite", () => ({}));
vi.mock("@babylonjs/viewer/lite", () => ({}));
vi.mock("@photo-sphere-viewer/core", () => ({}));
vi.mock("@photo-sphere-viewer/core/index.css", () => ({}));
vi.mock("md-editor-v3", () => ({}));
vi.mock("md-editor-v3/lib/style.css", () => ({}));
vi.mock("vue3-json-viewer", () => ({}));
vi.mock("vue3-json-viewer/dist/vue3-json-viewer.css", () => ({}));
vi.mock("pretty-xml-vue3", () => ({}));
vi.mock("pretty-xml-vue3/style.css", () => ({}));
vi.mock("@onlyoffice/document-editor-vue", () => ({}));

const VIDEO = "https://stream.mux.com/x/highest.mp4";
const PDF = "https://disk.sample.cat/samples/docx/sample1.pdf";
const ZIP = "https://example.com/a.zip";
const PNG = "https://example.com/a.png";
const MODEL = "https://example.com/a.glb";

const VideoStub = {
  name: "VideoViewer",
  props: ["src", "poster", "preload", "autoplay", "muted"],
  emits: ["error"],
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
  emits: ["error"],
  template: '<div class="pdf-stub" />',
};

const UnknownStub = {
  name: "UnknownViewer",
  props: ["filename", "src", "mimeType"],
  template: '<div class="unknown-stub" />',
};

const AudioStub = {
  name: "AudioViewer",
  emits: ["error"],
  template: '<div class="audio-stub" />',
};

const XmindStub = {
  name: "XmindViewer",
  template: '<div class="xmind-stub" />',
};

const DwgStub = {
  name: "DwgViewer",
  template: '<div class="dwg-stub" />',
};

const DxfStub = {
  name: "DxfViewer",
  template: '<div class="dxf-stub" />',
};

const ModelStub = {
  name: "ModelViewer",
  emits: ["error"],
  template: '<div class="model-stub" />',
};

const ImageStub = {
  name: "ImageViewer",
  emits: ["error"],
  template: '<div class="image-stub" />',
};

const MarkdownStub = {
  name: "MarkdownViewer",
  emits: ["error"],
  template: '<div class="markdown-stub" />',
};

const JsonStub = {
  name: "JsonViewer",
  emits: ["error"],
  template: '<div class="json-stub" />',
};

const XmlStub = {
  name: "XmlViewer",
  emits: ["error"],
  template: '<div class="xml-stub" />',
};

const OfficeStub = {
  name: "OfficeViewer",
  emits: ["error"],
  template: '<div class="office-stub" />',
};

const TextStub = {
  name: "TextViewer",
  emits: ["error"],
  template: '<div class="text-stub" />',
};

const CompressionStub = defineComponent({
  name: "CompressionViewer",
  props: ["source", "showPreview", "minSplitSize"],
  emits: ["error", "password-required"],
  // 模拟真实压缩查看器：初始未选中子文件，preview 插槽作用域为 undefined；
  // 调用 `select()` 后才给出选中子文件的作用域，避免默认嵌套预览在测试环境递归命中压缩分支。
  data: () => ({ selected: false }),
  methods: {
    select() {
      this.selected = true;
    },
  },
  template: `
    <div class="compression-stub">
      <slot
        name="preview"
        :extension="selected ? 'zip' : undefined"
        :file="selected ? 'inner.txt' : undefined"
        :original-name="selected ? 'inner.txt' : undefined"
        :mimeType="selected ? 'application/zip' : undefined"
        :fileEncoding="selected ? 'utf-8' : undefined"
      />
    </div>
  `,
});

const ReadyVideoStub = defineComponent({
  name: "VideoViewer",
  emits: ["ready"],
  mounted() {
    this.$emit("ready");
  },
  template: '<div class="video-ready-stub" />',
});

const stubs = {
  VideoViewer: VideoStub,
  ErrorViewer: ErrorStub,
  PdfViewer: PdfStub,
  UnknownViewer: UnknownStub,
  AudioViewer: AudioStub,
  CompressionViewer: CompressionStub,
  XmindViewer: XmindStub,
  DwgViewer: DwgStub,
  DxfViewer: DxfStub,
  ModelViewer: ModelStub,
  ImageViewer: ImageStub,
  MarkdownViewer: MarkdownStub,
  JsonViewer: JsonStub,
  XmlViewer: XmlStub,
  OfficeViewer: OfficeStub,
  TextViewer: TextStub,
};

// 收集每个用例挂载的组件实例，用例结束后统一卸载，
// 避免 onMounted 触发的 loadFile 异步链遗留未决句柄影响后续用例。
const mountedWrappers: ReturnType<typeof mount>[] = [];

const mountFilePreview = (options: Parameters<typeof mount>[1] = {}) => {
  const wrapper = mount(FilePreview as unknown as Component, {
    ...options,
    // 测试环境关闭全量外部依赖预热，避免预热的未决动态 import 遗留句柄跨用例累积
    props: { preloadModules: false, ...(options.props ?? {}) },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
};

afterEach(async () => {
  mountedWrappers.forEach((wrapper) => wrapper.unmount());
  mountedWrappers.length = 0;
  // 卸载后再排空一轮异步链，让进行中的 loadFile 尽快 settle，避免句柄跨用例累积
  await flushPromises();
  await nextTick();
});

describe("FilePreview", () => {
  it.each([
    { label: "XMind 思维导图", mimeType: "application/vnd.xmind.workbook", cls: "xmind-stub" },
    { label: "DWG 图纸", mimeType: "image/vnd.dwg", cls: "dwg-stub" },
    { label: "DXF 图纸", mimeType: "image/vnd.dxf", cls: "dxf-stub" },
    { label: "3D 模型", mimeType: "model/gltf-binary", cls: "model-stub" },
    { label: "图片", mimeType: "image/png", cls: "image-stub" },
    { label: "PDF", mimeType: "application/pdf", cls: "pdf-stub" },
    { label: "Markdown", mimeType: "text/x-web-markdown", cls: "markdown-stub" },
    { label: "JSON", mimeType: "application/json", cls: "json-stub" },
    { label: "XML", mimeType: "application/xml", cls: "xml-stub" },
    { label: "Office 文档", mimeType: "application/msword", cls: "office-stub" },
    { label: "压缩包", mimeType: "application/zip", cls: "compression-stub" },
    { label: "纯文本", mimeType: "text/plain", cls: "text-stub" },
    { label: "视频", mimeType: "video/mp4", cls: "video-stub" },
    { label: "音频", mimeType: "audio/mpeg", cls: "audio-stub" },
  ])("按 mimeType 路由到 $label 查看器", async ({ mimeType, cls }) => {
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "a",
          source: "https://example.com/a.file",
          mimeType,
        },
      },
      global: { stubs },
    });
    // 各分支按需动态 import 第三方查看器，排空异步链后再断言路由结果
    await vi.waitFor(
      () => {
        expect(wrapper.find(`.${cls}`).exists()).toBe(true);
      },
      { timeout: 3000 },
    );
  });

  it("video 的 viewerOptions 取 video 段", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" },
        viewerOptions: { video: { preload: "metadata", autoplay: true } },
      },
      global: { stubs },
    });
    await flushPromises();

    const video = wrapper.findComponent(VideoStub);

    expect(video.props("preload")).toBe("metadata");
    expect(video.props("autoplay")).toBe(true);
  });

  it("视频分支发出 module-loading 起止事件，模块就绪后发出 preview-loading-start", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.emitted("module-loading-start")).toEqual([["视频"]]);
    expect(wrapper.emitted("module-loading-end")).toEqual([["视频"]]);
    expect(wrapper.emitted("preview-loading-start")).toHaveLength(1);
    // stub 子组件不抛出 ready，因此暂不触发 preview-loading-end
    expect(wrapper.emitted("preview-loading-end")).toBeUndefined();
  });

  it("子预览器抛出 ready 后透传 preview-loading-end", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" },
      },
      global: { stubs: { ...stubs, VideoViewer: ReadyVideoStub } },
    });
    await flushPromises();

    expect(wrapper.emitted("preview-loading-start")).toHaveLength(1);
    expect(wrapper.emitted("preview-loading-end")).toHaveLength(1);
  });

  it("加载过程中不先渲染未知预览，就绪后直接进入对应预览", async () => {
    const wrapper = mountFilePreview({
      props: { source: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" } },
      global: { stubs },
    });

    // 初次渲染、异步解析尚未完成：预览区未就绪，不应先挂载未知预览组件
    await nextTick();
    expect(wrapper.find(".unknown-stub").exists()).toBe(false);

    await flushPromises();

    expect(wrapper.find(".video-stub").exists()).toBe(true);
    expect(wrapper.find(".unknown-stub").exists()).toBe(false);
  });

  it("切换文件后清掉上一次的错误状态", async () => {
    const wrapper = mountFilePreview({
      props: { source: { name: "bad", source: "" } },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "文件地址为空",
    );

    await wrapper.setProps({
      source: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" },
    });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(false);
    expect(wrapper.find(".video-stub").exists()).toBe(true);
  });

  it("pdf 插槽拿到 fileUrl 与 mimeType 上下文", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.pdf", source: PDF, mimeType: "application/pdf" },
      },
      slots: {
        pdf: `<template #pdf="{ fileUrl, mimeType }"><div class="pdf-slot">{{ fileUrl }} | {{ mimeType }}</div></template>`,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".pdf-slot").text()).toBe(`${PDF} | application/pdf`);
  });

  it("带 charset 的 pdf 也命中 pdf 分支", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "a.pdf",
          source: PDF,
          mimeType: "application/pdf; charset=binary",
        },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".pdf-stub").exists()).toBe(true);
    expect(wrapper.find(".error-stub").exists()).toBe(false);
  });

  it("带 charset 的 mimeType 仍命中音频分支", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: {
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
    await flushPromises();

    expect(wrapper.find(".audio-stub").exists()).toBe(true);
  });

  it("customViewerMatcher 函数能匹配带 charset 的 mimeType", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "a.pdf",
          source: PDF,
          mimeType: "application/pdf; charset=binary",
        },
        customViewerMatcher: (_file: FileItem, mimeType?: string) =>
          mimeType?.split(";")[0].trim() === "application/pdf",
      },
      slots: {
        custom: '<div class="custom-slot">custom</div>',
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".custom-slot").exists()).toBe(true);
    expect(wrapper.find(".pdf-stub").exists()).toBe(false);
  });

  it("命中 customViewerMatcher 但没给 custom 插槽时退回未知预览", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "a.bin",
          source: PDF,
          mimeType: "application/octet-stream",
        },
        customViewerMatcher: () => true,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".unknown-stub").exists()).toBe(true);
    expect(wrapper.find(".error-stub").exists()).toBe(false);
  });

  it("关闭自动检测且缺少 mimeType 时落到错误页", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "x.bin", source: VIDEO },
        autoDetectType: false,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "未提供文件类型",
    );
  });

  it("blob 且创建 Object URL 失败时落到错误页", async () => {
    vi
      .spyOn(URL, "createObjectURL")
      .mockImplementation(() => {
        throw new Error("create object url failed");
      });

    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "blob.bin",
          source: new File(["x"], "blob.bin"),
        },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "文件地址生成失败",
    );
  });

  it("blob 且识别 MIME 抛错时落到错误页", async () => {
    const detectFileType = vi.fn(async () => {
      throw new Error("sniff fail");
    });
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "blob.bin",
          source: new File(["x"], "blob.bin"),
        },
        detectFileType,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "文件类型识别失败",
    );
  });

  it("detectFileType 识别出类型后写回并命中对应预览", async () => {
    const detectFileType = vi.fn(async () => "video/mp4");
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp4", source: VIDEO },
        detectFileType,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(detectFileType).toHaveBeenCalledWith(
      expect.objectContaining({ source: VIDEO }),
    );
    expect(wrapper.find(".video-stub").exists()).toBe(true);
  });

  it("customViewerMatcher 函数返回 true 时命中 custom 插槽", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "a.bin",
          source: PDF,
          mimeType: "application/octet-stream",
        },
        customViewerMatcher: (file: FileItem) =>
          file.mimeType === "application/octet-stream",
      },
      slots: { custom: '<div class="custom-slot">custom</div>' },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".custom-slot").exists()).toBe(true);
    expect(wrapper.find(".unknown-stub").exists()).toBe(false);
  });

  it("识别出类型后发出 file-type-detect-start 与 file-type-detect-end 事件", async () => {
    const detectFileType = vi.fn(async () => "video/mp4");
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp4", source: VIDEO },
        detectFileType,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.emitted("file-type-detect-start")).toHaveLength(1);
    expect(wrapper.emitted("file-type-detect-end")).toEqual([["video/mp4"]]);
  });

  it("关闭视频预览开关后落到未知预览", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" },
        enableVideo: false,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".video-stub").exists()).toBe(false);
    expect(wrapper.find(".unknown-stub").exists()).toBe(true);
  });

  it.each([
    { prop: "enableAudio", mimeType: "audio/mpeg", cls: "audio-stub" },
    { prop: "enableImage", mimeType: "image/png", cls: "image-stub" },
    { prop: "enablePdf", mimeType: "application/pdf", cls: "pdf-stub" },
    { prop: "enableOffice", mimeType: "application/msword", cls: "office-stub" },
    { prop: "enableModel", mimeType: "model/gltf-binary", cls: "model-stub" },
    { prop: "enableDwg", mimeType: "image/vnd.dwg", cls: "dwg-stub" },
    { prop: "enableDxf", mimeType: "image/vnd.dxf", cls: "dxf-stub" },
    { prop: "enableXml", mimeType: "application/xml", cls: "xml-stub" },
    { prop: "enableJson", mimeType: "application/json", cls: "json-stub" },
    // markdown 属于 text/*，关闭后会被纯文本分支兜底，不再落到未知预览
    { prop: "enableMarkdown", mimeType: "text/x-web-markdown", cls: "markdown-stub", fallback: "text-stub" },
    { prop: "enableText", mimeType: "text/plain", cls: "text-stub" },
    { prop: "enableXMind", mimeType: "application/vnd.xmind.workbook", cls: "xmind-stub" },
  ])("关闭 $prop 开关后不再进入对应查看器", async ({ prop, mimeType, cls, fallback }) => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a", source: VIDEO, mimeType },
        [prop]: false,
      } as Record<string, unknown>,
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(`.${cls}`).exists()).toBe(false);
    if (fallback) {
      expect(wrapper.find(`.${fallback}`).exists()).toBe(true);
    } else {
      expect(wrapper.find(".unknown-stub").exists()).toBe(true);
    }
  });

  it("音频网络错误按 MediaError.code 分流到对应原因", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp3", source: VIDEO, mimeType: "audio/mpeg" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper
      .findComponent(AudioStub)
      .vm.$emit("error", { code: 2, message: "NETWORK" });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "音频加载失败，请检查网络后重试",
    );
  });

  it("音频格式不支持错误按 MediaError.code 分流", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp3", source: VIDEO, mimeType: "audio/mpeg" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper
      .findComponent(AudioStub)
      .vm.$emit("error", { code: 4, message: "SRC_NOT_SUPPORTED" });
    await flushPromises();

    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "音频地址无效或格式不支持",
    );
  });

  it("媒体错误缺少 code 时不进入错误页", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp3", source: VIDEO, mimeType: "audio/mpeg" },
      },
      global: { stubs },
    });
    await flushPromises();

    const raw = new Error("broken audio");
    wrapper.findComponent(AudioStub).vm.$emit("error", raw);
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(false);
  });

  it("图片查看器错误分流为图片加载失败", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.png", source: PNG, mimeType: "image/png" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper.findComponent(ImageStub).vm.$emit("error", new Error("img broken"));
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "图片加载失败",
    );
  });

  it("3D 模型查看器错误分流为模型加载失败", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.glb", source: MODEL, mimeType: "model/gltf-binary" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper
      .findComponent(ModelStub)
      .vm.$emit("error", new Error("model broken"), "模型初始化失败");
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "3D 模型加载失败",
    );
  });

  it("PDF 文档错误透传查看器给出的错误描述", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.pdf", source: PDF, mimeType: "application/pdf" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper.findComponent(PdfStub).vm.$emit("error", "PDF 渲染失败");
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "PDF 渲染失败",
    );
  });

  it("Office 文档错误透传查看器给出的错误描述", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.doc", source: PDF, mimeType: "application/msword" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper.findComponent(OfficeStub).vm.$emit("error", "Office 服务不可用");
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "Office 服务不可用",
    );
  });

  it("文本类查看器上报带状态码的纯对象错误时走下载失败文案", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.md", source: PDF, mimeType: "text/x-web-markdown" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper
      .findComponent(MarkdownStub)
      .vm.$emit("error", { status: 403, text: "Forbidden" });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "文件下载失败：HTTP 403",
    );
  });

  it("文本类查看器抛出 Error 时走通用预览失败文案", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.md", source: PDF, mimeType: "text/x-web-markdown" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper
      .findComponent(MarkdownStub)
      .vm.$emit("error", new Error("parse failed"));
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "文件预览失败",
    );
  });

  it("视频解码错误按 MediaError.code 分流到损坏提示", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper.findComponent(VideoStub).vm.$emit("error", { code: 3 });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "视频文件损坏或格式不支持",
    );
  });

  it("加密压缩包缺少密码时上报加密提示", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.zip", source: ZIP, mimeType: "application/zip" },
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper.findComponent(CompressionStub).vm.$emit("password-required");
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "压缩包已加密，但未提供解压密码",
    );
  });

  it("对外暴露的 setError 可主动置错误态并透传原因", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.mp4", source: VIDEO, mimeType: "video/mp4" },
      },
      global: { stubs },
    });
    await flushPromises();

    const manual = new Error("manual");
    (
      wrapper.vm as unknown as {
        setError: (reason?: string, error?: unknown) => void;
      }
    ).setError("主动设置的错误", manual);
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "主动设置的错误",
    );
    expect(wrapper.emitted("error")?.[0]?.[0]).toBe(manual);
  });

  it("fetch 探测返回非 ok 时上报下载失败状态", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response("not found", { status: 404, statusText: "Not Found" }),
      ),
    );
    const wrapper = mountFilePreview({
      props: { source: { name: "x.bin", source: VIDEO } },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "文件下载失败：HTTP 404",
    );
  });

  it("fetch 探测网络异常时上报下载失败", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const wrapper = mountFilePreview({
      props: { source: { name: "x.bin", source: VIDEO } },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".error-stub").exists()).toBe(true);
    expect(wrapper.findComponent(ErrorStub).props("reason")).toBe(
      "文件下载失败",
    );
  });

  it("切源后旧代探测晚到的结果不覆盖新代、也不冒泡错误", async () => {
    let resolveFirst: (response: Response) => void;
    const firstFetch = new Promise<Response>((resolve) => {
      resolveFirst = resolve;
    });
    vi.stubGlobal("fetch", vi.fn().mockReturnValueOnce(firstFetch));

    const wrapper = mountFilePreview({
      props: { source: { name: "a.bin", source: VIDEO } },
      global: { stubs },
    });
    await flushPromises();

    // 切换到自带 mimeType 的视频文件，不依赖在途探测
    await wrapper.setProps({
      source: { name: "b.mp4", source: VIDEO, mimeType: "video/mp4" },
    });
    await flushPromises();

    expect(wrapper.find(".video-stub").exists()).toBe(true);

    // 旧代首次探测此时才返回，其结果必须被代际守卫丢弃
    resolveFirst!(
      new Response("old", {
        status: 200,
        headers: { "Content-Type": "application/octet-stream" },
      }),
    );
    await flushPromises();

    expect(wrapper.find(".video-stub").exists()).toBe(true);
    expect(wrapper.find(".error-stub").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("卸载后迟到的探测结果不再置错误态", async () => {
    let resolveFirst: (response: Response) => void;
    const firstFetch = new Promise<Response>((resolve) => {
      resolveFirst = resolve;
    });
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(firstFetch));

    const wrapper = mountFilePreview({
      props: { source: { name: "a.bin", source: VIDEO } },
      global: { stubs },
    });
    await flushPromises();

    wrapper.unmount();
    await flushPromises();

    // 卸载后在途探测返回，代际守卫丢弃，不应抛出未捕获错误或残留错误态
    resolveFirst!(
      new Response("old", {
        status: 200,
        headers: { "Content-Type": "application/octet-stream" },
      }),
    );
    await flushPromises();
  });

  it("命中压缩包类型时渲染压缩查看器并透传来源地址与 MIME", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.zip", source: ZIP, mimeType: "application/zip" },
      },
      global: { stubs },
    });
    await flushPromises();

    const compression = wrapper.findComponent(CompressionStub);

    expect(compression.exists()).toBe(true);
    expect(compression.props("source")).toEqual(
      expect.objectContaining({ file: ZIP, mimeType: "application/zip" }),
    );
  });

  it("关闭压缩包预览开关后退回未知预览", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.zip", source: ZIP, mimeType: "application/zip" },
        enableCompression: false,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".compression-stub").exists()).toBe(false);
    expect(wrapper.find(".unknown-stub").exists()).toBe(true);
  });

  it("加密压缩包的密码透传给压缩查看器来源", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "a.zip",
          source: ZIP,
          mimeType: "application/zip",
          password: "123456",
        },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.findComponent(CompressionStub).props("source")).toEqual(
      expect.objectContaining({ password: "123456" }),
    );
  });

  it("compression 顶层插槽拿到 fileUrl 与 mimeType 上下文", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.zip", source: ZIP, mimeType: "application/zip" },
      },
      slots: {
        compression: `<template #compression="{ fileUrl, mimeType }"><div class="compression-slot">{{ fileUrl }} | {{ mimeType }}</div></template>`,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".compression-slot").text()).toBe(
      `${ZIP} | application/zip`,
    );
  });

  it("compression-preview 插槽接收子文件的作用域属性", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.zip", source: ZIP, mimeType: "application/zip" },
      },
      slots: {
        "compression-preview": `
          <template #compression-preview="{ extension, file, originalName, mimeType, fileEncoding }">
            <div class="compression-preview-slot">{{ extension }} | {{ file }} | {{ originalName }} | {{ mimeType }} | {{ fileEncoding }}</div>
          </template>
        `,
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper.findComponent(CompressionStub).vm.select();
    await flushPromises();

    expect(wrapper.find(".compression-preview-slot").text()).toBe(
      "zip | inner.txt | inner.txt | application/zip | utf-8",
    );
  });

  it("viewerOptions.compression 去掉 source 后透传其余配置", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.zip", source: ZIP, mimeType: "application/zip" },
        viewerOptions: {
          compression: { source: ZIP, showPreview: true, minSplitSize: 0.2 },
        },
      },
      global: { stubs },
    });
    await flushPromises();

    const compression = wrapper.findComponent(CompressionStub);

    expect(compression.props("showPreview")).toBe(true);
    expect(compression.props("minSplitSize")).toBe(0.2);
    expect(compression.props("source")).not.toHaveProperty("source");
  });

  it("开启全景预览且来源带 sphere 标志时加载全景模块", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "sphere.jpg", source: PNG, mimeType: "image/png", sphere: true },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.emitted("module-loading-start")).toContainEqual(["全景图"]);
    expect(wrapper.find(".image-stub").exists()).toBe(true);
  });

  it("关闭 enableSphereImage 时即使带 sphere 标志也走普通图片分支", async () => {
    const wrapper = mountFilePreview({
      props: {
        enableSphereImage: false,
        source: { name: "sphere.jpg", source: PNG, mimeType: "image/png", sphere: true },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.emitted("module-loading-start")).toEqual([["图片"]]);
    expect(wrapper.find(".image-stub").exists()).toBe(true);
  });
});
