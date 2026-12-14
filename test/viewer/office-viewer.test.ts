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

import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import type { OnlyOfficeUrl } from "@/types/common.ts";

// 与 story/OfficeViewer.story.vue 里的 officeFixtures 保持一致
const officeFixtures = [
  {
    name: "Sample DOC",
    filename: "sample5.doc",
    mimeType: "application/msword",
    source: "https://disk.sample.cat/samples/docx/sample5.doc",
  },
  {
    name: "Sample DOCX 4",
    filename: "sample4.docx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    source: "https://disk.sample.cat/samples/docx/sample4.docx",
  },
  {
    name: "Sample XLS 1",
    filename: "sample1.xls",
    mimeType: "application/vnd.ms-excel",
    source: "https://disk.sample.cat/samples/xlsx/sample1.xls",
  },
  {
    name: "Sample XLSX 2",
    filename: "sample2.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    source: "https://disk.sample.cat/samples/xlsx/sample2.xlsx",
  },
  {
    name: "Sample PPT",
    filename: "file_example_PPT_1MB.ppt",
    mimeType: "application/vnd.ms-powerpoint",
    source: "https://disk.sample.cat/samples/pptx/file_example_PPT_1MB.ppt",
  },
  {
    name: "Sample PPTX 2 (with image)",
    filename: "sample2.pptx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    source: "https://disk.sample.cat/samples/pptx/sample2.pptx",
  },
];

// mimeType 到 OnlyOffice 文档类型/文件后缀的映射，覆盖组件里 switch 的全部分支
const mimeTypeCases = [
  {
    mimeType: "application/msword",
    documentType: "word",
    fileType: "doc",
  },
  {
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    documentType: "word",
    fileType: "docx",
  },
  {
    mimeType: "application/vnd.ms-excel",
    documentType: "cell",
    fileType: "xls",
  },
  {
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    documentType: "cell",
    fileType: "xlsx",
  },
  {
    mimeType: "application/vnd.ms-powerpoint",
    documentType: "slide",
    fileType: "ppt",
  },
  {
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    documentType: "slide",
    fileType: "pptx",
  },
];

const DEFAULT_BASE = "https://view.officeapps.live.com/op/embed.aspx";
const SRC = officeFixtures[0].source;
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

type OfficeProps = { src: OnlyOfficeUrl | string } & Record<string, unknown>;

const mountOffice = async (props: OfficeProps) => {
  const wrapper = mount(OfficeViewer, { props });
  // 等 onMounted 内的动态 import 冲完微任务，DocumentEditor 才会被赋值并渲染
  await flushPromises();
  await nextTick();
  return wrapper;
};

const findEditor = (wrapper: Awaited<ReturnType<typeof mountOffice>>) =>
  wrapper.findComponent({ name: "DocumentEditor" });

const getIframeSrc = (wrapper: Awaited<ReturnType<typeof mountOffice>>) =>
  wrapper.find("iframe").attributes("src");

const getConfig = (wrapper: Awaited<ReturnType<typeof mountOffice>>) =>
  findEditor(wrapper).props("config") as ConfigShape;

const onlyOfficeProps = (src: OfficeProps["src"]) => ({
  src,
  mode: "onlyOffice",
  onlyOfficeServerUrl: ONLY_OFFICE_SERVER,
});

const expectViewerUrl = (src: string, base = DEFAULT_BASE) =>
  `${base}?src=${encodeURIComponent(src)}`;

