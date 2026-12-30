import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  useBinaryContentLoader,
  type UseBinaryContentLoaderOptions,
  type UseBinaryContentLoaderReturn,
} from "@/hooks/useBinaryContentLoader.ts";
import type {
  BinaryContentLoader,
  BinaryContentSource,
} from "@/types/common.ts";

type BinaryLoaderSource = BinaryContentSource | Blob | string | ArrayBuffer;

/** 在最小包装组件的 setup 内调用 hook，返回句柄以便断言对外暴露的状态与方法 */
function mountLoader(
  options: Omit<UseBinaryContentLoaderOptions<BinaryLoaderSource>, "source">,
  initial: BinaryLoaderSource,
) {
  let loader!: UseBinaryContentLoaderReturn<BinaryLoaderSource>;

  const Comp = defineComponent({
    props: { source: { required: true } },
    setup(props) {
      loader = useBinaryContentLoader({
        ...options,
        source: () => props.source as BinaryLoaderSource,
      });
      return () => h("div");
    },
  });

  const wrapper = mount(Comp, { props: { source: initial } });
  return { wrapper, loader };
}

describe("useBinaryContentLoader 对外能力", () => {
  it("远程地址：读取字节缓冲并写入 result，记录 currentSource", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () => new Response(new Uint8Array([1, 2, 3]), { status: 200 }),
      ),
    );

    const { loader } = mountLoader({}, "https://example.com/a.bin");
    await flushPromises();

    expect(new Uint8Array(loader.result.value! as ArrayBuffer)).toEqual(
      new Uint8Array([1, 2, 3]),
    );
    expect(loader.currentSource.value).toBe("https://example.com/a.bin");
    expect(loader.loading.value).toBe(false);
    expect(loader.isCurrent()).toBe(true);
  });

  it("本地 Blob：读取为字节缓冲并写入 result，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { loader } = mountLoader(
      {},
      new Blob([new Uint8Array([4, 5, 6])], {
        type: "application/octet-stream",
      }),
    );
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(new Uint8Array(loader.result.value! as ArrayBuffer)).toEqual(
      new Uint8Array([4, 5, 6]),
    );
  });

  it("ArrayBuffer：原样透传，result 与来源为同一缓冲", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const source = new Uint8Array([7, 8, 9]).buffer;

    const { loader } = mountLoader({}, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(loader.result.value).toBe(source);
  });

  it("自定义 contentLoader：使用返回的缓冲作为 result", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const contentLoader = vi.fn(async () => new Uint8Array([10, 11]).buffer);

    const { loader } = mountLoader(
      { contentLoader },
      "https://example.com/a.bin",
    );
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(new Uint8Array(loader.result.value! as ArrayBuffer)).toEqual(
      new Uint8Array([10, 11]),
    );
  });

  it("空字符串来源：不进入加载，不发起请求与自定义加载", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const contentLoader = vi.fn();
    const onEmptySource = vi.fn();

    const { loader } = mountLoader({ contentLoader, onEmptySource }, "");
    await flushPromises();

    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(contentLoader).not.toHaveBeenCalled();
  });

  it("响应非 OK：触发 onError，不写入 result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 500 })),
    );
    const onError = vi.fn();

    const { loader } = mountLoader({ onError }, "https://example.com/a.bin");
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("reload 复用当前来源重新加载", async () => {
    const fetchMock = vi.fn(
      async () => new Response(new Uint8Array([1]), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { loader } = mountLoader({}, "https://example.com/a.bin");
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

    const { loader } = mountLoader({}, "https://example.com/a.bin");
    await flushPromises();
    expect(loader.loading.value).toBe(true);

    loader.abort();
    resolveResp(new Response(new Uint8Array([9]), { status: 200 }));
    await flushPromises();

    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("有总长度：onProgress 上报字节数与长度，完成后 currentProgress 为 100", async () => {
    const onProgress = vi.fn();
    const bytes = new Uint8Array([1, 2, 3]);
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

    const { loader } = mountLoader({ onProgress }, "https://example.com/a.bin");
    await flushPromises();

    expect(onProgress).toHaveBeenCalledWith(3, 3);
    expect(loader.currentProgress.value).toBe(100);
  });

  it("总长度未知：onProgress 的 totalSize 为 NaN，currentProgress 保持 0", async () => {
    const onProgress = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(new Uint8Array([1]))),
    );

    const { loader } = mountLoader({ onProgress }, "https://example.com/a.bin");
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
    ) as unknown as BinaryContentLoader<BinaryLoaderSource>;

    const { loader } = mountLoader(
      { contentLoader, onError },
      "https://example.com/a.bin",
    );
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    const [error] = onError.mock.lastCall ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("内容加载器未返回有效的二进制内容");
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

    const { loader } = mountLoader({ onError }, "https://example.com/a.bin");
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.lastCall?.[0]).toEqual(
      expect.objectContaining({ status: 200 }),
    );
    expect(loader.result.value).toBeUndefined();
  });

  it("ArrayBuffer 来源：传入自定义 contentLoader 时交由加载器处理", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const data = new Uint8Array([7, 8, 9]).buffer;
    const contentLoader = vi.fn(async () => new Uint8Array([20, 21]).buffer);

    const { loader } = mountLoader({ contentLoader }, data);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(contentLoader).toHaveBeenCalledTimes(1);
    expect(new Uint8Array(loader.result.value as ArrayBuffer)).toEqual(
      new Uint8Array([20, 21]),
    );
  });

  it("对象来源（ArrayBuffer）：包装为 { source, content }，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const data = new Uint8Array([11, 12]).buffer;
    const source: BinaryContentSource = { source: data };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    const loaded = loader.result.value as {
      source: BinaryContentSource;
      content: ArrayBuffer;
    };
    expect(loaded.source).toEqual(source);
    expect(loaded.content).toBe(data);
  });

  it("对象来源（Blob）：读取 Blob 字节后包装为 { source, content }，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const source: BinaryContentSource = {
      source: new Blob([new Uint8Array([13, 14])]),
    };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    const loaded = loader.result.value as {
      source: BinaryContentSource;
      content: ArrayBuffer;
    };
    expect(loaded.source).toEqual(source);
    expect(new Uint8Array(loaded.content)).toEqual(new Uint8Array([13, 14]));
  });

  it("对象来源（远程地址）：读取字节后包装为 { source, content }", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () => new Response(new Uint8Array([5, 6, 7]), { status: 200 }),
      ),
    );
    const source: BinaryContentSource = { source: "https://example.com/a.bin" };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    const loaded = loader.result.value as {
      source: BinaryContentSource;
      content: ArrayBuffer;
    };
    expect(loaded.source).toEqual(source);
    expect(new Uint8Array(loaded.content)).toEqual(new Uint8Array([5, 6, 7]));
  });

  it("对象 source 为空：不进入加载，不发起请求与自定义加载", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onEmptySource = vi.fn();
    const contentLoader = vi.fn();

    const { loader } = mountLoader(
      { contentLoader, onEmptySource },
      { source: "" },
    );
    await flushPromises();

    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(contentLoader).not.toHaveBeenCalled();
  });

  it("onReady 收到对象分支读取结果", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(new Uint8Array([3, 4]))),
    );
    const onReady = vi.fn();
    const source: BinaryContentSource = {
      source: new Uint8Array([3, 4]).buffer,
    };

    mountLoader({ onReady }, source);
    await flushPromises();

    expect(onReady).toHaveBeenCalledTimes(1);
    const loaded = onReady.mock.lastCall?.[0] as {
      source: BinaryContentSource;
      content: ArrayBuffer;
    };
    expect(loaded.source).toEqual(source);
    expect(new Uint8Array(loaded.content)).toEqual(new Uint8Array([3, 4]));
  });

  it("contentLoader 接收本次加载的中断信号", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const contentLoader = vi.fn(async () => new Uint8Array([15]).buffer);

    const { loader } = mountLoader(
      { contentLoader },
      "https://example.com/a.bin",
    );
    await flushPromises();

    expect(contentLoader).toHaveBeenCalledWith(
      "https://example.com/a.bin",
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(new Uint8Array(loader.result.value as ArrayBuffer)).toEqual(
      new Uint8Array([15]),
    );
  });

  it("对象 source 为不可识别类型：按空源处理，不触发 onError，不写入 result", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onError = vi.fn();
    const onEmptySource = vi.fn();
    const unsupported = { source: 123 };

    const { loader } = mountLoader(
      { onError, onEmptySource },
      unsupported as unknown as BinaryLoaderSource,
    );
    await flushPromises();

    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();
    expect(loader.result.value).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
