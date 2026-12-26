import { onMounted, onUnmounted, type Ref, ref, watch } from "vue";
import type { FetchResponseError } from "@/types/common.ts";
import { isError, isFunction, isPlainObject } from "es-toolkit/predicate";

/** 通用来源加载骨架返回值：与具体内容类型无关 */
export interface UseSourceLoaderReturn<S, T> {
  /** 是否正在加载（当前代际） */
  loading: Ref<boolean>;
  /** 最近一次成功加载的结果；尚未成功或已复位时为 `undefined` */
  result: Ref<T | undefined>;
  /** 最近一次进入加载流程的来源（含空源） */
  currentSource: Ref<S | undefined>;
  /** 中断当前在途请求并使在途结果失效，同时复位加载态 */
  abort: () => void;
  /** 以当前来源重新发起一次加载（复用 `source` getter 的最新值） */
  reload: () => void;
  /** 判断当前代际是否仍有效；旧代在异步回调中据此丢弃过期写入 */
  isCurrent: () => boolean;
}

/**
 * 通用来源加载骨架配置：与具体内容类型无关，
 * 仅负责代际竞态守卫、在途请求中断与生命周期接线；实际读取由 `load` 回调注入。
 *
 * @template S 来源类型
 * @template T 加载结果类型
 */
export interface UseSourceLoaderOptions<S, T> {
  /** 来源 getter（通常传 `() => props.source`） */
  source: () => S;
  /**
   * 实际加载逻辑：接收当前来源、本次中断信号与本代际校验函数，返回加载结果。
   * 代际过期与中断的结果由骨架守卫；`isCurrent` 为本代际闭包判断，旧代在异步回调
   * （如晚到的读取 / 探测结果）中据此丢弃过期写入，不会被更新的代际覆盖。
   */
  load: (
    source: S,
    signal: AbortSignal,
    isCurrent: () => boolean,
  ) => Promise<T> | T;
  /** 加载成功回调（仅当前代际触发） */
  onReady?: (result: T) => void | Promise<void>;
  /** 加载出错回调；被中断或过期的错误不会冒泡 */
  onError?: (error: Error | FetchResponseError) => void;
  /**
   * 来源是否为空的判断；判定为空时不进入 `load`，触发 `onEmptySource`。
   * 缺省时不做空源判断。
   */
  isEmptySource?: (source: S) => boolean;
  /** 空源回调 */
  onEmptySource?: () => void;
  /**
   * 重置回调：每次切换来源、主动 `reload` 前调用，用于清理上一代遗留的业务状态，
   * 由骨架在 `load` 与 `onEmptySource` 之前统一触发，
   * 接入方无需在两处重复清理；支持同步或异步实现。
   *
   * 注意：首次挂载不会触发，仅在来源发生变化或手动重载时触发。
   */
  onReset?: (source: S) => void | Promise<void>;
  /**
   * 挂载后、首次内容加载前的前置准备（如动态加载依赖模块）；
   * 返回 `false` 中止本次内容加载；抛错时走 `onError` 并中止加载。缺省时不做前置准备。
   */
  onMounted?: () => Promise<boolean>;
  /** 卸载回调：在骨架中断在途请求之后调用，用于清理接入方持有的资源 */
  onUnmounted?: () => void;
  /**
   * 来源 watch 是否深度监听；缺省 `true`。
   * 仅当来源为对象且内部字段可能原地变化时需要深监听，传 `false` 按引用浅比较。
   */
  watchDeep?: boolean;
}

/**
 * 通用来源加载骨架：与具体内容类型无关。
 *
 * 负责代际竞态守卫（过期结果丢弃）、在途请求中断（`AbortController`）、
 * `watch(source)` / `onMounted` / `onUnmounted` 生命周期接线；
 * 实际读取与结果处理通过 `load` 回调注入，骨架不解析来源字段、不内置解码逻辑。
 *
 * @param options 来源 getter、加载回调与事件回调
 * @returns 加载态、最近结果、中断与重载方法
 */
export function useSourceLoader<S, T>(
  options: UseSourceLoaderOptions<S, T>,
): UseSourceLoaderReturn<S, T> {
  const loading = ref<boolean>(false);
  const result = ref<T>();
  const currentSource = ref<S>();

  let generation = 0;

  let controller: AbortController | undefined;

  let isCurrentFn: () => boolean = () => false;

  async function run(source: S, signal: AbortSignal) {
    const gen = generation;

    /* 本代际校验闭包：固定绑定本次 `gen`，旧代异步回调据此判断是否已被新代取代 */
    const isCurrentGen = () => generation === gen;
    isCurrentFn = isCurrentGen;

    currentSource.value = source;
    loading.value = true;

    if (options.isEmptySource?.(source)) {
      options.onEmptySource?.();
      loading.value = false;
      return;
    }

    try {
      const loaded = await options.load(source, signal, isCurrentGen);
      if (gen !== generation) {
        return;
      }
      result.value = loaded;
      await options.onReady?.(loaded);
    } catch (e) {
      if (gen === generation && !signal?.aborted) {
        result.value = undefined;
        if (isError(e) || isPlainObject(e)) {
          options.onError?.(e as Error | FetchResponseError);
        }
      }
    } finally {
      if (gen === generation) {
        loading.value = false;
      }
    }
  }

  /* 开启新代际：使旧代失效、中断旧请求、复位上一代结果后加载新来源 */
  async function startGeneration(source: S) {
    generation += 1;
    controller?.abort();
    controller = new AbortController();
    result.value = undefined;

    try {
      await options.onReset?.(source);
    } catch (e) {
      loading.value = false;
      result.value = undefined;
      controller?.abort();

      if (isError(e) || isPlainObject(e)) {
        options.onError?.(e as Error | FetchResponseError);
      }
      return;
    }

    await run(source, controller.signal);
  }

  watch(
    () => options.source(),
    (newVal) => {
      void startGeneration(newVal);
    },
    { deep: options.watchDeep ?? true },
  );

  onMounted(async () => {
    const mountedGen = generation;

    if (isFunction(options.onMounted)) {
      let ok: boolean | undefined;
      try {
        ok = await options.onMounted();
      } catch (e) {
        if (isError(e) || isPlainObject(e)) {
          options.onError?.(e as Error | FetchResponseError);
        }
        return;
      }
      if (!ok) {
        return;
      }
    }

    if (mountedGen === generation) {
      controller = new AbortController();
      await run(options.source(), controller.signal);
    }
  });

  onUnmounted(() => {
    generation += 1;
    controller?.abort();

    if (isFunction(options.onUnmounted)) {
      options.onUnmounted?.();
    }
  });

  const abort = () => {
    generation += 1;
    controller?.abort();
    controller = undefined;
    loading.value = false;
    result.value = undefined;
  };

  const reload = () => {
    void startGeneration(options.source());
  };

  const isCurrent = () => isCurrentFn();

  return { loading, result, currentSource, abort, reload, isCurrent };
}
