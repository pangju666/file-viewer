import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import TextViewer from "@/components/viewer/TextViewer.vue";
import { utf8Charset } from "@/utils/constants.ts";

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
    const wrapper = mount(TextViewer, { props: { src: srcFixture } });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.find("pre").text()).toBe("hello world");
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("加载对象地址时取 url 字段", async () => {
    const fetchMock = stubFetch("encoded text");
    const wrapper = mount(TextViewer, {
      props: { src: { url: srcFixture, fileEncoding: "gbk" } },
    });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.find("pre").text()).toBe("encoded text");
  });

  it("空字符串地址上报错误且不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(TextViewer, { props: { src: "" } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("文件地址为空");
  });

  it("纯空白地址按空地址处理", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(TextViewer, { props: { src: "   " } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("error")).toHaveLength(1);
  });

  it("空对象地址按空地址处理", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(TextViewer, { props: { src: { url: "" } } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("error")).toHaveLength(1);
  });

  it("响应 404 时上报错误且不渲染错误页正文", async () => {
    stubFetch("<html>not found</html>", {
      status: 404,
      statusText: "Not Found",
    });
    const wrapper = mount(TextViewer, { props: { src: srcFixture } });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toContain("404");
    expect(wrapper.find("pre").text()).toBe("");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("网络异常转换后上报错误", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const wrapper = mount(TextViewer, { props: { src: srcFixture } });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Failed to fetch");
  });

  it("contentLoader 收到文件地址与编码", async () => {
    const fetchMock = stubFetch("never");
    const contentLoader = vi.fn(() => "loader text");
    const wrapper = mount(TextViewer, {
      props: { src: { url: srcFixture, fileEncoding: "gbk" }, contentLoader },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(contentLoader).toHaveBeenCalledWith(srcFixture, "gbk");
    expect(wrapper.find("pre").text()).toBe("loader text");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("contentLoader 异步结果同样渲染", async () => {
    const contentLoader = vi.fn(async () => "async loader text");
    const wrapper = mount(TextViewer, {
      props: { src: srcFixture, contentLoader },
    });
    await flushPromises();

    expect(wrapper.find("pre").text()).toBe("async loader text");
  });

  it("contentLoader 抛错时上报错误", async () => {
    const contentLoader = vi.fn(() => {
      throw new Error("loader failed");
    });
    const wrapper = mount(TextViewer, {
      props: { src: srcFixture, contentLoader },
    });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("loader failed");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("切换地址后重新加载并清空旧内容", async () => {
    const fetchMock = stubFetch("first");
    const wrapper = mount(TextViewer, { props: { src: srcFixture } });
    await flushPromises();
    expect(wrapper.find("pre").text()).toBe("first");

    fetchMock.mockImplementation(
      async () => new Response("second", { status: 200 }),
    );
    await wrapper.setProps({ src: "https://example.com/b.txt" });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://example.com/b.txt",
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.find("pre").text()).toBe("second");
    expect(wrapper.emitted("ready")).toHaveLength(2);
  });

  it("切换到空地址时上报错误", async () => {
    stubFetch("first");
    const wrapper = mount(TextViewer, { props: { src: srcFixture } });
    await flushPromises();

    await wrapper.setProps({ src: "" });
    await flushPromises();

    expect(wrapper.emitted("error")).toHaveLength(1);
    expect(wrapper.find("pre").text()).toBe("");
  });

  it("Blob 入参直接读取文本，不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const blob = new Blob(["hello blob"], { type: "text/plain" });
    const wrapper = mount(TextViewer, { props: { src: blob } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.find("pre").text()).toBe("hello blob");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("Blob 入参时 contentLoader 收到 Blob 与 utf8 编码", async () => {
    const contentLoader = vi.fn(() => "loader blob text");
    const blob = new Blob(["x"], { type: "text/plain" });
    const wrapper = mount(TextViewer, {
      props: { src: blob, contentLoader },
    });
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledWith(blob, utf8Charset);
    expect(wrapper.find("pre").text()).toBe("loader blob text");
  });

  it("非 utf-8 编码按指定编码解码 arrayBuffer", async () => {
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
      props: { src: { url: srcFixture, fileEncoding: "gbk" } },
    });
    await flushPromises();

    expect(wrapper.find("pre").text()).toBe("gbk encoded text");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("Blob 入参时 contentLoader 返回 Promise 也使用异步结果", async () => {
    const contentLoader = vi.fn(async () => "async blob loader text");
    const blob = new Blob(["x"], { type: "text/plain" });
    const wrapper = mount(TextViewer, {
      props: { src: blob, contentLoader },
    });
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledWith(blob, utf8Charset);
    expect(wrapper.find("pre").text()).toBe("async blob loader text");
  });
});

// 真实远程样本（均允许跨域访问）
const REMOTE_TEXT = {
  markdownDemo:
    "https://gist.githubusercontent.com/AlanDecode/7d31f3fac75b698ff1fa67240c56832b/raw/a75fc70d9e3efad92d67f009159add5c4ca2802d/Markdown-Demo.md",
  readme:
    "https://raw.githubusercontent.com/JeremyHeleine/Photo-Sphere-Viewer/refs/heads/master/README.md",
};

describe("TextViewer 真实远程样本", () => {
  it("加载 Markdown-Demo.md 并渲染中文内容", async () => {
    vi.unstubAllGlobals();
    const wrapper = mount(TextViewer, {
      props: { src: REMOTE_TEXT.markdownDemo },
    });

    await vi.waitFor(
      () => {
        expect(wrapper.find("pre").text()).toContain("二级标题");
      },
      { timeout: 20000, interval: 300 },
    );

    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  }, 30000);

  it("加载 README.md 并渲染英文内容", async () => {
    vi.unstubAllGlobals();
    const wrapper = mount(TextViewer, {
      props: { src: REMOTE_TEXT.readme },
    });

    await vi.waitFor(
      () => {
        expect(wrapper.find("pre").text()).toContain("Photo Sphere Viewer");
      },
      { timeout: 20000, interval: 300 },
    );

    expect(wrapper.emitted("ready")).toHaveLength(1);
  }, 30000);
});
