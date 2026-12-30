import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  useTextContentLoader,
  type UseTextContentLoaderOptions,
  type UseTextContentLoaderReturn,
} from "@/hooks/useTextContentLoader.ts";
import type {
  TextContentLoader,
  TextContentSource,
} from "@/types/common.ts";

type TextLoaderSource = TextContentSource | string | Blob;

/** 在最小包装组件的 setup 内调用 hook，返回句柄以便断言对外暴露的状态与方法 */
function mountLoader(
  options: Omit<UseTextContentLoaderOptions<TextLoaderSource>, "source">,
  initial: TextLoaderSource,
) {
  let loader!: UseTextContentLoaderReturn<TextLoaderSource>;

  const Comp = defineComponent({
    props: { source: { required: true } },
    setup(props) {
      loader = useTextContentLoader({
        ...options,
        source: () => props.source as TextLoaderSource,
      });
      return () => h("div");
    },
  });

  const wrapper = mount(Comp, { props: { source: initial } });
  return { wrapper, loader };
}

describe("useTextContentLoader 对外能力", () => {
  it("对象来源（远程地址）：读取成功后写入 result，记录 currentSource", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("hello", { status: 200 })),
    );
    const source: TextContentSource = { source: "https://example.com/a.txt" };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    const loaded = loader.result.value as {
      source: TextContentSource;
      content: string;
    };
    expect(loaded.content).toBe("hello");
    expect(loader.currentSource.value).toEqual(source);
    expect(loader.loading.value).toBe(false);
    expect(loader.isCurrent()).toBe(true);
  });

  it("裸字符串地址：读取成功后写入 result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("plain-text", { status: 200 })),
    );

    const { loader } = mountLoader({}, "https://example.com/a.txt");
    await flushPromises();

    expect(loader.result.value).toBe("plain-text");
    expect(loader.loading.value).toBe(false);
  });

  it("裸 Blob：读取内容后写入 result，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { loader } = mountLoader(
      {},
      new Blob(["blob-content"], { type: "text/plain" }),
    );
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(loader.result.value).toBe("blob-content");
    expect(loader.loading.value).toBe(false);
  });

  it("对象来源（Blob）：按传入编码读取 Blob 内容", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const source: TextContentSource = {
      source: new Blob(["utf8-content"], { type: "text/plain" }),
      fileEncoding: "utf-8",
    };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    const loaded = loader.result.value as {
      source: TextContentSource;
      content: string;
    };
    expect(loaded.content).toBe("utf8-content");
  });

  it("对象来源（内联 content）：直接作为 result，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const source: TextContentSource = { content: "inline-content" };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    const loaded = loader.result.value as {
      source: TextContentSource;
      content: string;
    };
    expect(loaded.content).toBe("inline-content");
    expect(loader.currentSource.value).toEqual(source);
    expect(loader.loading.value).toBe(false);
  });

  it("对象来源传 contentLoader 时优先使用加载器返回值", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const contentLoader = vi.fn(async () => "from-loader");
    const source: TextContentSource = { content: "inline-content" };

    const { loader } = mountLoader({ contentLoader }, source);
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(loader.result.value).toBe("from-loader");
  });

  it("对象来源同时给 content 与 source：优先使用 content，不读取 source", async () => {
    const fetchMock = vi.fn(async () => new Response("remote", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const source: TextContentSource = {
      source: "https://example.com/a.txt",
      content: "inline-content",
    };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    const loaded = loader.result.value as {
      source: TextContentSource;
      content: string;
    };
    expect(loaded.content).toBe("inline-content");
  });

  it("对象来源 content 为空白字符串：回落读取 source", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("from-source", { status: 200 })),
    );
    const source: TextContentSource = {
      source: "https://example.com/a.txt",
      content: "   ",
    };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    const loaded = loader.result.value as {
      source: TextContentSource;
      content: string;
    };
    expect(loaded.content).toBe("from-source");
  });

  it("自定义 contentLoader：使用返回的文本作为 result", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const contentLoader = vi.fn(async () => "from-loader");

    const { loader } = mountLoader(
      { contentLoader },
      "https://example.com/a.txt",
    );
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(loader.result.value).toBe("from-loader");
  });

  it("空字符串来源：不进入加载，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onEmptySource = vi.fn();

    const { loader } = mountLoader({ onEmptySource }, "");
    await flushPromises();

    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("对象 source 为空：不进入加载，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onEmptySource = vi.fn();

    const { loader } = mountLoader({ onEmptySource }, { source: "" });
    await flushPromises();

    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("对象 source 与 content 均为空：不进入加载，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onEmptySource = vi.fn();

    const { loader } = mountLoader({ onEmptySource }, {});
    await flushPromises();

    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("响应非 OK：触发 onError，不写入 result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 500 })),
    );
    const onError = vi.fn();

    const { loader } = mountLoader({ onError }, "https://example.com/a.txt");
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("reload 复用当前来源重新加载", async () => {
    const fetchMock = vi.fn(async () => new Response("x", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const { loader } = mountLoader({}, { source: "https://example.com/a.txt" });
    await flushPromises();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    loader.reload();
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("abort 后在途成功结果不回写，result 保持 undefined", async () => {
    let resolveResp!: (r: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      resolveResp = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(() => pending),
    );

    const { loader } = mountLoader({}, { source: "https://example.com/a.txt" });
    await flushPromises();
    expect(loader.loading.value).toBe(true);

    loader.abort();
    resolveResp(new Response("late", { status: 200 }));
    await flushPromises();

    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("有总长度：onProgress 上报字节数与长度，完成后 currentProgress 为 100", async () => {
    const onProgress = vi.fn();
    const bytes = new Uint8Array([1, 2, 3, 4, 5]);
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(bytes, {
            status: 200,
            headers: { "Content-Length": String(bytes.length) },
          }),
      ),
    );

    const { loader } = mountLoader({ onProgress }, "https://example.com/a.txt");
    await flushPromises();

    expect(onProgress).toHaveBeenCalledWith(5, 5);
    expect(loader.currentProgress.value).toBe(100);
  });

  it("总长度未知：onProgress 的 totalSize 为 NaN，currentProgress 保持 0", async () => {
    const onProgress = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("hello")),
    );

    const { loader } = mountLoader({ onProgress }, "https://example.com/a.txt");
    await flushPromises();

    expect(onProgress).toHaveBeenCalled();
    const [, totalSize] = onProgress.mock.lastCall ?? [];
    expect(Number.isNaN(totalSize)).toBe(true);
    expect(loader.currentProgress.value).toBe(0);
  });

  it("contentLoader 返回空值：触发 onError，不写入 result", async () => {
    const onError = vi.fn();
    const contentLoader = vi.fn(
      async () => null,
    ) as unknown as TextContentLoader<TextLoaderSource>;

    const { loader } = mountLoader(
      { contentLoader, onError },
      "https://example.com/a.txt",
    );
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    const [error] = onError.mock.lastCall ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("内容加载器未返回有效的文本内容");
    expect(loader.result.value).toBeUndefined();
  });

  it("响应体不可读：触发 onError 并携带响应状态，不写入 result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        headers: { get: () => null },
        body: null,
        text: async () => "",
      })),
    );
    const onError = vi.fn();

    const { loader } = mountLoader({ onError }, "https://example.com/a.txt");
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.lastCall?.[0]).toEqual(
      expect.objectContaining({ status: 200 }),
    );
    expect(loader.result.value).toBeUndefined();
  });

  it("非 UTF-8 编码 Blob：按指定编码经 TextDecoder 解码", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    // 0xE9 在 iso-8859-1 下为 é；若按 UTF-8 解码孤立字节会得到替换字符
    const source = new Blob([new Uint8Array([0xe9])], { type: "text/plain" });

    const { loader } = mountLoader(
      {},
      {
        source,
        fileEncoding: "iso-8859-1",
      },
    );
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    const loaded = loader.result.value as {
      source: TextContentSource;
      content: string;
    };
    expect(loaded.content).toBe("é");
  });

  it("对象 Blob 来源：将文件编码作为第二参传给 contentLoader", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const contentLoader = vi.fn(async () => "encoded");
    const source: TextContentSource = {
      source: new Blob(["x"], { type: "text/plain" }),
      fileEncoding: "gbk",
    };

    const { loader } = mountLoader({ contentLoader }, source);
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledWith(
      expect.objectContaining({ fileEncoding: "gbk" }),
      "gbk",
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(loader.result.value).toBe("encoded");
  });
});
