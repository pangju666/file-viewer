import { ref, type Ref } from "vue";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import { UTF_8_CHARSET } from "@/utils/constants.ts";
import {
  isArrayBuffer,
  isBlob,
  isFunction,
  isNil,
  isPlainObject,
  isString,
} from "es-toolkit/predicate";
import type {
  FetchResponseError,
  ProgressCallback,
  TextContentLoader,
  TextContentSource,
} from "@/types/common.ts";
import { isFiniteNumber, isNotBlankString } from "@pangju666/utils/predicate";
import { readResponseBytes } from "@pangju666/utils/dom";

/** {@link useTextContentLoader} 的配置与事件回调。 */
export interface UseTextContentLoaderOptions<
  T extends TextContentSource | string | Blob | ArrayBuffer,
> {
  /** 来源 getter（通常传 `() => props.source`） */
  source: () => T | string | Blob | ArrayBuffer;
  /** 自定义内容加载器，缺省走内置读取逻辑 */
  contentLoader?: TextContentLoader<T>;
  /** 内容就绪回调，入参为本次读取到的文本：裸字符串，或对象来源的 `{ source, content }` 包装；仅当前代际触发 */
  onReady?: (
    result: { source: T; content: string } | string,
  ) => void | Promise<void>;
  /** 加载出错回调，`error` 为错误对象或 `{ status, text }` 响应描述 */
  onError?: (error: Error | FetchResponseError) => void;
  /** 来源为空、未进入加载流程回调 */
  onEmptySource?: () => void;
  /** 重置回调：每次切换来源、主动 `reload` 前调用，用于清理上一代遗留的内容与进度；首次挂载不触发，支持同步或异步实现 */
  onReset?: (source: T | string | Blob | ArrayBuffer) => void | Promise<void>;
  /** 读取进度回调（分块读取时上报）；`totalSize` 为总字节数，未知时为 `NaN` */
  onProgress?: (processedSize: number, totalSize: number) => void;
  /**
   * 挂载后、首次内容加载前的前置准备（如动态加载依赖模块）；
   * 返回 `false` 中止本次内容加载，抛错时走 `onError` 并中止加载。缺省时不做前置准备。
   *
   * 前置准备完成前，来源变化触发的新代际会挂起等待；完成后仅对最新代际继续加载，
   * 等待期间被取代的旧代际不会进入加载流程。
   */
  onMounted?: () => Promise<boolean>;
  /** 卸载回调：在骨架中断在途请求之后调用，用于清理接入方持有的资源 */
  onUnmounted?: () => void;
  /**
   * 来源 watch 是否深度监听；缺省 `true`。
   * 来源为对象时，其内部字段（如编码）原地变化保持深监听，传 `false` 按引用浅比较。
   */
  watchDeep?: boolean;
}

/** {@link useTextContentLoader} 的返回状态：读取结果、加载态与骨架中断 / 重载方法。 */
export interface UseTextContentLoaderReturn<
  T extends TextContentSource | string | Blob | ArrayBuffer,
> {
  /** 是否正在加载 */
  loading: Ref<boolean>;
  /** 当前读取进度百分比（0~100）；总字节数未知时不更新，原始进度通过 `onProgress` 上报 */
  currentProgress: Ref<number>;
  /** 最近一次成功读取的文本结果：裸字符串，或对象来源的 `{ source, content }` 包装；尚未成功或已复位时为 `undefined` */
  result: Ref<{ source: T; content: string } | string | undefined>;
  /** 最近一次进入加载流程的来源（含空源） */
  currentSource: Ref<T | string | Blob | ArrayBuffer | undefined>;
  /** 中断当前在途请求并使在途结果失效，同时复位加载态 */
  abort: () => void;
  /** 以当前来源重新发起一次加载（复用 `source` getter 的最新值） */
  reload: () => void;
  /** 判断当前代际是否仍有效；旧代在异步回调中据此丢弃过期写入 */
  isCurrent: () => boolean;
  /** 前置准备（`onMounted` 回调）是否已完成 */
  isMounted: () => boolean;
}

/**
 * 文本内容的来源加载 Hook。
 *
 * 基于 {@link useSourceLoader} 骨架完成代际竞态守卫、在途请求中断与生命周期管理；
 * 支持本地 `Blob`、`ArrayBuffer`、资源地址字符串或文本来源对象（`TextContentSource`）：
 * 对象来源既可读取 `source` 本体并按指定编码解码，也可直接使用内联 `content` 文本，并上报读取进度。
 * 自定义加载器 `contentLoader` 与各事件回调均经选项注入，回调仍在当前代际内执行。
 *
 * @param options 加载配置与事件回调
 * @returns 读取结果、加载态与中断 / 重载方法
 */
