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
  it("首载成功：先复位加载态再触发 onReady，onReady 收到结果与来源", async () => {
    const load = vi.fn(async () => "result-1");
    let readyLoading: boolean | undefined;
    const onReady = vi.fn(() => {
      readyLoading = loader.loading.value;
    });

    const { loader } = mountLoader({ load, onReady }, "src-a");
    await flushPromises();

    expect(load).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledWith("result-1", "src-a", expect.any(Function));
    expect(readyLoading).toBe(false);
    expect(loader.result.value).toBe("result-1");
    expect(loader.currentSource.value).toBe("src-a");
    expect(loader.loading.value).toBe(false);
  });

  it("空源：不进入 load，触发 onEmptySource，不写入 result", async () => {
    const onEmptySource = vi.fn();
    const load = vi.fn(async () => "x");

    const { loader } = mountLoader(
      { load, onEmptySource, isEmptySource: (s) => s === "" },
      "",
    );
    await flushPromises();

    expect(load).not.toHaveBeenCalled();
    expect(onEmptySource).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("加载失败：触发 onError，不触发 ready，不写入 result", async () => {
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
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("onReady 抛错：保留已写入结果并触发 onError", async () => {
    const err = new Error("ready boom");
    const onReady = vi.fn(async () => {
      throw err;
    });
    const onError = vi.fn();
    const load = vi.fn(async () => "loaded");

    const { loader } = mountLoader({ load, onReady, onError }, "src-a");
    await flushPromises();

    expect(onError).toHaveBeenCalledWith(err);
    expect(loader.result.value).toBe("loaded");
    expect(loader.loading.value).toBe(false);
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
    expect(onReady).toHaveBeenCalledWith("new-result", "src-b", expect.any(Function));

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

  it("挂载早期（首代 run 前）isCurrent 返回 false", () => {
    let loader!: UseSourceLoaderReturn<Source, Result>;
    // setup 阶段 onMounted 尚未触发，isCurrentFn 仍为初始 false
    let initialIsCurrent = false;

    const Comp = defineComponent({
      props: { source: { type: String, required: true } },
      setup(props) {
        loader = useSourceLoader<Source, Result>({
          source: () => props.source,
          load: async () => "x",
        });
        initialIsCurrent = loader.isCurrent();
        return () => h("div");
      },
    });

    mount(Comp, { props: { source: "src-a" } });

    expect(initialIsCurrent).toBe(false);
  });

  it("前置准备完成后 isMounted 返回 true", async () => {
    const { loader } = mountLoader({ load: async () => "x" }, "src-a");

    // setup 阶段 onMounted 尚未触发
    expect(loader.isMounted()).toBe(false);

    await flushPromises();
    expect(loader.isMounted()).toBe(true);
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

  it("onReset 抛错：复位加载态与结果，触发 onError，不再进入 load", async () => {
    const err = new Error("reset boom");
    const onReset = vi.fn(() => {
      throw err;
    });
    const onError = vi.fn();
    const load = vi.fn(async () => "x");

    const { wrapper, loader } = mountLoader(
      { load, onReset, onError },
      "src-a",
    );
    await flushPromises();
    expect(load).toHaveBeenCalledTimes(1);

    await wrapper.setProps({ source: "src-b" });
    await flushPromises();

    expect(onError).toHaveBeenCalledWith(err);
    expect(load).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("切源时复位上一代 result", async () => {
    const load = vi.fn(async (s: Source) =>
      s === "src-a" ? "old-result" : "new-result",
    );
    const { wrapper, loader } = mountLoader({ load }, "src-a");
    await flushPromises();
    expect(loader.result.value).toBe("old-result");

    await wrapper.setProps({ source: "src-b" });
    await flushPromises();
    expect(loader.result.value).toBe("new-result");
  });

  it("onMounted 返回 false 时中止本次加载，不进入 load", async () => {
    const load = vi.fn(async () => "x");
    const onReady = vi.fn();

    const { loader } = mountLoader(
      { load, onReady, onMounted: async () => false },
      "src-a",
    );
    await flushPromises();

    expect(load).not.toHaveBeenCalled();
    expect(onReady).not.toHaveBeenCalled();
    expect(loader.result.value).toBeUndefined();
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
    expect(loader.result.value).toBeUndefined();
  });

  it("onMounted 未通过时切源，挂起的新一代同样不加载", async () => {
    const load = vi.fn(async () => "x");

    const { wrapper } = mountLoader(
      { load, onMounted: async () => false },
      "src-a",
    );
    await flushPromises();

    await wrapper.setProps({ source: "src-b" });
    await flushPromises();

    expect(load).not.toHaveBeenCalled();
  });

  it("onMounted 等待期间卸载，挂起的代际不继续加载", async () => {
    const mountedPending = deferred<boolean>();
    const load = vi.fn(async () => "x");

    const { wrapper } = mountLoader(
      { load, onMounted: () => mountedPending.promise },
      "src-a",
    );
    await flushPromises();

    wrapper.unmount();
    mountedPending.resolve(true);
    await flushPromises();

    expect(load).not.toHaveBeenCalled();
  });

  it("onMounted 等待期间被切源取代，前置准备完成后仅加载新一代", async () => {
    const mountedPending = deferred<boolean>();
    const load = vi.fn(async () => "new-result");
    const onReady = vi.fn();

    const { wrapper, loader } = mountLoader(
      { load, onReady, onMounted: () => mountedPending.promise },
      "src-a",
    );
    await flushPromises();

    // onMounted 仍在等待，首代尚未进入 load
    expect(load).not.toHaveBeenCalled();

    // 等待期间切源：新一代同样挂起等待前置准备，不提前加载
    await wrapper.setProps({ source: "src-b" });
    await flushPromises();
    expect(load).not.toHaveBeenCalled();

    // 前置准备完成，挂起的新一代继续加载；迟到的首代 run 被快照守卫拦截
    mountedPending.resolve(true);
    await flushPromises();

    expect(load).toHaveBeenCalledTimes(1);
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(loader.result.value).toBe("new-result");
  });

  it("abort 后在途成功结果不回写，加载态复位", async () => {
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
    expect(loader.result.value).toBeUndefined();
  });

  it("首载成功后 abort：清掉上一代成功结果", async () => {
    const load = vi.fn(async () => "ready-result");
    const { loader } = mountLoader({ load }, "src-a");
    await flushPromises();
    expect(loader.result.value).toBe("ready-result");

    loader.abort();
    await flushPromises();

    expect(loader.result.value).toBeUndefined();
    expect(loader.loading.value).toBe(false);
  });

  it("切源到空源：清掉上一代成功结果", async () => {
    const load = vi.fn(async () => "old-result");
    const { wrapper, loader } = mountLoader(
      { load, isEmptySource: (s) => s === "" },
      "src-a",
    );
    await flushPromises();
    expect(loader.result.value).toBe("old-result");

    await wrapper.setProps({ source: "" });
    await flushPromises();

    expect(loader.result.value).toBeUndefined();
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

  it("卸载时调用 onUnmounted 回调", async () => {
    const onUnmounted = vi.fn();
    const { wrapper } = mountLoader(
      { load: async () => "x", onUnmounted },
      "src-a",
    );
    await flushPromises();

    wrapper.unmount();
    await flushPromises();

    expect(onUnmounted).toHaveBeenCalledTimes(1);
  });
});
