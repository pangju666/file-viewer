import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, nextTick } from "vue";

import PdfViewer from "@/components/viewer/PdfViewer.vue";
import type { PdfUrl } from "@/types/file.ts";

// 与 story/PdfViewer.story.vue 里的 pdfFixtures 保持一致
const pdfFixtures = [
  {
    name: "Sample A4 PDF",
    filename: "sample-a4.pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
  },
  {
    name: "Sample PDF with fit size images",
    filename: "sample-images-fit.pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-images-fit.pdf",
  },
  {
    name: "Sample Multilingual Texts PDF",
    filename: "sample-multilingual-text.pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-multilingual-text.pdf",
  },
];

const DEFAULT_BASE = "https://mozilla.github.io/pdf.js/web/viewer.html";
const SRC = pdfFixtures[0].source;
const ONLY_OFFICE_SERVER = "https://onlyoffice.example.com";

type ConfigShape = {
  documentType?: string;
  token?: string;
  type?: string;
  document: {
    fileType?: string;
    key: string;
    title?: string;
    url: string;
    permissions: Record<string, boolean>;
  };
  editorConfig: {
    lang?: string;
    region?: string;
    mode?: string;
  };
  events: {
    onAppReady: () => void;
    onError: (event: {
      data?: { errorDescription?: string; errorCode?: number };
    }) => void;
  };
};

// 静态 import 的 DocumentEditor 在挂载时会加载 DocsAPI 脚本，单测里替换成只承接 props 的壳
const DocumentEditorStub = defineComponent({
  name: "DocumentEditor",
  props: {
    id: { type: String, required: true },
    documentServerUrl: { type: String, required: true },
    config: { type: Object, required: true },
  },
  template: `<div class="doc-editor-stub"></div>`,
});

type PdfProps = { src: PdfUrl | string } & Record<string, unknown>;

const mountPdf = (props: PdfProps) =>
  mount(PdfViewer, {
    props,
    global: { stubs: { DocumentEditor: DocumentEditorStub } },
  });

const getIframeSrc = (wrapper: ReturnType<typeof mountPdf>) =>
  wrapper.find("iframe").attributes("src");

const getConfig = (wrapper: ReturnType<typeof mountPdf>) =>
  wrapper.findComponent(DocumentEditorStub).props("config") as ConfigShape;

const expectViewerUrl = (src: string, base = DEFAULT_BASE) =>
  `${base}?file=${encodeURIComponent(src)}`;

describe("PdfViewer（pdfjs 模式）", () => {
  it("默认模式下渲染 pdf.js viewer，并把地址拼进 file 参数", () => {
    const wrapper = mountPdf({ src: SRC });

    expect(wrapper.find("iframe").exists()).toBe(true);
    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(SRC));
    expect(wrapper.find(".doc-editor-stub").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it.each(pdfFixtures)("渲染 $filename 的预览地址", ({ source }) => {
    const wrapper = mountPdf({ src: source });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(source));
  });

  it("对象地址取 url 字段", () => {
    const wrapper = mountPdf({ src: { url: SRC } });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(SRC));
  });

  it("自定义 pdfjsViewBaseUrl 生效", () => {
    const base = "https://example.com/pdfjs/viewer.html";
    const wrapper = mountPdf({ src: SRC, pdfjsViewBaseUrl: base });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(SRC, base));
  });

  it("地址中的空格、中文与查询符被完整编码", () => {
    const tricky = "https://example.com/中文 文件.pdf?q=a&b=1#page=2";
    const wrapper = mountPdf({ src: tricky });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(tricky));
  });

  it("iframe load 后抛出 ready", async () => {
    const wrapper = mountPdf({ src: SRC });

    await wrapper.find("iframe").trigger("load");

    expect(wrapper.emitted("ready")).toHaveLength(1);
  });
});