export function useTextContentLoader<
  T extends TextContentSource | Blob | ArrayBuffer | string,
>(options: UseTextContentLoaderOptions<T>): UseTextContentLoaderReturn<T> {
  const currentProgress = ref<number>(0);

  const handleProgress = (processedSize: number, totalSize: number) => {
    if (isFiniteNumber(totalSize)) {
      const percentage = (processedSize / totalSize) * 100;
      currentProgress.value = Math.min(Math.floor(percentage), 100);
    }
    options.onProgress?.(processedSize, totalSize);
  };

  const {
    loading,
    result,
    currentSource,
    abort,
    reload,
    isCurrent,
    isMounted,
  } = useSourceLoader<
    T | string | Blob | ArrayBuffer,
    { source: T; content: string } | string
  >({
    source: options.source,
    watchDeep: options.watchDeep,
    isEmptySource: (src) => {
      if (isBlob(src) || isArrayBuffer(src)) {
        return false;
      }
      if (isPlainObject(src)) {
        const hasSource =
          isBlob(src.source) ||
          isArrayBuffer(src.source) ||
          isNotBlankString(src.source);
        const hasContent = isNotBlankString(src.content);
        return !hasSource && !hasContent;
      }
      return !isNotBlankString(src);
    },
    onEmptySource: options.onEmptySource,
    onReset: async (src) => {
      currentProgress.value = 0;
      await options.onReset?.(src);
    },
    onMounted: options.onMounted,
    onUnmounted: options.onUnmounted,
    load: async (
      source,
      signal,
    ): Promise<{ source: T; content: string } | string> => {
      if (
        isFunction(options.contentLoader) &&
        (isBlob(source) || isArrayBuffer(source) || isString(source))
      ) {
        const loaderResult = await options.contentLoader(
          source,
          UTF_8_CHARSET,
          handleProgress,
          signal,
        );
        if (isNil(loaderResult)) {
          throw new Error("内容加载器未返回有效的文本内容");
        }
        return loaderResult;
      } else if (isBlob(source)) {
        return await readFromBlob(source, UTF_8_CHARSET);
      } else if (isArrayBuffer(source)) {
        return readFromArrayBuffer(source, UTF_8_CHARSET);
      } else if (isString(source)) {
        return await readFromUrl(source, UTF_8_CHARSET, handleProgress, signal);
      } else if (isPlainObject(source)) {
        const fileEncoding = isNotBlankString(source?.fileEncoding)
          ? source?.fileEncoding
          : UTF_8_CHARSET;

        if (isFunction(options.contentLoader)) {
          const loaderResult = await options.contentLoader(
            source,
            fileEncoding,
            handleProgress,
            signal,
          );
          if (isNil(loaderResult)) {
            throw new Error("内容加载器未返回有效的文本内容");
          }
          return loaderResult;
        }

        if (isNotBlankString(source.content)) {
          return source.content;
        }

        if (isNil(source.source)) {
          throw new Error("无效的文本来源：source 与 content 均未提供");
        } else if (isBlob(source?.source)) {
          return {
            source: source,
            content: await readFromBlob(source?.source, fileEncoding),
          };
        } else if (isArrayBuffer(source?.source)) {
          return {
            source: source,
            content: readFromArrayBuffer(source?.source, fileEncoding),
          };
        } else if (isString(source?.source)) {
          return {
            source: source,
            content: await readFromUrl(
              source?.source,
              fileEncoding,
              handleProgress,
              signal,
            ),
          };
        }
      }

      return Promise.reject();
    },
    onReady: options.onReady,
    onError: options.onError,
  });

  return {
    loading,
    currentProgress,
    result,
    currentSource,
    abort,
    reload,
    isCurrent,
    isMounted,
  };
}

function readFromArrayBuffer(
  buffer: ArrayBuffer,
  fileEncoding: string,
): string {
  return new TextDecoder(fileEncoding).decode(buffer);
}

async function readFromBlob(blob: Blob, fileEncoding: string): Promise<string> {
  if (fileEncoding !== UTF_8_CHARSET) {
    return new TextDecoder(fileEncoding).decode(await blob.arrayBuffer());
  } else {
    return await blob.text();
  }
}

async function readFromUrl(
  url: string,
  fileEncoding: string,
  onProgress: ProgressCallback,
  signal: AbortSignal,
): Promise<string> {
  const response = await fetch(url, {
    redirect: "error",
    signal,
  });

  if (!response.ok) {
    throw { status: response.status, text: await response.text() };
  }

  const bytes = await readResponseBytes(response, onProgress);
  if (isNil(bytes)) {
    throw {
      status: response.status,
      text: "无法读取响应内容",
    };
  }
  return new TextDecoder(fileEncoding).decode(bytes);
}
