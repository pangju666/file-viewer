import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import CodeViewer from "@/components/viewer/CodeViewer.vue";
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
      headers: { "Content-Type": init.contentType ?? "text/plain" },
    });

  const fetchMock = vi.fn(async () => response());
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

const srcFixture = "https://example.com/a.txt";

const CODE_SNIPPET = "const a = 1;";

const mountCode = (props: Record<string, unknown> = {}) =>
  mount(CodeViewer, {
    props: { source: { source: srcFixture, language: "typescript" }, ...props },
  });

describe("CodeViewer", () => {
  it("加载字符串地址并渲染代码内容", async () => {
    const fetchMock = stubFetch(CODE_SNIPPET);
    const wrapper = mountCode();
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.find(".n-code").exists()).toBe(true);
    expect(wrapper.find(".__code__").text()).toBe(CODE_SNIPPET);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("加载对象地址时取 source 字段", async () => {
    const fetchMock = stubFetch("encoded text");
    const wrapper = mountCode({
      source: { source: srcFixture, fileEncoding: "gbk" },
    });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.text()).toContain("encoded text");
  });

  it("空字符串地址发出 empty-source 且不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(CodeViewer, {
      props: { source: { source: "" } },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("纯空白地址按空地址处理", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(CodeViewer, {
      props: { source: { source: "   " } },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it("空对象按空地址处理", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(CodeViewer, { props: { source: {} } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it("响应 404 时上报错误且不渲染代码视图", async () => {
    stubFetch("<html>not found</html>", {
      status: 404,
      statusText: "Not Found",
    });
    const wrapper = mountCode();
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as { status: number }).status).toBe(404);
    expect(wrapper.find(".n-code").exists()).toBe(false);
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("网络异常转换后上报错误", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const wrapper = mountCode();
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Failed to fetch");
  });

  it("contentLoader 收到来源对象与编码并使用其结果", async () => {
    const fetchMock = stubFetch("never");
    const contentLoader = vi.fn(() => "loader text");
    const source = { source: srcFixture, fileEncoding: "gbk" };
    const wrapper = mountCode({ source, contentLoader });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(contentLoader).toHaveBeenCalledWith(
      source,
      "gbk",
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(wrapper.find(".__code__").text()).toBe("loader text");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("contentLoader 经进度回调上报 progress 进度", async () => {
    const contentLoader = vi.fn((_source, _encoding, onProgress) => {
      onProgress?.(50, 100);
      return "loader text";
    });
    const source = { source: srcFixture };
    const wrapper = mountCode({ source, contentLoader });
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledWith(
      source,
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(wrapper.emitted("progress") ?? []).toContainEqual([50, 100]);
    expect(wrapper.find(".__code__").text()).toBe("loader text");
  });

  it("contentLoader 异步结果同样渲染", async () => {
    const contentLoader = vi.fn(async () => "async loader text");
    const wrapper = mountCode({ contentLoader });
    await flushPromises();

    expect(wrapper.find(".__code__").text()).toBe("async loader text");
  });

  it("contentLoader 抛错时上报错误", async () => {
    const contentLoader = vi.fn(() => {
      throw new Error("loader failed");
    });
    const wrapper = mountCode({ contentLoader });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("loader failed");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("切换地址后重新加载并渲染新代内容", async () => {
    const fetchMock = stubFetch("first");
    const wrapper = mountCode();
    await vi.waitFor(() => expect(wrapper.text()).toContain("first"), {
      timeout: 5000,
      interval: 100,
    });

    fetchMock.mockImplementation(
      async () => new Response("second", { status: 200 }),
    );
    await wrapper.setProps({
      source: { source: "https://example.com/b.txt", language: "typescript" },
    });
    await vi.waitFor(() => expect(wrapper.text()).toContain("second"), {
      timeout: 5000,
      interval: 100,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(wrapper.emitted("ready")).toHaveLength(2);
  });

  it("切换到空地址时发出 empty-source", async () => {
    stubFetch("first");
    const wrapper = mountCode();
    await flushPromises();

    await wrapper.setProps({ source: { source: "" } });
    await flushPromises();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.find(".n-code").exists()).toBe(false);
  });

  it("切源后旧代加载器晚到的结果不覆盖新代内容", async () => {
    let resolveOld: (value: string) => void;
    const oldPending = new Promise<string>((resolve) => {
      resolveOld = resolve;
    });
    let callCount = 0;
    const contentLoader = vi.fn(async () => {
      callCount += 1;
      return callCount === 1 ? oldPending : "second text";
    });

    const wrapper = mountCode({ contentLoader });
    await flushPromises();

    // 首代加载器挂起中，切到新来源，新代文本立即解析完成
    await wrapper.setProps({
      source: { source: "https://example.com/b.txt", language: "typescript" },
    });
    await flushPromises();
    await vi.waitFor(() => expect(wrapper.text()).toContain("second text"), {
      timeout: 5000,
      interval: 100,
    });

    // 旧代结果此时才放行，必须被代际守卫丢弃，不得覆盖新代内容
    resolveOld!("first text");
    await flushPromises();

    expect(wrapper.text()).toContain("second text");
    expect(wrapper.text()).not.toContain("first text");
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("Blob 入参直接读取，不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const blob = new Blob(["hello blob"], { type: "text/plain" });
    const wrapper = mount(CodeViewer, { props: { source: blob } });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("File 来源按文件名扩展名推断代码语言", async () => {
    const file = new File(["# 标题内容"], "note.md", { type: "text/plain" });
    const wrapper = mount(CodeViewer, { props: { source: file } });
    await vi.waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 5000, interval: 100 },
    );

    expect(wrapper.find(".n-code").exists()).toBe(true);
    expect(wrapper.find(".__code__").text()).toContain("标题内容");
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("对象来源中的 File 按文件名扩展名推断语言", async () => {
    const file = new File(["对象内 File 文本"], "note.md", {
      type: "text/plain",
    });
    const wrapper = mount(CodeViewer, { props: { source: { source: file } } });
    await vi.waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 5000, interval: 100 },
    );

    expect(wrapper.find(".n-code").exists()).toBe(true);
    expect(wrapper.find(".__code__").text()).toContain("对象内 File 文本");
  });

  it("Blob 入参时 contentLoader 收到 Blob 与 utf8 编码", async () => {
    const contentLoader = vi.fn(() => "loader blob text");
    const blob = new Blob(["x"], { type: "text/plain" });
    const wrapper = mount(CodeViewer, {
      props: { source: blob, contentLoader },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(contentLoader).toHaveBeenCalledWith(
      blob,
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
  });

  it("非 utf-8 编码按指定编码解码响应体", async () => {
    const body = new TextEncoder().encode("gbk encoded text");
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(body, {
            status: 200,
            headers: { "Content-Type": "text/plain; charset=gbk" },
          }),
      ),
    );
    const wrapper = mountCode({
      source: { source: srcFixture, fileEncoding: "gbk" },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(wrapper.text()).toContain("gbk encoded text");
  });

  it("Blob 入参时 contentLoader 返回 Promise 也使用异步结果", async () => {
    const contentLoader = vi.fn(async () => "async blob loader text");
    const blob = new Blob(["x"], { type: "text/plain" });
    const wrapper = mount(CodeViewer, {
      props: { source: blob, contentLoader },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(contentLoader).toHaveBeenCalledWith(
      blob,
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
  });

  it("显式指定 language 时渲染代码视图", async () => {
    stubFetch("const a = 1;");
    const wrapper = mountCode({
      source: { source: srcFixture, language: "typescript" },
    });
    await vi.waitFor(() => expect(wrapper.find(".n-code").exists()).toBe(true), {
      timeout: 5000,
      interval: 100,
    });
  });

  it("关闭自动检测且未指定 language 时不渲染代码视图", async () => {
    stubFetch("plain text");
    const wrapper = mount(CodeViewer, {
      props: {
        source: { source: srcFixture },
        autoDetectLanguage: false,
      },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(wrapper.find(".n-code").exists()).toBe(false);
  });
});
