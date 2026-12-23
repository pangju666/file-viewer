import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { describe, expect, it, vi } from "vitest";
import {
  useSourceLoader,
  type UseSourceLoaderOptions,
  type UseSourceLoaderReturn,
} from "@/hooks/useSourceLoader.ts";

type Source = string;
type Result = string;

type LoaderOptions = Omit<UseSourceLoaderOptions<Source, Result>, "source">;

/** 可手动控制 resolve/reject 的 Promise，用于编排在途请求的时序 */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** 在最小包装组件的 setup 内调用骨架，返回句柄以便断言 hook 状态与方法 */
function mountLoader(options: LoaderOptions, initial: Source) {
  let loader!: UseSourceLoaderReturn<Source, Result>;

  const Comp = defineComponent({
    props: { source: { type: String, required: true } },
    setup(props) {
      loader = useSourceLoader<Source, Result>({
        ...options,
        source: () => props.source,
      });
      return () => h("div");
    },
  });

  const wrapper = mount(Comp, { props: { source: initial } });
  return { wrapper, loader };
}

describe("useSourceLoader", () => {
  it("首载成功：触发 onReady、写入 result，状态为 ready 并复位加载态", async () => {
    const onReady = vi.fn();
    const load = vi.fn(async () => "result-1");

    const { loader } = mountLoader({ load, onReady }, "src-a");
    await flushPromises();

    expect(load).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledWith("result-1");
    expect(loader.result.value).toBe("result-1");
    expect(loader.currentSource.value).toBe("src-a");
    expect(loader.status.value).toBe("ready");
    expect(loader.loading.value).toBe(false);
  });

  it("空源：不进入 load，触发 onEmptySource，状态为 empty", async () => {
    const onEmptySource = vi.fn();
    const load = vi.fn(async () => "x");

    const { loader } = mountLoader(
      { load, onEmptySource, isEmptySource: (s) => s === "" },
      "",
    );
    await flushPromises();

    expect(load).not.toHaveBeenCalled();
    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(loader.status.value).toBe("empty");
    expect(loader.result.value).toBeUndefined();
  });

  it("加载失败：触发 onError，状态为 error，不触发 ready", async () => {
    const onReady = vi.fn();
    const onError = vi.fn();
    const err = new Error("boom");

    const { loader } = mountLoader(
      { load: async () => { throw err; }, onReady, onError },
      "src-a",
    );
    await flushPromises();

    expect(onError).toHaveBeenCalledWith(err);
    expect(onReady).not.toHaveBeenCalled();
    expect(loader.status.value).toBe("error");
    expect(loader.result.value).toBeUndefined();
  });

  it("切源换代际：旧代晚到结果被丢弃，不覆盖新代 result", async () => {
    const old = deferred<Result>();
    const load = vi.fn((s: Source) =>
      s === "src-a" ? old.promise : Promise.resolve("new-result"),
    );
    const onReady = vi.fn();

    const { wrapper, loader } = mountLoader({ load, onReady }, "src-a");
    await flushPromises();
    expect(load).toHaveBeenCalledTimes(1);

    await wrapper.setProps({ source: "src-b" });
    await flushPromises();
    expect(load).toHaveBeenCalledTimes(2);
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledWith("new-result");

    old.resolve("old-result");
    await flushPromises();

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBe("new-result");
  });

  it("旧代异步回调中 isCurrent 返回 false", async () => {
    const old = deferred<Result>();
    let firstIsCurrent: (() => boolean) | undefined;

    const { wrapper, loader } = mountLoader(
      {
        load: (_s, _signal, isCurrent) => {
          if (!firstIsCurrent) firstIsCurrent = isCurrent;
          return old.promise;
        },
      },
      "src-a",
    );
    await flushPromises();
    expect(firstIsCurrent?.()).toBe(true);

    await wrapper.setProps({ source: "src-b" });
    await flushPromises();
    expect(firstIsCurrent?.()).toBe(false);
    expect(loader.isCurrent()).toBe(true);
  });

  it("onReset 首载不触发，切换来源时以新来源触发", async () => {
    const onReset = vi.fn();
    const { wrapper } = mountLoader({ load: async () => "x", onReset }, "src-a");
    await flushPromises();
    expect(onReset).not.toHaveBeenCalled();

    await wrapper.setProps({ source: "src-b" });
    await flushPromises();
    expect(onReset).toHaveBeenCalledWith("src-b");
  });

  it("onMounted 返回 false 时中止本次加载，不进入 load", async () => {
    const load = vi.fn(async () => "x");

    const { loader } = mountLoader(
      { load, onMounted: async () => false },
      "src-a",
    );
    await flushPromises();

    expect(load).not.toHaveBeenCalled();
    expect(loader.status.value).toBe("idle");
  });

  it("onMounted 抛错触发 onError 并中止加载，不进入 load", async () => {
    const load = vi.fn(async () => "x");
    const onError = vi.fn();
    const err = new Error("init fail");

    const { loader } = mountLoader(
      { load, onError, onMounted: async () => { throw err; } },
      "src-a",
    );
    await flushPromises();

    expect(load).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(err);
    expect(loader.status.value).toBe("error");
  });

  it("abort 后在途成功结果不回写，加载态复位为 idle", async () => {
    const pending = deferred<Result>();
    const onReady = vi.fn();
    const onError = vi.fn();

    const { loader } = mountLoader(
      { load: () => pending.promise, onReady, onError },
      "src-a",
    );
    await flushPromises();
    expect(loader.loading.value).toBe(true);

    loader.abort();
    pending.resolve("late-result");
    await flushPromises();

    expect(onReady).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(loader.loading.value).toBe(false);
    expect(loader.status.value).toBe("idle");
    expect(loader.result.value).toBeUndefined();
  });

  it("abort 后在途 reject 的错误不冒泡到 onError", async () => {
    const pending = deferred<Result>();
    const onError = vi.fn();

    const { loader } = mountLoader(
      { load: () => pending.promise, onError },
      "src-a",
    );
    await flushPromises();

    loader.abort();
    pending.reject(new Error("aborted"));
    await flushPromises();

    expect(onError).not.toHaveBeenCalled();
    expect(loader.status.value).toBe("idle");
  });

  it("reload 复用当前来源重新加载，并再次触发 onReset", async () => {
    const load = vi.fn(async () => "x");
    const onReset = vi.fn();
    const onReady = vi.fn();

    const { loader } = mountLoader({ load, onReset, onReady }, "src-a");
    await flushPromises();
    expect(load).toHaveBeenCalledTimes(1);

    loader.reload();
    await flushPromises();

    expect(load).toHaveBeenCalledTimes(2);
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onReset).toHaveBeenCalledWith("src-a");
    expect(onReady).toHaveBeenCalledTimes(2);
  });
});
