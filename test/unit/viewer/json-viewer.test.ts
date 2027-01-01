import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { NEllipsis, NTree } from "naive-ui";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import type { JsonTreeOption } from "@/types/common.ts";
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
      headers: { "Content-Type": init.contentType ?? "application/json" },
    });

  const fetchMock = vi.fn(async () => response());
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

const srcFixture = "https://example.com/a.json";

// 含注释、未加引号键、单引号字符串与尾随逗号的有效 JSON5 文本
const JSON5_SAMPLE = `{
  // 这是一条 JSON5 注释
  name: 'json5-demo',
  version: 2,
  active: true,
  tags: ['alpha', 'beta',],
  ratio: 0.5,
  note: null,
}`;

// 挂载组件并冲干净加载 hook 内 fetch 的微任务；
// 各用例按需等待 ready / 文本 / 错误事件，错误分支不会触发 ready
const mountJson = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(JsonViewer, {
    props: { source: { source: srcFixture }, ...props },
  });
  await flushPromises();
  return wrapper;
};

describe("JsonViewer", () => {
  it("加载 JSON 并渲染键值", async () => {
    const fetchMock = stubFetch('{"name":"file-viewer","version":"1.0.0"}');
    const wrapper = await mountJson();

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        srcFixture,
        expect.objectContaining({ redirect: "error" }),
      );
    });
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("file-viewer");
    });
    expect(wrapper.findComponent(NTree).exists()).toBe(true);
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("加载对象地址时取 url 字段", async () => {
    const fetchMock = stubFetch('{"a":1}');
    const wrapper = await mountJson({
      source: { source: srcFixture, fileEncoding: "gbk" },
    });

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        srcFixture,
        expect.objectContaining({ redirect: "error" }),
      );
    });
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("a");
    });
  });

  it("空地址发出 empty-source 且不发起请求", async () => {
    const fetchMock = stubFetch("{}");
    const wrapper = mount(JsonViewer, { props: { source: { source: "" } } });
    await vi.waitFor(() => {
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("响应 404 时上报错误", async () => {
    stubFetch("{}", { status: 404 });
    const wrapper = await mountJson();

    await vi.waitFor(() => {
      expect(wrapper.emitted("error")).toHaveLength(1);
    });
    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as { status: number }).status).toBe(404);
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("contentLoader 收到文件地址与编码并使用其结果", async () => {
    const fetchMock = stubFetch("{}");
    const contentLoader = vi.fn(() => '{"loaded":true}');
    const wrapper = await mountJson({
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
      expect(wrapper.text()).toContain("loaded");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("contentLoader 抛错时上报错误", async () => {
    const contentLoader = vi.fn(() => {
      throw new Error("loader failed");
    });
    const wrapper = mount(JsonViewer, {
      props: { source: { source: srcFixture }, contentLoader },
    });
    await vi.waitFor(() => {
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("loader failed");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("返回非法 JSON 文本时上报解析失败错误", async () => {
    const contentLoader = vi.fn(() => "this is not a json string");
    const wrapper = await mountJson({
      source: { source: srcFixture },
      contentLoader,
    });

    await vi.waitFor(() => {
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("不是有效的JSON内容");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("JSON5 语法内容回退 JSON5.parse 解析并渲染", async () => {
    const contentLoader = vi.fn(() => JSON5_SAMPLE);
    const wrapper = await mountJson({
      source: { source: srcFixture },
      contentLoader,
    });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("json5-demo");
    });
    expect(wrapper.text()).toContain("alpha");
    expect(wrapper.text()).toContain("beta");
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("renderLabel 自定义节点渲染并走通就绪流程", async () => {
    stubFetch('{"name":"custom"}');
    const renderLabel = vi.fn(
      (node: JsonTreeOption) => `[${node.keyName ?? "root"}]`,
    );
    const wrapper = await mountJson({ renderLabel });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("[name]");
    });
    expect(renderLabel).toHaveBeenCalled();
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("切换地址后重新加载", async () => {
    const fetchMock = stubFetch('{"first":1}');
    const wrapper = await mountJson();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("first");
    });

    fetchMock.mockImplementation(
      async () => new Response('{"second":2}', { status: 200 }),
    );
    await wrapper.setProps({
      source: { source: "https://example.com/b.json" },
    });
    await flushPromises();

    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://example.com/b.json",
      expect.objectContaining({ redirect: "error" }),
    );
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("second");
    });
    expect(wrapper.emitted("ready")).toHaveLength(2);
  });

  it("切源后旧代加载器晚到的结果不覆盖新代内容", async () => {
    let resolveOld: (value: string) => void;
    const oldPending = new Promise<string>((resolve) => {
      resolveOld = resolve;
    });
    let callCount = 0;
    const contentLoader = vi.fn(async () => {
      callCount += 1;
      return callCount === 1 ? oldPending : '{"second":2}';
    });

    const wrapper = await mountJson({ contentLoader });
    await flushPromises();

    // 首代加载器挂起中，切到新来源，新代立即解析完成
    await wrapper.setProps({
      source: { source: "https://example.com/b.json" },
    });
    await flushPromises();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("second");
    });

    // 旧代结果此时才放行，必须被代际守卫丢弃，不得覆盖新代内容
    resolveOld!('{"first":1}');
    await flushPromises();

    expect(wrapper.text()).toContain("second");
    expect(wrapper.text()).not.toContain("first");
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("切换到空地址时发出 empty-source", async () => {
    stubFetch('{"a":1}');
    const wrapper = await mountJson();

    await wrapper.setProps({ source: { source: "" } });
    await flushPromises();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("Blob 入参直接读取文本，不发起请求", async () => {
    const fetchMock = stubFetch("{}");
    const blob = new Blob(['{"name":"Blob Model"}'], {
      type: "application/json",
    });
    const wrapper = await mountJson({ source: { source: blob } });

    expect(fetchMock).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("Blob Model");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("Blob 入参时 contentLoader 收到 Blob 与 utf8 编码", async () => {
    const contentLoader = vi.fn(() => '{"from":"loader blob"}');
    const blob = new Blob(["x"], { type: "application/json" });
    const wrapper = await mountJson({
      source: { source: blob },
      contentLoader,
    });

    expect(contentLoader).toHaveBeenCalledWith(
      { source: blob },
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("loader blob");
    });
  });

  it("渲染 users 数组", async () => {
    stubFetch('{"users":[{"name":"John Doe"}]}');
    const wrapper = await mountJson();

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("users");
    });
    expect(wrapper.text()).toContain("John Doe");
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("渲染嵌套对象结构", async () => {
    stubFetch('{"store":{"name":"Sample.Cat Store","sku":42}}');
    const wrapper = await mountJson();

    await vi.waitFor(() => {
      expect(wrapper.emitted("ready")).toHaveLength(1);
    });
    expect(wrapper.text()).toContain("Sample.Cat Store");
    expect(wrapper.findComponent(NTree).exists()).toBe(true);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("非 utf-8 编码按指定编码解码响应体", async () => {
    const body = new TextEncoder().encode('{"name":"gbk-file"}');
    const fetchMock = vi.fn(
      async () =>
        new Response(body, {
          status: 200,
          headers: { "Content-Type": "application/json; charset=gbk" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const wrapper = await mountJson({
      source: { source: srcFixture, fileEncoding: "gbk" },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("gbk-file");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("contentLoader 返回 Promise 时使用异步结果", async () => {
    const contentLoader = vi.fn(async () => '{"loaded":true}');
    const wrapper = await mountJson({
      source: { source: srcFixture },
      contentLoader,
    });

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("loaded");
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
    const wrapper = mount(JsonViewer, {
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
    const contentLoader = vi.fn(async () => '{"from":"blob-loader"}');
    const blob = new Blob(["x"], { type: "application/json" });
    const wrapper = await mountJson({
      source: { source: blob },
      contentLoader,
    });

    expect(contentLoader).toHaveBeenCalledWith(
      { source: blob },
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("blob-loader");
    });
  });

  it("加载过程按 fetch/parse/build 阶段上报进度", async () => {
    const body = '{"name":"progress"}';
    const fetchMock = vi.fn(
      async () =>
        new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "Content-Length": String(body.length),
          },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const wrapper = mount(JsonViewer, {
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
    stubFetch('{"name":"file-viewer"}');
    const wrapper = await mountJson();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("file-viewer");
    });
    expect(wrapper.findComponent(NEllipsis).exists()).toBe(true);
  });

  it("ellipsis=false 时文本内容不使用省略组件渲染", async () => {
    stubFetch('{"name":"file-viewer"}');
    const wrapper = await mountJson({ ellipsis: false });
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("file-viewer");
    });
    expect(wrapper.findComponent(NEllipsis).exists()).toBe(false);
  });
});
