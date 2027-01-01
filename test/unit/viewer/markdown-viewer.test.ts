import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";
import { UTF_8_CHARSET } from "@pangju666/utils/dom";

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
          "Content-Type": init.contentType ?? "text/markdown; charset=utf-8",
        },
      }),
  );
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

const srcFixture = "https://example.com/a.md";

// 等 onMounted 内动态 import("md-editor-v3") 完成、编辑器挂载
const mountMarkdown = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(MarkdownViewer, {
    props: { source: { source: srcFixture }, ...props },
  });
  await vi.waitFor(
    () => {
      expect(wrapper.find(".md-editor").exists()).toBe(true);
    },
    { timeout: 20000, interval: 100 },
  );
  return wrapper;
};

describe("MarkdownViewer", () => {
  it("加载 Markdown 并渲染正文", async () => {
    const fetchMock = stubFetch("# 一级标题\n\n正文段落");
    const wrapper = await mountMarkdown({ source: { source: srcFixture } });

    await vi.waitFor(() => {
      expect(wrapper.find(".md-editor-preview").text()).toContain("一级标题");
    });
    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("默认进入仅预览模式，不渲染工具栏", async () => {
    stubFetch("# 标题");
    const wrapper = await mountMarkdown({ source: { source: srcFixture } });

    expect(wrapper.find(".md-editor").exists()).toBe(true);
    expect(wrapper.find(".md-editor-toolbar-wrapper").exists()).toBe(false);
  });

  it("默认展示目录", async () => {
    stubFetch("# 标题\n\n## 小节");
    const wrapper = await mountMarkdown({ source: { source: srcFixture } });
    await vi.waitFor(() => {
      expect(wrapper.find(".md-editor-catalog").exists()).toBe(true);
    });
  });

  it("showCatalog 为 false 时不展示目录", async () => {
    stubFetch("# 标题");
    const wrapper = await mountMarkdown({
      source: { source: srcFixture },
      showCatalog: false,
    });
    await flushPromises();

    expect(wrapper.find(".md-editor-catalog").exists()).toBe(false);
  });

  it("空地址发出 empty-source 且不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(MarkdownViewer, {
      props: { source: { source: "" } },
    });
    await vi.waitFor(() => {
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("响应 404 时上报错误且不渲染错误页正文", async () => {
    stubFetch("<html>not found</html>", { status: 404 });
    const wrapper = await mountMarkdown({ source: { source: srcFixture } });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as { status: number }).status).toBe(404);
    await vi.waitFor(() => {
      expect(wrapper.find(".md-editor-preview").text()).not.toContain(
        "not found",
      );
    });
  });

  it("contentLoader 收到文件地址与编码并使用其结果", async () => {
    const fetchMock = stubFetch("never");
    const contentLoader = vi.fn(() => "# 加载器内容");
    const wrapper = await mountMarkdown({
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
      expect(wrapper.find(".md-editor-preview").text()).toContain("加载器内容");
    });
  });

  it("contentLoader 抛错时上报错误", async () => {
    const contentLoader = vi.fn(() => {
      throw new Error("loader failed");
    });
    const wrapper = mount(MarkdownViewer, {
      props: { source: { source: srcFixture }, contentLoader },
    });
    await vi.waitFor(() => {
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("loader failed");
  });

  it("切换地址后更新正文", async () => {
    const fetchMock = stubFetch("# 第一篇");
    const wrapper = await mountMarkdown({ source: { source: srcFixture } });
    await vi.waitFor(() => {
      expect(wrapper.find(".md-editor-preview").text()).toContain("第一篇");
    });

    fetchMock.mockImplementation(
      async () => new Response("# 第二篇", { status: 200 }),
    );
    await wrapper.setProps({ source: { source: "https://example.com/b.md" } });
    await flushPromises();

    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://example.com/b.md",
      expect.objectContaining({ redirect: "error" }),
    );
    await vi.waitFor(() => {
      expect(wrapper.find(".md-editor-preview").text()).toContain("第二篇");
    });
  });

  it("切换到空地址时发出 empty-source", async () => {
    stubFetch("# 标题");
    const wrapper = await mountMarkdown({ source: { source: srcFixture } });

    await wrapper.setProps({ source: { source: "" } });
    await flushPromises();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("切源后旧代加载器晚到的结果不覆盖新代正文", async () => {
    let resolveOld: (value: string) => void;
    const oldPending = new Promise<string>((resolve) => {
      resolveOld = resolve;
    });
    let callCount = 0;
    const contentLoader = vi.fn(async () => {
      callCount += 1;
      return callCount === 1 ? oldPending : "# 第二篇";
    });

    const wrapper = await mountMarkdown({ contentLoader });
    await flushPromises();

    // 首代加载器挂起中，切到新来源，新代正文立即解析完成
    await wrapper.setProps({
      source: { source: "https://example.com/b.md" },
    });
    await flushPromises();
    await vi.waitFor(() => {
      expect(wrapper.find(".md-editor-preview").text()).toContain("第二篇");
    });

    // 旧代结果此时才放行，必须被代际守卫丢弃，不得覆盖新代正文
    resolveOld!("# 第一篇");
    await flushPromises();

    expect(wrapper.find(".md-editor-preview").text()).toContain("第二篇");
    expect(wrapper.find(".md-editor-preview").text()).not.toContain("第一篇");
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("Blob 入参直接读取文本，不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const blob = new Blob(["# Blob 标题"], { type: "text/markdown" });
    const wrapper = await mountMarkdown({ source: { source: blob } });

    expect(fetchMock).not.toHaveBeenCalled();
    await vi.waitFor(() => {
      expect(wrapper.find(".md-editor-preview").text()).toContain("Blob 标题");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("Blob 入参时 contentLoader 收到 Blob 与 utf8 编码", async () => {
    const contentLoader = vi.fn(() => "# loader blob");
    const blob = new Blob(["x"], { type: "text/markdown" });
    const wrapper = await mountMarkdown({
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
      expect(wrapper.find(".md-editor-preview").text()).toContain(
        "loader blob",
      );
    });
  });

  it("非 utf-8 编码按指定编码解码响应体", async () => {
    const body = new TextEncoder().encode("# gbk demo");
    const fetchMock = vi.fn(
      async () =>
        new Response(body, {
          status: 200,
          headers: { "Content-Type": "text/markdown; charset=gbk" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const wrapper = await mountMarkdown({
      source: { source: srcFixture, fileEncoding: "gbk" },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    await vi.waitFor(() => {
      expect(wrapper.find(".md-editor-preview").text()).toContain("gbk demo");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("contentLoader 返回 Promise 时使用异步结果", async () => {
    const contentLoader = vi.fn(async () => "# async loader");
    const wrapper = await mountMarkdown({
      source: { source: srcFixture },
      contentLoader,
    });

    await vi.waitFor(() => {
      expect(wrapper.find(".md-editor-preview").text()).toContain(
        "async loader",
      );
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
    const wrapper = mount(MarkdownViewer, {
      props: { source: { source: srcFixture } },
    });
    await vi.waitFor(() => {
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("Failed to fetch");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("Blob 入参时 contentLoader 返回 Promise 也使用异步结果", async () => {
    const contentLoader = vi.fn(async () => "# blob loader");
    const blob = new Blob(["x"], { type: "text/markdown" });
    const wrapper = await mountMarkdown({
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
      expect(wrapper.find(".md-editor-preview").text()).toContain(
        "blob loader",
      );
    });
  });
});

// 真实远程样本（均允许跨域访问）
const REMOTE_MARKDOWN = {
  markdownDemo: "https://cdn.ai2done.com/sample-file/document/sample-1MB.md",
  readme:
    "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/documents/md/sample-markdown.md",
};

describe("MarkdownViewer 真实远程样本", () => {
  it("加载 Markdown-Demo.md 并渲染标题与目录", async () => {
    vi.unstubAllGlobals();
    const wrapper = mount(MarkdownViewer, {
      props: { source: { source: REMOTE_MARKDOWN.markdownDemo } },
    });

    await vi.waitFor(
      () => {
        expect(wrapper.find(".md-editor-preview").text()).toContain(
          "Section 1",
        );
      },
      { timeout: 20000, interval: 300 },
    );

    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
    expect(wrapper.find(".md-editor-catalog").exists()).toBe(true);
  }, 30000);

  it("加载 README.md 并渲染英文标题", async () => {
    vi.unstubAllGlobals();
    const wrapper = mount(MarkdownViewer, {
      props: { source: { source: REMOTE_MARKDOWN.readme } },
    });

    await vi.waitFor(
      () => {
        expect(wrapper.find(".md-editor-preview").text()).toContain(
          "Sample Business Document",
        );
      },
      { timeout: 20000, interval: 300 },
    );

    expect(wrapper.emitted("ready")).toHaveLength(1);
  }, 30000);
});
