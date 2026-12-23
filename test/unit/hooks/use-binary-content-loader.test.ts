import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  useBinaryContentLoader,
  type UseBinaryContentLoaderOptions,
  type UseBinaryContentLoaderReturn,
} from "@/hooks/useBinaryContentLoader.ts";
import type { FileSource } from "@/types/common.ts";

/** 在最小包装组件的 setup 内调用 hook，返回句柄以便断言对外暴露的状态与方法 */
function mountLoader(
  options: Omit<UseBinaryContentLoaderOptions<boolean>, "source">,
  initial: FileSource,
) {
  let loader!: UseBinaryContentLoaderReturn<boolean>;

  const Comp = defineComponent<{ source: FileSource }>({
    props: { source: { type: [String, Object], required: true } },
    setup(props) {
      loader = useBinaryContentLoader<boolean>({
        ...options,
        source: () => props.source,
      });
      return () => h("div");
    },
  });

  const wrapper = mount(Comp, { props: { source: initial } });
  return { wrapper, loader };
}

describe("useBinaryContentLoader 对外能力", () => {
  it("首载成功：写入 result，状态 ready 并记录 currentSource", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { status: 200 })),
    );
    const loadBytes = vi.fn(async () => true);

    const { loader } = mountLoader({ loadBytes }, "https://example.com/a.bin");
    await flushPromises();

    expect(loadBytes).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBe(true);
    expect(loader.status.value).toBe("ready");
    expect(loader.currentSource.value).toBe("https://example.com/a.bin");
    expect(loader.loading.value).toBe(false);
    expect(loader.isCurrent()).toBe(true);
  });

  it("空源：状态为 empty，不发起请求与转换", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const loadBytes = vi.fn();

    const { loader } = mountLoader({ loadBytes }, "");
    await flushPromises();

    expect(loader.status.value).toBe("empty");
    expect(loader.result.value).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(loadBytes).not.toHaveBeenCalled();
  });

  it("reload 复用当前来源重新加载", async () => {
    const fetchMock = vi.fn(
      async () => new Response(new Uint8Array([1]), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const loadBytes = vi.fn(async () => true);

    const { loader } = mountLoader(
      { loadBytes },
      "https://example.com/a.bin",
    );
    await flushPromises();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    loader.reload();
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("abort 后在途成功结果不回写，加载态复位为 idle", async () => {
    let resolveResp!: (r: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      resolveResp = resolve;
    });
    vi.stubGlobal("fetch", vi.fn(() => pending));
    const loadBytes = vi.fn(async () => true);

    const { loader } = mountLoader(
      { loadBytes },
      "https://example.com/a.bin",
    );
    await flushPromises();
    expect(loader.loading.value).toBe(true);

    loader.abort();
    resolveResp(new Response(new Uint8Array([9]), { status: 200 }));
    await flushPromises();

    expect(loader.result.value).toBeUndefined();
    expect(loader.status.value).toBe("idle");
  });
});
