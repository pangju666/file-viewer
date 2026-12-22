import { onMounted, onUnmounted, ref, watch } from "vue";
import type { UseSourceLoaderReturn } from "@/types/common.ts";
import type { UseSourceLoaderOptions } from "@/types/options.ts";
import { isFunction } from "es-toolkit/predicate";

/**
 * 通用来源加载骨架：与具体内容类型（文本 / 二进制 / 文件树）无关。
 *
 * 负责代际竞态守卫（过期结果丢弃）、在途请求中断（`AbortController`）、
 * `watch(source)` / `onMounted` / `onUnmounted` 生命周期接线；
 * 实际读取与结果处理通过 `load` 回调注入，骨架不解析来源字段、不内置解码逻辑。
 *
 * @param options 来源 getter、加载回调与事件回调
 * @returns 加载态与中断方法
 */
export function useSourceLoader<S, T>(
  options: UseSourceLoaderOptions<S, T>,
): UseSourceLoaderReturn {
  const loading = ref<boolean>(false);

  let generation = 0;

  let controller: AbortController | undefined;

  let isCurrentFn: () => boolean = () => true;

  async function run(source: S, signal?: AbortSignal) {
    const gen = generation;
    /* 本代际校验闭包：固定绑定本次 `gen`，旧代异步回调据此判断是否已被新代取代 */
    const isCurrentGen = () => generation === gen;
    isCurrentFn = isCurrentGen;
    loading.value = true;

    if (options.isEmptySource?.(source)) {
      options.onEmptySource?.();
      loading.value = false;
      return;
    }

    try {
      const result = await options.load?.(source, signal, isCurrentGen);
      if (gen !== generation) {
        return;
      }
      options.onReady?.(result);
    } catch (e) {
      if (gen === generation && !signal?.aborted) {
        options.onError?.(e);
      }
    } finally {
      if (gen === generation) {
        loading.value = false;
      }
    }
  }

  watch(
    () => options.source(),
    async (newVal) => {
      generation += 1;
      controller?.abort();
      controller = new AbortController();
      /* 开始本代际加载前重置上一代遗留的业务状态（进度、文案、旧地址等） */
      await options.onReset?.();
      await run(newVal, controller.signal);
    },
    { deep: options.watchDeep ?? true },
  );

  onMounted(async () => {
    if (isFunction(options.beforeMount)) {
      const ok = await options.beforeMount();
      if (!ok) {
        return;
      }
    }

    controller = new AbortController();
    await run(options.source(), controller.signal);
  });

  onUnmounted(() => {
    generation += 1;
    controller?.abort();
  });

  const abort = () => {
    generation += 1;
    controller?.abort();
  };

  const isCurrent = () => isCurrentFn();

  return { loading, abort, isCurrent };
}