describe("OfficeViewer（microsoft 模式）", () => {
  it("默认模式下渲染 Office 在线预览，并把地址拼进 src 参数", async () => {
    const wrapper = await mountOffice({ src: SRC });

    expect(wrapper.find("iframe").exists()).toBe(true);
    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(SRC));
    expect(findEditor(wrapper).exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it.each(officeFixtures)("渲染 $filename 的预览地址", async ({ source }) => {
    const wrapper = await mountOffice({ src: source });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(source));
  });

  it("对象地址取 url 字段", async () => {
    const wrapper = await mountOffice({
      src: { url: SRC, mimeType: "application/msword" },
    });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(SRC));
  });

  it("自定义 microsoftViewBaseUrl 生效", async () => {
    const base = "https://view.officeapps.live.com/op/view.aspx";
    const wrapper = await mountOffice({
      src: SRC,
      microsoftViewBaseUrl: base,
    });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(SRC, base));
  });

  it("地址中的空格、中文与查询符被完整编码", async () => {
    const tricky = "https://example.com/季度 报告.docx?q=a&b=1#page=2";
    const wrapper = await mountOffice({ src: tricky });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(tricky));
  });

  it("iframe load 后抛出 ready", async () => {
    const wrapper = await mountOffice({ src: SRC });

    await wrapper.find("iframe").trigger("load");

    expect(wrapper.emitted("ready")).toHaveLength(1);
  });
});

describe("OfficeViewer（onlyOffice 模式）", () => {
  it("配置服务器地址后渲染 DocumentEditor 而不是 iframe", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    expect(findEditor(wrapper).exists()).toBe(true);
    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(findEditor(wrapper).props("documentServerUrl")).toBe(
      ONLY_OFFICE_SERVER,
    );
  });

  it("透传 id 与文档基础配置", async () => {
    const wrapper = await mountOffice({
      ...onlyOfficeProps(SRC),
      id: "office-editor-test",
    });

    expect(findEditor(wrapper).props("id")).toBe("office-editor-test");

    const config = getConfig(wrapper);
    expect(config.type).toBe("embedded");
    expect(config.document.url).toBe(SRC);
    expect(config.document.permissions).toEqual({
      copy: true,
      download: true,
      print: true,
      chat: false,
      comment: false,
    });
  });

  it("默认 id 为 only-office-editor", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    expect(findEditor(wrapper).props("id")).toBe("only-office-editor");
  });

  it.each(mimeTypeCases)(
    "mimeType $mimeType 映射为 $documentType / $fileType",
    async ({ mimeType, documentType, fileType }) => {
      const wrapper = await mountOffice(
        onlyOfficeProps({ url: SRC, mimeType }),
      );

      const config = getConfig(wrapper);
      expect(config.documentType).toBe(documentType);
      expect(config.document.fileType).toBe(fileType);
    },
  );

  it("字符串地址缺少 mimeType 时不写 documentType 与 fileType", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    const config = getConfig(wrapper);
    expect(config.documentType).toBeUndefined();
    expect(config.document.fileType).toBeUndefined();
  });

  it("未知 mimeType 时不写 documentType 与 fileType", async () => {
    const wrapper = await mountOffice(
      onlyOfficeProps({ url: SRC, mimeType: "application/pdf" }),
    );

    const config = getConfig(wrapper);
    expect(config.documentType).toBeUndefined();
    expect(config.document.fileType).toBeUndefined();
  });

  it("editorConfig 默认使用 zh / zh-CN 且处于只读模式", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    expect(getConfig(wrapper).editorConfig).toMatchObject({
      lang: "zh",
      region: "zh-CN",
      mode: "view",
    });
  });

  it("自定义 lang 与 region 透传到 editorConfig", async () => {
    const wrapper = await mountOffice({
      ...onlyOfficeProps(SRC),
      lang: "en",
      region: "en-US",
    });

    expect(getConfig(wrapper).editorConfig).toMatchObject({
      lang: "en",
      region: "en-US",
    });
  });

  it("对象地址上的 key 作为文档 key", async () => {
    const wrapper = await mountOffice(
      onlyOfficeProps({
        url: SRC,
        mimeType: "application/msword",
        key: "office-key-001",
      }),
    );

    expect(getConfig(wrapper).document.key).toBe("office-key-001");
  });

  it("未提供 key 时自动生成非空文档 key", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    const { key } = getConfig(wrapper).document;
    expect(typeof key).toBe("string");
    expect(key.length).toBeGreaterThanOrEqual(10);
  });

  it("title 与非空 token 透传到配置", async () => {
    const wrapper = await mountOffice({
      ...onlyOfficeProps(SRC),
      title: "季度报告.docx",
      token: "jwt-token",
    });

    const config = getConfig(wrapper);
    expect(config.document.title).toBe("季度报告.docx");
    expect(config.token).toBe("jwt-token");
  });

  it("title 与 token 为空时不写入配置", async () => {
    const wrapper = await mountOffice({
      ...onlyOfficeProps(SRC),
      title: "   ",
      token: "",
    });

    const config = getConfig(wrapper);
    expect(config.document.title).toBeUndefined();
    expect(config.token).toBeUndefined();
  });

  it("onAppReady 触发 ready 事件", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    getConfig(wrapper).events.onAppReady();

    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("onError 带回 errorDescription 与 errorCode", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    getConfig(wrapper).events.onError({
      data: { errorDescription: "下载失败", errorCode: 3 },
    });

    expect(wrapper.emitted("error")).toEqual([["下载失败", 3]]);
  });

  it("onError 缺少 data 时不抛错误事件", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    getConfig(wrapper).events.onError({});

    expect(wrapper.emitted("error")).toBeUndefined();
  });
});

