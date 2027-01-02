import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  useTextLinesLoader,
  type UseTextLinesLoaderOptions,
  type UseTextLinesLoaderReturn,
} from "@/hooks/useTextLinesLoader.ts";
import type { TextSource } from "@/types/common.ts";

type TextLinesSource = TextSource | string | Blob | ArrayBuffer;

/** 在最小包装组件的 setup 内调用 hook，返回句柄以便断言对外暴露的状态与方法 */
function mountLoader(
  options: Omit<UseTextLinesLoaderOptions<TextLinesSource>, "source">,
  initial: TextLinesSource,
) {
  let loader!: UseTextLinesLoaderReturn<TextLinesSource>;

  const Comp = defineComponent({
    props: { source: { required: true } },
    setup(props) {
      loader = useTextLinesLoader({
        ...options,
        source: () => props.source as TextLinesSource,
      });
      return () => h("div");
    },
  });

  const wrapper = mount(Comp, { props: { source: initial } });
  return { wrapper, loader };
}

describe("useTextLinesLoader 对外能力", () => {
  it("远程地址：每行一批，onBatch 回传批次，onReady 上报总行数", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("line1\nline2\nline3", { status: 200 })),
    );
    const source = "https://example.com/a.csv";
    const onBatch = vi.fn();
    const onReady = vi.fn();

    const { loader } = mountLoader({ onBatch, onReady }, source);
    await flushPromises();

    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["line1"], startLineIndex: 0, totalLines: 1 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["line2"], startLineIndex: 1, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(3, { lines: ["line3"], startLineIndex: 2, totalLines: 3 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledWith(3, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 3 });
    expect(loader.currentSource.value).toBe(source);
    expect(loader.loading.value).toBe(false);
    expect(loader.isCurrent()).toBe(true);
  });

  /* jsdom 未实现 `Blob.prototype.stream`，本地 Blob 走流式读取时无法产出批次，单测环境跳过，留待 browser 用例覆盖 */
  it.skip("裸 Blob：逐行读取，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const source = new Blob(["a\nb"], { type: "text/csv" });

    const { loader } = mountLoader({ onBatch, onReady }, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["a"], startLineIndex: 0, totalLines: 1 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["b"], startLineIndex: 1, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(2, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 2 });
  });

  it("ArrayBuffer：整段解码逐行读取，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const buffer = new Uint8Array([120, 10, 121]).buffer;

    const { loader } = mountLoader({ onBatch, onReady }, buffer);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["x"], startLineIndex: 0, totalLines: 1 }, buffer, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["y"], startLineIndex: 1, totalLines: 2 }, buffer, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(2, buffer, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 2 });
  });

  it("对象内联 content：逐行拆分，不读取 source、不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const source: TextSource = {
      source: "https://example.com/a.csv",
      content: "c1\nc2",
    };

    const { loader } = mountLoader({ onBatch, onReady }, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["c1"], startLineIndex: 0, totalLines: 1 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["c2"], startLineIndex: 1, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(2, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 2 });
  });

  it("内联 content：缺省尊重双引号，引号内换行不拆行", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const source: TextSource = {
      source: "https://example.com/a.csv",
      content: '"a\nb"\nc',
    };

    const { loader } = mountLoader({ onBatch, onReady }, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ['"a\nb"'], startLineIndex: 0, totalLines: 1 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["c"], startLineIndex: 1, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(2, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 2 });
  });

  it("内联 content：respectQuotes=false 时按纯换行切分", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const source: TextSource = {
      source: "https://example.com/a.csv",
      content: '"a\nb"\nc',
    };

    const { loader } = mountLoader(
      { onBatch, onReady, respectQuotes: false },
      source,
    );
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ['"a'], startLineIndex: 0, totalLines: 1 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ['b"'], startLineIndex: 1, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(3, { lines: ["c"], startLineIndex: 2, totalLines: 3 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(3, source, expect.any(Function));
  });

  it("ArrayBuffer：缺省尊重双引号，引号内换行不拆行", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const encoded = new TextEncoder().encode('"a\nb"\nc');
    const buffer = new Uint8Array(encoded).buffer;

    const { loader } = mountLoader({ onBatch, onReady }, buffer);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ['"a\nb"'], startLineIndex: 0, totalLines: 1 }, buffer, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["c"], startLineIndex: 1, totalLines: 2 }, buffer, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(2, buffer, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 2 });
  });

  it("对象（远程地址）：每行一批", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("r1\nr2", { status: 200 })),
    );
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const source: TextSource = {
      source: "https://example.com/a.csv",
    };

    const { loader } = mountLoader({ onBatch, onReady }, source);
    await flushPromises();

    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["r1"], startLineIndex: 0, totalLines: 1 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["r2"], startLineIndex: 1, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(2, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 2 });
  });

  it.skip("对象（Blob）：逐行读取，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const source: TextSource = {
      source: new Blob(["b1\nb2"], { type: "text/csv" }),
    };

    mountLoader({ onBatch }, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["b1"], startLineIndex: 0, totalLines: 1 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["b2"], startLineIndex: 1, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
  });

  it("空字符串来源：不进入加载，不触发批次与就绪回调", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onEmptySource = vi.fn();
    const onBatch = vi.fn();
    const onReady = vi.fn();

    const { loader } = mountLoader({ onEmptySource, onBatch, onReady }, "");
    await flushPromises();

    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(onBatch).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("对象 source 与 content 均为空：不进入加载，不触发批次与就绪回调", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onEmptySource = vi.fn();
    const onBatch = vi.fn();
    const onReady = vi.fn();

    const { loader } = mountLoader({ onEmptySource, onBatch, onReady }, {});
    await flushPromises();

    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(onBatch).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("响应非 OK：触发 onError，不回写批次、就绪与结果", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 500 })),
    );
    const onError = vi.fn();
    const onBatch = vi.fn();
    const onReady = vi.fn();

    const { loader } = mountLoader(
      { onError, onBatch, onReady },
      "https://example.com/a.csv",
    );
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onBatch).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("响应体不可读：触发 onError 并携带响应状态", async () => {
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
    const onBatch = vi.fn();
    const onReady = vi.fn();

    const { loader } = mountLoader(
      { onError, onBatch, onReady },
      "https://example.com/a.csv",
    );
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.lastCall?.[0]).toEqual(
      expect.objectContaining({ status: 200 }),
    );
    expect(onBatch).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    expect(loader.result.value).toBeUndefined();
  });

  it("reload 复用当前来源重新加载", async () => {
    const fetchMock = vi.fn(async () => new Response("x", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const { loader } = mountLoader({}, "https://example.com/a.csv");
    await flushPromises();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    loader.reload();
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("abort 后在途结果不回写，批次、就绪回调与结果均保持空", async () => {
    let resolveResp!: (r: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      resolveResp = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(() => pending),
    );
    const onBatch = vi.fn();
    const onReady = vi.fn();

    const { loader } = mountLoader(
      { onBatch, onReady },
      "https://example.com/a.csv",
    );
    await flushPromises();
    expect(loader.loading.value).toBe(true);

    loader.abort();
    resolveResp(new Response("late", { status: 200 }));
    await flushPromises();

    expect(onBatch).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("有总长度：onProgress 上报字节数与长度，完成后 currentProgress 为 100", async () => {
    const onProgress = vi.fn();
    const bytes = new TextEncoder().encode("ab");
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

    const { loader } = mountLoader({ onProgress }, "https://example.com/a.csv");
    await flushPromises();

    expect(onProgress).toHaveBeenCalledWith(2, 2);
    expect(loader.currentProgress.value).toBe(100);
  });

  it("总长度未知：不上报进度，currentProgress 保持 0", async () => {
    const onProgress = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("hello")),
    );

    const { loader } = mountLoader({ onProgress }, "https://example.com/a.csv");
    await flushPromises();

    expect(onProgress).not.toHaveBeenCalled();
    expect(loader.currentProgress.value).toBe(0);
  });

  it("空行同样计入批次，行号连续", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("a\n\nb", { status: 200 })),
    );
    const source = "https://example.com/a.csv";
    const onBatch = vi.fn();
    const onReady = vi.fn();

    const { loader } = mountLoader({ onBatch, onReady }, source);
    await flushPromises();

    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["a"], startLineIndex: 0, totalLines: 1 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: [""], startLineIndex: 1, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(3, { lines: ["b"], startLineIndex: 2, totalLines: 3 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(3, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 3 });
  });

  it("processor：内部经 onBatch 推送批次，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const source = "https://example.com/a.csv";
    const processor = vi.fn(
      async (_source, options, onBatch) => {
        onBatch(["l1"]);
        onBatch(["l2", "l3"]);
      },
    );

    const { loader } = mountLoader({ onBatch, onReady, processor }, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(processor).toHaveBeenCalledTimes(1);
    expect(processor.mock.lastCall?.[0]).toBe(source);
    expect(processor.mock.lastCall?.[1]).toEqual(
      expect.objectContaining({
        fileEncoding: "utf-8",
        batchSize: 1,
        respectQuotes: true,
      }),
    );
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["l1"], startLineIndex: 0, totalLines: 1 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["l2", "l3"], startLineIndex: 1, totalLines: 3 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(3, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 3 });
  });

  it("processor 抛错：触发 onError，不回写批次、就绪与结果", async () => {
    const onError = vi.fn();
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const processor = vi.fn(async () => {
      throw new Error("processor fail");
    });

    const { loader } = mountLoader(
      { onError, onBatch, onReady, processor },
      "https://example.com/a.csv",
    );
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onBatch).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("ArrayBuffer：提供 processor 时交由处理器处理", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const processor = vi.fn(
      async (_source, options, onBatch) => {
        onBatch(["buf"]);
      },
    );
    const buffer = new Uint8Array([120, 10, 121]).buffer;

    const { loader } = mountLoader({ onBatch, onReady, processor }, buffer);
    await flushPromises();

    expect(processor).toHaveBeenCalledTimes(1);
    expect(processor.mock.lastCall?.[0]).toBe(buffer);
    expect(processor.mock.lastCall?.[1]).toEqual(
      expect.objectContaining({
        fileEncoding: "utf-8",
        batchSize: 1,
        respectQuotes: true,
      }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenCalledWith({ lines: ["buf"], startLineIndex: 0, totalLines: 1 }, buffer, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(1, buffer, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 1 });
  });

  it("batchSize 大于 1：远程地址按批推送", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("a\nb\nc\nd", { status: 200 })),
    );
    const source = "https://example.com/a.csv";
    const onBatch = vi.fn();
    const onReady = vi.fn();

    const { loader } = mountLoader({ onBatch, onReady, batchSize: 2 }, source);
    await flushPromises();

    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["a", "b"], startLineIndex: 0, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["c", "d"], startLineIndex: 2, totalLines: 4 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(4, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 4 });
  });

  it("batchSize 大于 1：ArrayBuffer 整段解码按批推送", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const buffer = new Uint8Array([97, 10, 98, 10, 99]).buffer;

    const { loader } = mountLoader(
      { onBatch, onReady, batchSize: 2 },
      buffer,
    );
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["a", "b"], startLineIndex: 0, totalLines: 2 }, buffer, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["c"], startLineIndex: 2, totalLines: 3 }, buffer, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(3, buffer, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 3 });
  });

  it("batchSize 大于 1：对象内联 content 按批推送", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const source: TextSource = { content: "a\nb\nc" };

    const { loader } = mountLoader(
      { onBatch, onReady, batchSize: 2 },
      source,
    );
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["a", "b"], startLineIndex: 0, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["c"], startLineIndex: 2, totalLines: 3 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(3, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 3 });
  });

  it("batchSize 大于 1：对象 body ArrayBuffer 按批推送", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onBatch = vi.fn();
    const onReady = vi.fn();
    const buffer = new Uint8Array([97, 10, 98, 10, 99]).buffer;
    const source: TextSource = { source: buffer };

    const { loader } = mountLoader(
      { onBatch, onReady, batchSize: 2 },
      source,
    );
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(onBatch).toHaveBeenNthCalledWith(1, { lines: ["a", "b"], startLineIndex: 0, totalLines: 2 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onBatch).toHaveBeenNthCalledWith(2, { lines: ["c"], startLineIndex: 2, totalLines: 3 }, source, expect.any(AbortSignal), expect.any(Function));
    expect(onReady).toHaveBeenCalledWith(3, source, expect.any(Function));
    expect(loader.result.value).toEqual({ totalLines: 3 });
  });

  it("onReset 在切换来源前清理上一代行数据", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("old", { status: 200 })),
    );
    const onReset = vi.fn();

    const { wrapper } = mountLoader({ onReset }, "https://example.com/a.csv");
    await flushPromises();
    expect(onReset).not.toHaveBeenCalled();

    await wrapper.setProps({ source: "https://example.com/b.csv" });
    await flushPromises();

    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
