import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// 组件在 onlyOffice 模式下动态 import("@onlyoffice/document-editor-vue")，
// 这里 mock 掉该模块，返回一个只承接 props 的壳组件，避免在 jsdom 下加载真实 DocsAPI。
vi.mock("@onlyoffice/document-editor-vue", () => ({
  DocumentEditor: {
    name: "DocumentEditor",
    props: {
      id: { type: String, required: true },
      documentServerUrl: { type: String, required: true },
      config: { type: Object, required: true },
    },
    template: `<div class="doc-editor-stub"></div>`,
  },
}));

// pdfjs-viewer 为浏览器自定义元素，单测环境不加载真实实现，仅让 onMounted 内的动态 import 成功。
vi.mock("@missing-elements/pdfjs-viewer", () => ({}));

import PdfViewer from "@/components/viewer/PdfViewer.vue";
import type { PdfViewerSource } from "@/types/common.ts";
import { pdfFixtures } from "../../fixtures/pdf.ts";

const SRC = pdfFixtures[0].source;
const ONLY_OFFICE_SERVER = "https://onlyoffice.example.com";

// pdfjs-viewer-element 是浏览器自定义元素，jsdom 不加载真实实现；这里注册一个桩元素，
// 其 initPromise 解析出带 open 桩方法的查看器应用，让组件 watch 能拿到 viewerApp 并赋值
// pdfjsViewer，使实例判空与文件类型校验路径可在单测中被覆盖。
// open 保持 pending：await 不会完成，从而不自发发出 ready，与旧版 jsdom 下 viewerApp 为空、
// 不进入 open-ready 链路的行为对齐；文件类型校验发生在 open 之前，不受影响。
const pdfjsViewerApp = {
  open: vi.fn(() => new Promise(() => {})),
};

if (customElements.get("pdfjs-viewer-element") === undefined) {
  customElements.define(
    "pdfjs-viewer-element",
    class extends HTMLElement {
      initPromise: Promise<{ viewerApp: typeof pdfjsViewerApp }> = Promise.resolve(
        { viewerApp: pdfjsViewerApp },
      );
    },
  );
}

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

type PdfProps = { source: PdfViewerSource | string } & Record<string, unknown>;