describe("OfficeViewer（地址与模式边界）", () => {
  it("缺少服务器地址时告警且不渲染任何预览", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const wrapper = await mountOffice({ src: SRC, mode: "onlyOffice" });

    expect(warn).toHaveBeenCalledWith(
      "[OfficeViewer] 未配置 OnlyOffice 服务器地址 (onlyOfficeServerUrl)。",
    );
    expect(wrapper.emitted("error")).toEqual([
      ["无法加载文档，预览服务不可用"],
    ]);
    expect(findEditor(wrapper).exists()).toBe(false);
    expect(wrapper.find("iframe").exists()).toBe(false);

    warn.mockRestore();
  });

  it("缺少服务器地址且地址为空时先后抛出两条错误", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const wrapper = await mountOffice({ src: "", mode: "onlyOffice" });

    expect(wrapper.emitted("error")).toEqual([
      ["无法加载文档，预览服务不可用"],
      ["文件地址为空"],
    ]);

    warn.mockRestore();
  });

  it("地址为空时不渲染 DocumentEditor", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(""));

    expect(findEditor(wrapper).exists()).toBe(false);
    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("error")).toEqual([["文件地址为空"]]);
  });

  it.each(["", "   "])("字符串地址 %j 上报空地址错误", async (src) => {
    const wrapper = await mountOffice({ src });

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("error")).toEqual([["文件地址为空"]]);
  });

  it.each([
    { url: "", mimeType: "application/msword" },
    { url: "   ", mimeType: "application/msword" },
  ])("对象地址 %o 上报空地址错误", async (src) => {
    const wrapper = await mountOffice({ src });

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("error")).toEqual([["文件地址为空"]]);
  });

  it("地址从有效切到空时补发错误", async () => {
    const wrapper = await mountOffice({ src: SRC });
    expect(wrapper.emitted("error")).toBeUndefined();

    await wrapper.setProps({ src: "" });

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("error")).toEqual([["文件地址为空"]]);
  });

  it("地址从空切到有效时渲染并更新 iframe", async () => {
    const wrapper = await mountOffice({ src: "" });
    expect(wrapper.find("iframe").exists()).toBe(false);

    await wrapper.setProps({ src: officeFixtures[3].source });
    await nextTick();

    expect(getIframeSrc(wrapper)).toBe(
      expectViewerUrl(officeFixtures[3].source),
    );
  });

  it("切换有效地址后 iframe 指向新的文件", async () => {
    const wrapper = await mountOffice({ src: officeFixtures[0].source });

    await wrapper.setProps({ src: officeFixtures[1].source });
    await nextTick();

    expect(getIframeSrc(wrapper)).toBe(
      expectViewerUrl(officeFixtures[1].source),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
