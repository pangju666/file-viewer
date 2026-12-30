import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import { UTF_8_CHARSET } from "@/utils/constants.ts";

const stubFetch = (
  body: string,
  init: { status?: number; contentType?: string } = {},
) => {
  const fetchMock = vi.fn(
    async () =>
      new Response(body, {
        status: init.status ?? 200,
        statusText: init.status === undefined ? "OK" : "Error",
        headers: {
          "Content-Type": init.contentType ?? "application/json",
        },
      }),
  );
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

const srcFixture = "https://example.com/a.json";

// 等 onMounted 内动态 import("vue3-json-viewer") 完成、组件挂载，
// 并冲干净加载 hook 内 fetch 的微任务后再返回
const mountJson = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(JsonViewer, {
    props: { source: { source: srcFixture }, ...props },
  });
  await vi.waitFor(
    () => {
      expect(wrapper.find(".jv-container").exists()).toBe(true);
    },
    { timeout: 5000, interval: 100 },
  );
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
      expect(wrapper.find(".jv-code").text()).toContain("a");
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
    expect((error as Error).message).toBe("JSON解析失败");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("关闭复制按钮（viewerProps.copyable 为 false）", async () => {
    stubFetch('{"a":1}');
    const copyableWrapper = await mountJson();
    expect(copyableWrapper.find(".jv-button").exists()).toBe(true);

    const plainWrapper = await mountJson({
      viewerProps: { copyable: false },
    });
    expect(plainWrapper.find(".jv-button").exists()).toBe(false);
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
    const wrapper = await mountJson({
      viewerProps: { expandDepth: 2 },
    });

    await vi.waitFor(() => {
      expect(wrapper.emitted("ready")).toHaveLength(1);
    });
    expect(wrapper.text()).toContain("Sample.Cat Store");
    expect(wrapper.find(".jv-container").exists()).toBe(true);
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
});