const mountPdf = async (props: PdfProps) => {
  const wrapper = mount(PdfViewer, { props });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const findEditor = (wrapper: Awaited<ReturnType<typeof mountPdf>>) =>
  wrapper.findComponent({ name: "DocumentEditor" });

const getConfig = (wrapper: Awaited<ReturnType<typeof mountPdf>>) =>
  findEditor(wrapper).props("config") as ConfigShape;

const findPdfjsElement = (wrapper: Awaited<ReturnType<typeof mountPdf>>) =>
  wrapper.find("pdfjs-viewer-element");

const onlyOfficeProps = (source: PdfProps["source"]) => ({
  source,
  mode: "onlyOffice",
  onlyOfficeOptions: { onlyOfficeServerUrl: ONLY_OFFICE_SERVER },
});

describe("PdfViewer（pdfjs 模式）", () => {
  it("默认模式下渲染 pdfjs 查看器元素，不渲染编辑器", async () => {
    const wrapper = await mountPdf({ source: SRC });

    expect(findPdfjsElement(wrapper).exists()).toBe(true);
    expect(findEditor(wrapper).exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it.each(pdfFixtures)("渲染 $originalName 的 pdfjs 查看器", async ({ source }) => {
    const wrapper = await mountPdf({ source });

    expect(findPdfjsElement(wrapper).exists()).toBe(true);
  });

  it("对象来源取 source 字段并透传默认 locale", async () => {
    const wrapper = await mountPdf({
      source: { source: SRC, mimeType: "application/pdf" },
    });

    const element = findPdfjsElement(wrapper);
    expect(element.exists()).toBe(true);
    expect(element.attributes("locale")).toBe("zh-CN");
  });

  it("传入 pdfjsViewerAttributes 时透传到查看器元素", async () => {
    const wrapper = await mountPdf({
      source: SRC,
      pdfjsViewerAttributes: { locale: "en", zoom: "page-fit" },
    });

    const element = findPdfjsElement(wrapper);
    expect(element.attributes("locale")).toBe("en");
    expect(element.attributes("zoom")).toBe("page-fit");
  });

  it("未知 MIME 类型判为 unsupported-type，不渲染查看器", async () => {
    const wrapper = await mountPdf({
      source: { source: SRC, mimeType: "application/octet-stream" },
    });

    expect(wrapper.emitted("unsupported-type")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it.each(["", "   "])("空字符串地址 %j 发出 empty-source", async (source) => {
    const wrapper = await mountPdf({ source });

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("空对象来源发出 empty-source", async () => {
    const wrapper = await mountPdf({ source: { source: "" } });

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });
});

describe("PdfViewer（onlyOffice 模式）", () => {
  it("配置服务器地址后渲染 DocumentEditor 而不是 pdfjs 查看器", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));

    expect(findEditor(wrapper).exists()).toBe(true);
    expect(findPdfjsElement(wrapper).exists()).toBe(false);
    expect(findEditor(wrapper).props("documentServerUrl")).toBe(
      ONLY_OFFICE_SERVER,
    );
  });

  it("透传 id 与文档基础配置", async () => {
    const wrapper = await mountPdf({
      ...onlyOfficeProps(SRC),
      onlyOfficeOptions: {
        id: "pdf-editor-test",
        onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
      },
    });

    expect(findEditor(wrapper).props("id")).toBe("pdf-editor-test");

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

  it("默认 id 为 only-office-pdf-editor", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));

    expect(findEditor(wrapper).props("id")).toBe("only-office-pdf-editor");
  });

  it("editorConfig 默认使用 zh / zh-CN 且处于只读模式", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));

    expect(getConfig(wrapper).editorConfig).toMatchObject({
      lang: "zh",
      region: "zh-CN",
      mode: "view",
    });
  });

  it("自定义 lang 与 region 透传到 editorConfig", async () => {
    const wrapper = await mountPdf({
      ...onlyOfficeProps(SRC),
      onlyOfficeOptions: {
        lang: "en",
        region: "en-US",
        onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
      },
    });

    expect(getConfig(wrapper).editorConfig).toMatchObject({
      lang: "en",
      region: "en-US",
    });
  });

  it("对象来源上的 key 作为文档 key", async () => {
    const wrapper = await mountPdf(
      onlyOfficeProps({ source: SRC, key: "doc-key-001" }),
    );

    expect(getConfig(wrapper).document.key).toBe("doc-key-001");
  });

  it("未提供 key 时自动生成非空文档 key", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));

    const { key } = getConfig(wrapper).document;
    expect(typeof key).toBe("string");
    expect(key.length).toBeGreaterThanOrEqual(10);
  });

  it("title 与非空 token 透传到配置", async () => {
    const wrapper = await mountPdf({
      ...onlyOfficeProps(SRC),
      source: { source: SRC, title: "季度报告.pdf" },
      onlyOfficeOptions: {
        token: "jwt-token",
        onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
      },
    });

    const config = getConfig(wrapper);
    expect(config.document.title).toBe("季度报告.pdf");
    expect(config.token).toBe("jwt-token");
  });

  it("title 与 token 为空时不写入配置", async () => {
    const wrapper = await mountPdf({
      ...onlyOfficeProps(SRC),
      source: { source: SRC, title: "   " },
      onlyOfficeOptions: {
        token: "",
        onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
      },
    });

    const config = getConfig(wrapper);
    expect(config.document.title).toBeUndefined();
    expect(config.token).toBeUndefined();
  });

  it("onAppReady 触发 ready 事件", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));

    getConfig(wrapper).events.onAppReady();

    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("onError 带回 errorDescription 与 errorCode", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));

    getConfig(wrapper).events.onError({
      data: { errorDescription: "下载失败", errorCode: 3 },
    });

    expect(wrapper.emitted("error")).toEqual([
      [{ errorDescription: "下载失败", errorCode: 3 }],
    ]);
  });

  it("onError 缺少 data 时不抛错误事件", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));

    getConfig(wrapper).events.onError({});

    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("未知 MIME 类型判为 unsupported-type，不渲染编辑器", async () => {
    const wrapper = await mountPdf(
      onlyOfficeProps({ source: SRC, mimeType: "application/octet-stream" }),
    );

    expect(wrapper.emitted("unsupported-type")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});

describe("PdfViewer（地址与模式边界）", () => {
  it("缺少服务器地址时告警且不渲染任何预览", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const wrapper = await mountPdf({ source: SRC, mode: "onlyOffice" });

    const error = wrapper.emitted("error")?.[0]?.[0];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("未配置文档预览服务地址，无法加载文档");
    expect(findEditor(wrapper).exists()).toBe(false);
    expect(findPdfjsElement(wrapper).exists()).toBe(false);

    errorSpy.mockRestore();
  });

  it("地址从有效切到空时发出 empty-source", async () => {
    const wrapper = await mountPdf({ source: SRC });
    expect(wrapper.emitted("error")).toBeUndefined();

    await wrapper.setProps({ source: "" });
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it.each(["", "   "])("字符串地址 %j 初始为空时发出 empty-source", async (source) => {
    const wrapper = await mountPdf({ source });

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});

describe("PdfViewer（竞态与切源守卫）", () => {
  const SRC_B = pdfFixtures[1].source;

  it("OnlyOffice 连续切源，编辑器配置落到最新来源", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));
    expect(getConfig(wrapper).document.url).toBe(SRC);

    await wrapper.setProps({ source: SRC_B });
    await flushPromises();
    await nextTick();

    expect(getConfig(wrapper).document.url).toBe(SRC_B);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("切源后旧代的 onAppReady 回调被丢弃，不再触发 ready", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));
    const oldEvents = getConfig(wrapper).events;

    await wrapper.setProps({ source: SRC_B });
    await flushPromises();
    await nextTick();

    // 旧代回调在换代际后调用，必须被代际守卫丢弃
    oldEvents.onAppReady();
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("切源后旧代的 onError 回调被丢弃，不再触发 error", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));
    const oldEvents = getConfig(wrapper).events;

    await wrapper.setProps({ source: SRC_B });
    await flushPromises();
    await nextTick();

    oldEvents.onError({ data: { errorDescription: "旧代失败", errorCode: 9 } });
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("有效来源切到空源：仅发出 empty-source，不残留 ready/error", async () => {
    const wrapper = await mountPdf({ source: SRC });

    await wrapper.setProps({ source: "" });
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("ready")).toBeUndefined();
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("类型不支持后切到有效来源：新代正常加载，不重复报 unsupported-type", async () => {
    const wrapper = await mountPdf(
      onlyOfficeProps({ source: SRC, mimeType: "application/octet-stream" }),
    );
    expect(wrapper.emitted("unsupported-type")).toHaveLength(1);

    await wrapper.setProps({ source: SRC_B });
    await flushPromises();
    await nextTick();

    expect(getConfig(wrapper).document.url).toBe(SRC_B);
    expect(wrapper.emitted("unsupported-type")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("切到空源时复位 OnlyOffice 编辑器配置", async () => {
    const wrapper = await mountPdf(onlyOfficeProps(SRC));
    expect(getConfig(wrapper).document.url).toBe(SRC);

    await wrapper.setProps({ source: "" });
    await flushPromises();
    await nextTick();

    expect(getConfig(wrapper)).toEqual({});
  });

  it("pdfjs 模式连续切源不抛错，查看器元素保持复用", async () => {
    const wrapper = await mountPdf({ source: SRC });
    expect(findPdfjsElement(wrapper).exists()).toBe(true);

    await wrapper.setProps({ source: SRC_B });
    await flushPromises();
    await nextTick();

    expect(findPdfjsElement(wrapper).exists()).toBe(true);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
