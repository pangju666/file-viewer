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
import type { OfficeViewerSource } from "@/types/common.ts";
import { officeFixtures } from "../../fixtures/office.ts";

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

type OfficeProps = { source: OfficeViewerSource | string } & Record<
  string,
  unknown
>;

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

const baseOnlyOfficeOptions = { onlyOfficeServerUrl: ONLY_OFFICE_SERVER };

const onlyOfficeProps = (
  source: OfficeProps["source"],
  extraOptions: Record<string, unknown> = {},
) => ({
  source,
  mode: "onlyOffice",
  onlyOfficeOptions: { ...baseOnlyOfficeOptions, ...extraOptions },
});

const expectViewerUrl = (source: string, base = DEFAULT_BASE) =>
  `${base}?src=${encodeURIComponent(source)}`;

describe("OfficeViewer（microsoft 模式）", () => {
  it("默认模式下渲染 Office 在线预览，并把地址拼进 src 参数", async () => {
    const wrapper = await mountOffice({ source: SRC });

    expect(wrapper.find("iframe").exists()).toBe(true);
    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(SRC));
    expect(findEditor(wrapper).exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it.each(officeFixtures)(
    "渲染 $originalName 的预览地址",
    async ({ source }) => {
      const wrapper = await mountOffice({ source: source });

      expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(source));
    },
  );

  it("对象地址取 url 字段", async () => {
    const wrapper = await mountOffice({
      source: { url: SRC, mimeType: "application/msword" },
    });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(SRC));
  });

  it("自定义 microsoftViewBaseUrl 生效", async () => {
    const base = "https://view.officeapps.live.com/op/view.aspx";
    const wrapper = await mountOffice({
      source: SRC,
      microsoftViewBaseUrl: base,
    });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(SRC, base));
  });

  it("地址中的空格、中文与查询符被完整编码", async () => {
    const tricky = "https://example.com/季度 报告.docx?q=a&b=1#page=2";
    const wrapper = await mountOffice({ source: tricky });

    expect(getIframeSrc(wrapper)).toBe(expectViewerUrl(tricky));
  });

  it("iframe load 后抛出 ready", async () => {
    const wrapper = await mountOffice({ source: SRC });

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
    const wrapper = await mountOffice(
      onlyOfficeProps(SRC, { id: "office-editor-test" }),
    );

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

  it("默认 id 为 only-office-document-editor", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    expect(findEditor(wrapper).props("id")).toBe(
      "only-office-document-editor",
    );
  });

  it.each(mimeTypeCases)(
    "mimeType $mimeType 映射为 $documentType，同时从 MIME 推断 fileType",
    async ({ mimeType, documentType, fileType }) => {
      const wrapper = await mountOffice(
        onlyOfficeProps({ url: SRC, mimeType }),
      );

      const config = getConfig(wrapper);
      expect(config.documentType).toBe(documentType);
      expect(config.document.fileType).toBe(fileType);
    },
  );

  it("字符串地址缺少 mimeType 时不写 documentType，仅从 URL 推断 fileType", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(SRC));

    const config = getConfig(wrapper);
    expect(config.documentType).toBeUndefined();
    expect(config.document.fileType).toBe("doc");
  });

  it("未知 mimeType 时判为 unsupported-type，不渲染编辑器", async () => {
    const wrapper = await mountOffice(
      onlyOfficeProps({ url: SRC, mimeType: "application/octet-stream" }),
    );

    expect(findEditor(wrapper).exists()).toBe(false);
    expect(wrapper.emitted("unsupported-type")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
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
    const wrapper = await mountOffice(
      onlyOfficeProps(SRC, { lang: "en", region: "en-US" }),
    );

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
    const wrapper = await mountOffice(
      onlyOfficeProps(
        { url: SRC, title: "季度报告.docx", mimeType: "application/msword" },
        { token: "jwt-token" },
      ),
    );

    const config = getConfig(wrapper);
    expect(config.document.title).toBe("季度报告.docx");
    expect(config.token).toBe("jwt-token");
  });

  it("title 与 token 为空时不写入配置", async () => {
    const wrapper = await mountOffice(
      onlyOfficeProps(
        { url: SRC, title: "   ", mimeType: "application/msword" },
        { token: "" },
      ),
    );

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
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const wrapper = await mountOffice({ source: SRC, mode: "onlyOffice" });

    expect(errorSpy).toHaveBeenCalledWith(
      "[OfficeViewer] 未配置 OnlyOffice 服务器地址 (onlyOfficeServerUrl)。",
    );
    expect(wrapper.emitted("error")).toEqual([
      ["未配置文档预览服务地址，无法加载文档"],
    ]);
    expect(findEditor(wrapper).exists()).toBe(false);
    expect(wrapper.find("iframe").exists()).toBe(false);

    errorSpy.mockRestore();
  });

  it("缺少服务器地址时上报预览服务不可用", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const wrapper = await mountOffice({ source: "", mode: "onlyOffice" });

    expect(wrapper.emitted("error")).toEqual([
      ["未配置文档预览服务地址，无法加载文档"],
    ]);
    expect(wrapper.emitted("empty-source")).toHaveLength(1);

    errorSpy.mockRestore();
  });

  it("地址为空时不渲染 DocumentEditor，并发出 unsupported-type", async () => {
    const wrapper = await mountOffice(onlyOfficeProps(""));

    expect(findEditor(wrapper).exists()).toBe(false);
    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("unsupported-type")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it.each(["", "   "])("字符串地址 %j 发出 empty-source", async (source) => {
    const wrapper = await mountOffice({ source });

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it.each([
    { url: "", mimeType: "application/msword" },
    { url: "   ", mimeType: "application/msword" },
  ])("对象地址 %o 发出 empty-source", async (source) => {
    const wrapper = await mountOffice({ source });

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("地址从有效切到空时发出 empty-source", async () => {
    const wrapper = await mountOffice({ source: SRC });
    expect(wrapper.emitted("error")).toBeUndefined();

    await wrapper.setProps({ source: "" });

    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it("地址从空切到有效时渲染并更新 iframe", async () => {
    const wrapper = await mountOffice({ source: "" });
    expect(wrapper.find("iframe").exists()).toBe(false);

    await wrapper.setProps({ source: officeFixtures[3].source });
    await nextTick();

    expect(getIframeSrc(wrapper)).toBe(
      expectViewerUrl(officeFixtures[3].source),
    );
  });

  it("切换有效地址后 iframe 指向新的文件", async () => {
    const wrapper = await mountOffice({ source: officeFixtures[0].source });

    await wrapper.setProps({ source: officeFixtures[1].source });
    await nextTick();

    expect(getIframeSrc(wrapper)).toBe(
      expectViewerUrl(officeFixtures[1].source),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
