import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { NEllipsis, NTree } from "naive-ui";
import XmlViewer from "@/components/viewer/XmlViewer.vue";
import { UTF_8_CHARSET } from "@pangju666/utils/dom";

type FetchInit = {
  status?: number;
  statusText?: string;
  contentType?: string;
};

const stubFetch = (body: string, init: FetchInit = {}) => {
  const response = () =>
    new Response(body, {
      status: init.status ?? 200,
      statusText:
        init.statusText ?? (init.status === undefined ? "OK" : "Error"),
      headers: { "Content-Type": init.contentType ?? "application/xml" },
    });

  const fetchMock = vi.fn(async () => response());
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

const srcFixture = "https://example.com/a.xml";

const XML_SAMPLE =
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="https://example.com/schema"><loc>https://example.com/news/1</loc><loc>https://example.com/news/2</loc></urlset>';

// 挂载组件并冲干净加载 hook 内 fetch 的微任务；
// 各用例按需等待 ready / 文本 / 错误事件，错误分支不会触发 ready
const mountXml = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(XmlViewer, {
    props: { source: { source: srcFixture }, ...props },
  });
  await flushPromises();
  return wrapper;
};

describe("XmlViewer", () => {
  it("加载 XML 并渲染标签内容", async () => {
    const fetchMock = stubFetch(XML_SAMPLE);
    const wrapper = await mountXml();

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        srcFixture,
        expect.objectContaining({ redirect: "error" }),
      );
    });
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/1");
    });
    expect(wrapper.findComponent(NTree).exists()).toBe(true);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("加载对象地址时取 file 与编码字段", async () => {
    const fetchMock = stubFetch(XML_SAMPLE);
    const wrapper = await mountXml({
      source: { source: srcFixture, fileEncoding: "gbk" },
    });

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        srcFixture,
        expect.objectContaining({ redirect: "error" }),
      );
    });
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/2");
    });
  });

  it("空地址发出 empty-source 且不发起请求", async () => {
    const fetchMock = stubFetch("<root/>");
    const wrapper = mount(XmlViewer, { props: { source: { source: "" } } });
    await vi.waitFor(() => {
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("响应 404 时上报错误", async () => {
    stubFetch("<root/>", { status: 404 });
    const wrapper = await mountXml();

    await vi.waitFor(() => {
      expect(wrapper.emitted("error")).toHaveLength(1);
    });
    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as { status: number }).status).toBe(404);
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("contentLoader 收到文件地址与编码并使用其结果", async () => {
    const fetchMock = stubFetch("<root/>");
    const contentLoader = vi.fn(() => XML_SAMPLE);
    const wrapper = await mountXml({
      source: { source: srcFixture, fileEncoding: "gbk" },
      contentLoader,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(contentLoader).toHaveBeenCalledWith(
      { source: srcFixture, fileEncoding: "gbk" },
      "gbk",
      expect.any(Function),
      expect.any(AbortSignal),
    );
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/1");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("contentLoader 抛错时上报错误", async () => {
    const contentLoader = vi.fn(() => {
      throw new Error("loader failed");
    });
    const wrapper = mount(XmlViewer, {
      props: { source: { source: srcFixture }, contentLoader },
    });
    await vi.waitFor(() => {
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("loader failed");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("renderLabel 自定义节点渲染并走通就绪流程", async () => {
    stubFetch(XML_SAMPLE);
    const renderLabel = vi.fn(
      (node: { tagName?: string }) => `[${node.tagName}]`,
    );
    const wrapper = await mountXml({ renderLabel });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("[urlset]");
    });
    expect(renderLabel).toHaveBeenCalled();
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("切换地址后重新加载", async () => {
    const first = '<?xml version="1.0"?><root><item>first</item></root>';
    const second = '<?xml version="1.0"?><root><item>second</item></root>';
    const fetchMock = stubFetch(first);
    const wrapper = await mountXml();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("first");
    });

    fetchMock.mockImplementation(
      async () => new Response(second, { status: 200 }),
    );
    await wrapper.setProps({ source: { source: "https://example.com/b.xml" } });
    await flushPromises();

    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://example.com/b.xml",
      expect.objectContaining({ redirect: "error" }),
    );
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("second");
    });
    expect(wrapper.emitted("ready")).toHaveLength(2);
  });

  it("切换到空地址时发出 empty-source", async () => {
    stubFetch(XML_SAMPLE);
    const wrapper = await mountXml();

    await wrapper.setProps({ source: { source: "" } });
    await flushPromises();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("切源后旧代加载器晚到的结果不覆盖新代内容", async () => {
    let resolveOld: (value: string) => void;
    const oldPending = new Promise<string>((resolve) => {
      resolveOld = resolve;
    });
    let callCount = 0;
    const contentLoader = vi.fn(async () => {
      callCount += 1;
      return callCount === 1
        ? oldPending
        : '<?xml version="1.0"?><root><item>second</item></root>';
    });

    const wrapper = await mountXml({ contentLoader });
    await flushPromises();

    // 首代加载器挂起中，切到新来源，新代立即解析完成
    await wrapper.setProps({
      source: { source: "https://example.com/b.xml" },
    });
    await flushPromises();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("second");
    });

    // 旧代结果此时才放行，必须被代际守卫丢弃，不得覆盖新代内容
    resolveOld!('<?xml version="1.0"?><root><item>first</item></root>');
    await flushPromises();

    expect(wrapper.text()).toContain("second");
    expect(wrapper.text()).not.toContain("first");
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("Blob 入参直接读取文本，不发起请求", async () => {
    const fetchMock = stubFetch("<root/>");
    const blob = new Blob([XML_SAMPLE], { type: "application/xml" });
    const wrapper = await mountXml({ source: { source: blob } });

    expect(fetchMock).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/1");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("Blob 入参时 contentLoader 收到 Blob 与 utf8 编码", async () => {
    const contentLoader = vi.fn(() => XML_SAMPLE);
    const blob = new Blob(["x"], { type: "application/xml" });
    const wrapper = await mountXml({ source: { source: blob }, contentLoader });

    expect(contentLoader).toHaveBeenCalledWith(
      { source: blob },
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/1");
    });
  });

  it("非 utf-8 编码按指定编码解码响应体", async () => {
    const body = new TextEncoder().encode(XML_SAMPLE);
    const fetchMock = vi.fn(
      async () =>
        new Response(body, {
          status: 200,
          headers: { "Content-Type": "application/xml; charset=gbk" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const wrapper = await mountXml({
      source: { source: srcFixture, fileEncoding: "gbk" },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/1");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("contentLoader 返回 Promise 时使用异步结果", async () => {
    const contentLoader = vi.fn(async () => XML_SAMPLE);
    const wrapper = await mountXml({
      source: { source: srcFixture },
      contentLoader,
    });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/1");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("fetch 网络异常时上报错误", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const wrapper = mount(XmlViewer, {
      props: { source: { source: srcFixture } },
    });
    await vi.waitFor(() => {
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Failed to fetch");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("Blob 入参时 contentLoader 返回 Promise 也使用异步结果", async () => {
    const contentLoader = vi.fn(async () => XML_SAMPLE);
    const blob = new Blob(["x"], { type: "application/xml" });
    const wrapper = await mountXml({ source: { source: blob }, contentLoader });

    expect(contentLoader).toHaveBeenCalledWith(
      { source: blob },
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/1");
    });
  });

  it("加载过程按 fetch/parse/build 阶段上报进度", async () => {
    const body = XML_SAMPLE;
    const fetchMock = vi.fn(
      async () =>
        new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "application/xml",
            "Content-Length": String(body.length),
          },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const wrapper = mount(XmlViewer, {
      props: { source: { source: srcFixture } },
    });
    await flushPromises();

    const progressEvents = wrapper.emitted("progress") ?? [];
    expect(progressEvents.length).toBeGreaterThan(0);
    const phases = progressEvents.map(([phase]) => phase);
    expect(phases).toContain("fetch");
    expect(phases).toContain("parse");
    expect(phases).toContain("build");
    const [, loadingProgress] = progressEvents[0];
    expect(loadingProgress).toBeTypeOf("number");
  });

  it("默认开启 ellipsis 时文本内容使用省略组件渲染", async () => {
    stubFetch(XML_SAMPLE);
    const wrapper = await mountXml();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/1");
    });
    expect(wrapper.findComponent(NEllipsis).exists()).toBe(true);
  });

  it("ellipsis=false 时文本内容不使用省略组件渲染", async () => {
    stubFetch(XML_SAMPLE);
    const wrapper = await mountXml({ ellipsis: false });
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("news/1");
    });
    expect(wrapper.findComponent(NEllipsis).exists()).toBe(false);
  });
});
