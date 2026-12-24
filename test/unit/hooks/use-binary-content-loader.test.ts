import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  useBinaryContentLoader,
  type UseBinaryContentLoaderOptions,
  type UseBinaryContentLoaderReturn,
} from "@/hooks/useBinaryContentLoader.ts";

type BinaryLoaderSource = string | Blob | ArrayBuffer;

/** 在最小包装组件的 setup 内调用 hook，返回句柄以便断言对外暴露的状态与方法 */
function mountLoader(
  options: Omit<UseBinaryContentLoaderOptions, "source">,
  initial: BinaryLoaderSource,
) {
  let loader!: UseBinaryContentLoaderReturn;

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

    expect(new Uint8Array(loader.result.value!)).toEqual(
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
      new Blob([new Uint8Array([4, 5, 6])], { type: "application/octet-stream" }),
    );
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(new Uint8Array(loader.result.value!)).toEqual(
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
    expect(new Uint8Array(loader.result.value!)).toEqual(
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

    const { loader } = mountLoader(
      { onError },
      "https://example.com/a.bin",
    );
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
    vi.stubGlobal("fetch", vi.fn(() => pending));

    const { loader } = mountLoader({}, "https://example.com/a.bin");
    await flushPromises();
    expect(loader.loading.value).toBe(true);

    loader.abort();
    resolveResp(new Response(new Uint8Array([9]), { status: 200 }));
    await flushPromises();

    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });
});
