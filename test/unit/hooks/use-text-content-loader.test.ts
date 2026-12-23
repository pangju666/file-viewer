import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h, type PropType } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  useTextContentLoader,
  type UseTextContentLoaderOptions,
  type UseTextContentLoaderReturn,
} from "@/hooks/useTextContentLoader.ts";
import type { TextSource } from "@/types/common.ts";

/** 在最小包装组件的 setup 内调用 hook，返回句柄以便断言对外暴露的状态与方法 */
function mountLoader(options: Omit<UseTextContentLoaderOptions, "source">, initial: TextSource) {
  let loader!: UseTextContentLoaderReturn;

  const Comp = defineComponent({
    props: { source: { type: Object as PropType<TextSource>, required: true } },
    setup(props) {
      loader = useTextContentLoader({ ...options, source: () => props.source });
      return () => h("div");
    },
  });

  const wrapper = mount(Comp, { props: { source: initial } });
  return { wrapper, loader };
}

describe("useTextContentLoader 对外能力", () => {
  it("首载成功：写入 content/result，状态 ready 并记录 currentSource", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("hello", { status: 200 })),
    );
    const source: TextSource = { file: "https://example.com/a.txt" };

    const { loader } = mountLoader({}, source);
    await flushPromises();

    expect(loader.content.value).toBe("hello");
    expect(loader.status.value).toBe("ready");
    expect(loader.result.value?.text).toBe("hello");
    expect(loader.currentSource.value).toEqual(source);
    expect(loader.loading.value).toBe(false);
    expect(loader.isCurrent()).toBe(true);
  });

  it("空源：状态为 empty，不发起请求", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { loader } = mountLoader({}, { file: "" });
    await flushPromises();

    expect(loader.status.value).toBe("empty");
    expect(loader.content.value).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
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

  it("abort 后在途成功结果不回写，加载态复位为 idle", async () => {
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

    expect(loader.content.value).toBeUndefined();
    expect(loader.status.value).toBe("idle");
    expect(loader.result.value).toBeUndefined();
  });
});