describe("PdfViewer（onlyOffice 模式）", () => {
  it("配置服务器地址后渲染 DocumentEditor 而不是 iframe", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
    });

    expect(wrapper.findComponent(DocumentEditorStub).exists()).toBe(true);
    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(
      wrapper.findComponent(DocumentEditorStub).props("documentServerUrl"),
    ).toBe(ONLY_OFFICE_SERVER);
  });

  it("透传 id 与文档基础配置", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
      id: "pdf-editor-test",
    });

    expect(wrapper.findComponent(DocumentEditorStub).props("id")).toBe(
      "pdf-editor-test",
    );

    const config = getConfig(wrapper);
    expect(config.documentType).toBe("pdf");
    expect(config.document.fileType).toBe("pdf");
    expect(config.document.url).toBe(SRC);
    expect(config.type).toBe("embedded");
    expect(config.document.permissions).toEqual({
      copy: true,
      download: true,
      print: true,
      chat: false,
      comment: false,
    });
  });

  it("默认 id 为 only-office-pdf-editor", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
    });

    expect(wrapper.findComponent(DocumentEditorStub).props("id")).toBe(
      "only-office-pdf-editor",
    );
  });

  it("editorConfig 默认使用 zh / zh-CN 且处于只读模式", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
    });

    expect(getConfig(wrapper).editorConfig).toMatchObject({
      lang: "zh",
      region: "zh-CN",
      mode: "view",
    });
  });

  it("自定义 lang 与 region 透传到 editorConfig", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
      lang: "en",
      region: "en-US",
    });

    expect(getConfig(wrapper).editorConfig).toMatchObject({
      lang: "en",
      region: "en-US",
    });
  });

  it("对象地址上的 key 作为文档 key", () => {
    const wrapper = mountPdf({
      src: { url: SRC, key: "doc-key-001" },
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
    });

    expect(getConfig(wrapper).document.key).toBe("doc-key-001");
  });

  it("未提供 key 时自动生成非空文档 key", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
    });

    const { key } = getConfig(wrapper).document;
    expect(typeof key).toBe("string");
    expect(key.length).toBeGreaterThanOrEqual(10);
  });

  it("title 与非空 token 透传到配置", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
      title: "季度报告.pdf",
      token: "jwt-token",
    });

    const config = getConfig(wrapper);
    expect(config.document.title).toBe("季度报告.pdf");
    expect(config.token).toBe("jwt-token");
  });

  it("title 与 token 为空时不写入配置", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
      title: "   ",
      token: "",
    });

    const config = getConfig(wrapper);
    expect(config.document.title).toBeUndefined();
    expect(config.token).toBeUndefined();
  });

  it("onAppReady 触发 ready 事件", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
    });

    getConfig(wrapper).events.onAppReady();

    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("onError 带回 errorDescription 与 errorCode", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
    });

    getConfig(wrapper).events.onError({
      data: { errorDescription: "下载失败", errorCode: 3 },
    });

    expect(wrapper.emitted("error")).toEqual([["下载失败", 3]]);
  });

  it("onError 缺少 data 时不抛错误事件", () => {
    const wrapper = mountPdf({
      src: SRC,
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
    });

    getConfig(wrapper).events.onError({});

    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("缺少服务器地址时告警且不渲染任何预览", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const wrapper = mountPdf({ src: SRC, mode: "onlyOffice" });

    expect(warn).toHaveBeenCalledWith(
      "[PdfViewer] 未配置 OnlyOffice 服务器地址 (onlyOfficeServerUrl)。",
    );
    expect(wrapper.emitted("error")).toEqual([
      ["无法加载文档，预览服务不可用"],
    ]);
    expect(wrapper.findComponent(DocumentEditorStub).exists()).toBe(false);
    expect(wrapper.find("iframe").exists()).toBe(false);

    warn.mockRestore();
  });

  it("地址为空时不渲染 DocumentEditor", () => {
    const wrapper = mountPdf({
      src: "",
      mode: "onlyOffice",
      onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
    });

    expect(wrapper.findComponent(DocumentEditorStub).exists()).toBe(false);
    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("error")).toEqual([["文件地址为空"]]);
  });
});

describe("PdfViewer（地址校验）", () => {
  it.each(["", "   "])("字符串地址 %j 上报空地址错误", (src) => {
    const wrapper = mountPdf({ src });

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("error")).toEqual([["文件地址为空"]]);
  });

  it.each([{ url: "" }, { url: "   " }])(
    "对象地址 %o 上报空地址错误",
    (src) => {
      const wrapper = mountPdf({ src });

      expect(wrapper.find("iframe").exists()).toBe(false);
      expect(wrapper.emitted("error")).toEqual([["文件地址为空"]]);
    },
  );

  it("地址从有效切到空时补发错误", async () => {
    const wrapper = mountPdf({ src: SRC });
    expect(wrapper.emitted("error")).toBeUndefined();

    await wrapper.setProps({ src: "" });

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("error")).toEqual([["文件地址为空"]]);
  });

  it("地址从空切到有效时渲染并更新 iframe", async () => {
    const wrapper = mountPdf({ src: "" });
    expect(wrapper.find("iframe").exists()).toBe(false);

    await wrapper.setProps({ src: pdfFixtures[2].source });
    await nextTick();

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(pdfFixtures[2].source));
  });

  it("切换有效地址后 iframe 指向新的文件", async () => {
    const wrapper = mountPdf({ src: pdfFixtures[0].source });

    await wrapper.setProps({ src: pdfFixtures[1].source });
    await nextTick();

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(pdfFixtures[1].source));
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
