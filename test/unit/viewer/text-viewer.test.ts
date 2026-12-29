import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import TextViewer from "@/components/viewer/TextViewer.vue";
import { UTF_8_CHARSET } from "@/utils/constants.ts";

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

describe("TextViewer", () => {
  it("加载字符串地址并渲染内容", async () => {
    const fetchMock = stubFetch("hello world");
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture } },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.find(".text-content").text()).toBe("hello world");
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("流式读取时按字节上报 progress 进度", async () => {
    const body = "hello progress";
    const fetchMock = vi.fn(
      async () =>
        new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "text/plain",
            "Content-Length": String(body.length),
          },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture } },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    const progressEvents = wrapper.emitted("progress") ?? [];
    expect(progressEvents.length).toBeGreaterThan(0);
    const [processedSize, totalSize] = progressEvents[0];
    expect(totalSize).toBe(body.length);
    expect(processedSize).toBeGreaterThan(0);
    expect(wrapper.find(".text-content").text()).toBe(body);
  });

  it("加载对象地址时取 source 字段", async () => {
    const fetchMock = stubFetch("encoded text");
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture, fileEncoding: "gbk" } },
    });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.find(".text-content").text()).toBe("encoded text");
  });

  it("空字符串地址发出 empty-source 且不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(TextViewer, { props: { source: { source: "" } } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("纯空白地址按空地址处理", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(TextViewer, { props: { source: { source: "   " } } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it("空对象地址按空地址处理", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(TextViewer, { props: { source: { source: "" } } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it("响应 404 时上报错误且不渲染错误页正文", async () => {
    stubFetch("<html>not found</html>", {
      status: 404,
      statusText: "Not Found",
    });
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture } },
    });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as { status: number }).status).toBe(404);
    expect(wrapper.find(".text-content").text()).toBe("");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("网络异常转换后上报错误", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture } },
    });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Failed to fetch");
  });

  it("contentLoader 收到来源对象与编码", async () => {
    const fetchMock = stubFetch("never");
    const contentLoader = vi.fn(() => "loader text");
    const source = { source: srcFixture, fileEncoding: "gbk" };
    const wrapper = mount(TextViewer, {
      props: { source, contentLoader },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(contentLoader).toHaveBeenCalledWith(
      source,
      "gbk",
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(wrapper.find(".text-content").text()).toBe("loader text");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("contentLoader 经进度回调上报 progress 进度", async () => {
    const contentLoader = vi.fn((_source, _encoding, onProgress) => {
      onProgress?.(50, 100);
      return "loader text";
    });
    const source = { source: srcFixture };
    const wrapper = mount(TextViewer, {
      props: { source, contentLoader },
    });
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledWith(
      source,
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(wrapper.emitted("progress") ?? []).toContainEqual([50, 100]);
    expect(wrapper.find(".text-content").text()).toBe("loader text");
  });

  it("contentLoader 异步结果同样渲染", async () => {
    const contentLoader = vi.fn(async () => "async loader text");
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture }, contentLoader },
    });
    await flushPromises();

    expect(wrapper.find(".text-content").text()).toBe("async loader text");
  });

  it("contentLoader 抛错时上报错误", async () => {
    const contentLoader = vi.fn(() => {
      throw new Error("loader failed");
    });
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture }, contentLoader },
    });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("loader failed");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("切换地址后重新加载并清空旧内容", async () => {
    const fetchMock = stubFetch("first");
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture } },
    });
    await flushPromises();
    expect(wrapper.find(".text-content").text()).toBe("first");

    fetchMock.mockImplementation(
      async () => new Response("second", { status: 200 }),
    );
    await wrapper.setProps({ source: { source: "https://example.com/b.txt" } });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://example.com/b.txt",
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.find(".text-content").text()).toBe("second");
    expect(wrapper.emitted("ready")).toHaveLength(2);
  });

  it("切换到空地址时发出 empty-source", async () => {
    stubFetch("first");
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture } },
    });
    await flushPromises();

    await wrapper.setProps({ source: { source: "" } });
    await flushPromises();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.find(".text-content").text()).toBe("");
  });

  it("Blob 入参直接读取文本，不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const blob = new Blob(["hello blob"], { type: "text/plain" });
    const wrapper = mount(TextViewer, { props: { source: blob } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.find(".text-content").text()).toBe("hello blob");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("Blob 入参时 contentLoader 收到 Blob 与 utf8 编码", async () => {
    const contentLoader = vi.fn(() => "loader blob text");
    const blob = new Blob(["x"], { type: "text/plain" });
    const wrapper = mount(TextViewer, {
      props: { source: blob, contentLoader },
    });
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledWith(
      blob,
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(wrapper.find(".text-content").text()).toBe("loader blob text");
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
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture, fileEncoding: "gbk" } },
    });
    await flushPromises();

    expect(wrapper.find(".text-content").text()).toBe("gbk encoded text");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("Blob 入参时 contentLoader 返回 Promise 也使用异步结果", async () => {
    const contentLoader = vi.fn(async () => "async blob loader text");
    const blob = new Blob(["x"], { type: "text/plain" });
    const wrapper = mount(TextViewer, {
      props: { source: blob, contentLoader },
    });
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledWith(
      blob,
      UTF_8_CHARSET,
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(wrapper.find(".text-content").text()).toBe("async blob loader text");
  });

  it("携带 language 时渲染代码视图", async () => {
    stubFetch("const a = 1;");
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture, language: "typescript" } },
    });
    await vi.waitFor(
      () => expect(wrapper.find(".n-code").exists()).toBe(true),
      {
        timeout: 5000,
        interval: 100,
      },
    );
    expect(wrapper.find(".n-p").exists()).toBe(false);
  });

  it("未携带 language 时回退普通段落", async () => {
    stubFetch("plain text");
    const wrapper = mount(TextViewer, {
      props: { source: { source: srcFixture } },
    });
    await vi.waitFor(
      () => expect(wrapper.find(".text-content").text()).toBe("plain text"),
      { timeout: 5000, interval: 100 },
    );

    expect(wrapper.find(".n-p").exists()).toBe(true);
    expect(wrapper.find(".n-code").exists()).toBe(false);
  });
});

// 真实远程样本（均允许跨域访问）
const REMOTE_TEXT = {
  markdownDemo: "https://cdn.ai2done.com/sample-file/document/sample-1MB.md",
  readme:
    "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/md/sample-markdown.md",
};

describe("TextViewer 真实远程样本", () => {
  it("加载 Markdown-Demo.md 并渲染英文填充内容", async () => {
    vi.unstubAllGlobals();
    const wrapper = mount(TextViewer, {
      props: { source: { source: REMOTE_TEXT.markdownDemo } },
    });

    await vi.waitFor(
      () => {
        expect(wrapper.find(".text-content").text()).toContain("Section 1");
      },
      { timeout: 20000, interval: 300 },
    );

    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  }, 30000);

  it("加载 README.md 并渲染英文内容", async () => {
    vi.unstubAllGlobals();
    const wrapper = mount(TextViewer, {
      props: { source: { source: REMOTE_TEXT.readme } },
    });

    await vi.waitFor(
      () => {
        expect(wrapper.find(".text-content").text()).toContain(
          "Sample Business Document",
        );
      },
      { timeout: 20000, interval: 300 },
    );

    expect(wrapper.emitted("ready")).toHaveLength(1);
  }, 30000);
});
