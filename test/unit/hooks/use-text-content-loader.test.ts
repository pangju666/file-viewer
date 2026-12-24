import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  useTextContentLoader,
  type UseTextContentLoaderOptions,
  type UseTextContentLoaderReturn,
} from "@/hooks/useTextContentLoader.ts";
import type { TextSource } from "@/types/common.ts";

type TextLoaderSource = TextSource | string | Blob;

/** 在最小包装组件的 setup 内调用 hook，返回句柄以便断言对外暴露的状态与方法 */
function mountLoader(
  options: Omit<UseTextContentLoaderOptions, "source">,
  initial: TextLoaderSource,
) {
  let loader!: UseTextContentLoaderReturn;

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
    const source: TextSource = { file: "https://example.com/a.txt" };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    expect(loader.result.value).toBe("hello");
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

    const { loader } = mountLoader({}, new Blob(["blob-content"], { type: "text/plain" }));
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(loader.result.value).toBe("blob-content");
    expect(loader.loading.value).toBe(false);
  });

  it("对象来源（Blob）：按传入编码读取 Blob 内容", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const source: TextSource = {
      file: new Blob(["utf8-content"], { type: "text/plain" }),
      fileEncoding: "utf-8",
    };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(loader.result.value).toBe("utf8-content");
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

  it("对象 file 为空：不进入加载，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onEmptySource = vi.fn();

    const { loader } = mountLoader({ onEmptySource }, { file: "" });
    await flushPromises();

    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("响应非 OK：触发 onError，不写入 result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("boom", { status: 500 })),
    );
    const onError = vi.fn();

    const { loader } = mountLoader(
      { onError },
      "https://example.com/a.txt",
    );
    await flushPromises();

    expect(onError).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("reload 复用当前来源重新加载", async () => {
    const fetchMock = vi.fn(async () => new Response("x", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const { loader } = mountLoader({}, { file: "https://example.com/a.txt" });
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

    const { loader } = mountLoader({}, { file: "https://example.com/a.txt" });
    await flushPromises();
    expect(loader.loading.value).toBe(true);

    loader.abort();
    resolveResp(new Response("late", { status: 200 }));
    await flushPromises();

    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });
});
