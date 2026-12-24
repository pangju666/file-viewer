import { ref, type Ref } from "vue";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import type { UseSourceLoaderStatus } from "@/hooks/useSourceLoader.ts";
import { readResponseBytesWithProgress } from "@/utils/utils.ts";
import { utf8Charset } from "@/utils/constants.ts";
import { isBlob, isFunction, isNil, isPlainObject } from "es-toolkit/predicate";
import type {
  FetchResponseError,
  ProgressCallback,
  TextContentLoader,
  TextSource,
} from "@/types/common.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";

/** {@link useTextContentLoader} 的配置与事件回调。 */
export interface UseTextContentLoaderOptions {
  /** 来源 getter（通常传 `() => props.source`） */
  source: () => TextSource | string | Blob;
  /** 自定义内容加载器，缺省走内置读取逻辑 */
  contentLoader?: TextContentLoader;
  /** 预览就绪回调 */
  onReady?: () => void | Promise<void>;
  /** 加载出错回调，`error` 为错误对象或 `{ status, text }` 响应描述 */
  onError?: (error?: unknown | FetchResponseError) => void;
  /** 来源为空、未进入加载流程回调 */
  onEmptySource?: () => void;
  /** 重置回调：每次切换来源、主动 `reload` 前调用，用于清理上一代遗留的内容与进度；首次挂载不触发，支持同步或异步实现 */
  onReset?: (source: TextSource | string | Blob) => void | Promise<void>;
  /** 读取进度回调（分块读取时上报） */
  onProgress?: (processedSize: number, totalSize: number) => void;
  /**
   * 挂载后、首次内容加载前的前置准备（如动态加载预览依赖模块）；
   * 返回 `false` 中止本次内容加载，抛错时走 `onError` 并中止加载。缺省时不做前置准备。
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

/** {@link useTextContentLoader} 的返回状态：文本内容、加载态、阶段状态、读取结果与骨架中断 / 重载方法。 */
export interface UseTextContentLoaderReturn {
  /** 是否正在加载 */
  loading: Ref<boolean>;
  /** 当前读取进度百分比（0~100），分块读取时更新 */
  currentProgress: Ref<number>;
  /** 当前加载阶段状态；旧代际的结果不会覆盖当前状态 */
  status: Ref<UseSourceLoaderStatus>;
  /** 最近一次成功读取的文本结果；尚未成功或已复位时为 `undefined` */
  result: Ref<string | undefined>;
  /** 最近一次进入加载流程的来源（含空源） */
  currentSource: Ref<TextSource | string | Blob | undefined>;
  /** 中断当前在途请求并使在途结果失效，同时复位加载态 */
  abort: () => void;
  /** 以当前来源重新发起一次加载（复用 `source` getter 的最新值） */
  reload: () => void;
  /** 判断当前代际是否仍有效；旧代在异步回调中据此丢弃过期写入 */
  isCurrent: () => boolean;
}

/**
 * 文本类预览的来源加载 Hook。
 *
 * 基于 {@link useSourceLoader} 骨架完成代际竞态守卫、在途请求中断与生命周期管理；
 * 支持本地 `Blob`、资源地址字符串或文本来源对象（`TextSource`）读取，按指定编码解码为文本并上报读取进度。
 * 自定义加载器 `contentLoader` 与各事件回调均经选项注入，回调仍在当前代际内执行。
 *
 * @param options 加载配置与事件回调
 * @returns 文本内容、加载态、阶段状态与读取结果
 */
export function useTextContentLoader(
  options: UseTextContentLoaderOptions,
): UseTextContentLoaderReturn {
  const content = ref<string>();

  const currentProgress = ref<number>(0);

  const handleProgress = (processedSize: number, totalSize: number) => {
    if (Number.isFinite(totalSize) && totalSize > 0) {
      const percentage = (processedSize / totalSize) * 100;
      currentProgress.value = Math.min(Math.floor(percentage), 100);
    }
    options.onProgress?.(processedSize, totalSize);
  };

  const { loading, status, result, currentSource, abort, reload, isCurrent } =
    useSourceLoader<TextSource | Blob | string, string>({
      source: options.source,
      watchDeep: options.watchDeep,
      isEmptySource: (src) => {
        if (isBlob(src)) {
          return false;
        } else if (isPlainObject(src)) {
          return !isBlob(src?.file) && !isNotBlankString(src?.file);
        }
        return !isNotBlankString(src);
      },
      onEmptySource: options.onEmptySource,
      onReset: async (src) => {
        content.value = undefined;
        currentProgress.value = 0;
        await options.onReset?.(src);
      },
      onMounted: options.onMounted,
      onUnmounted: options.onUnmounted,
      load: async (src, signal): Promise<string> => {
        if (isBlob(src)) {
          return await readTextFromBlob(
            src,
            utf8Charset,
            handleProgress,
            options,
            signal,
          );
        } else if (isPlainObject(src)) {
          if (isBlob(src?.file)) {
            return await readTextFromBlob(
              src?.file,
              isNotBlankString(src?.fileEncoding)
                ? src?.fileEncoding
                : utf8Charset,
              handleProgress,
              options,
              signal,
            );
          } else if (isNotBlankString(src?.file)) {
            return await readTextFromUrl(
              src?.file,
              isNotBlankString(src?.fileEncoding)
                ? src?.fileEncoding
                : utf8Charset,
              handleProgress,
              options,
              signal,
            );
          }
        } else if (isNotBlankString(src)) {
          return await readTextFromUrl(
            src,
            utf8Charset,
            handleProgress,
            options,
            signal,
          );
        }

        throw new Error("不支持的来源类型");
      },
      onReady: options.onReady,
      onError: options.onError,
    });

  return {
    loading,
    currentProgress,
    status,
    result,
    currentSource,
    abort,
    reload,
    isCurrent,
  };
}

async function readTextFromBlob(
  blob: Blob,
  fileEncoding: string,
  onProgress: ProgressCallback,
  options: UseTextContentLoaderOptions,
  signal?: AbortSignal,
): Promise<string> {
  if (isFunction(options.contentLoader)) {
    const loaderResult = await options.contentLoader(
      blob,
      fileEncoding,
      onProgress,
      signal,
    );
    if (isNil(loaderResult)) {
      throw new Error("内容加载器未返回有效的文本内容");
    }
    return loaderResult;
  } else {
    if (fileEncoding !== utf8Charset) {
      return new TextDecoder(fileEncoding).decode(await blob.arrayBuffer());
    } else {
      return await blob.text();
    }
  }
}

async function readTextFromUrl(
  url: string,
  fileEncoding: string,
  onProgress: ProgressCallback,
  options: UseTextContentLoaderOptions,
  signal?: AbortSignal,
): Promise<string> {
  if (isFunction(options.contentLoader)) {
    const loaderResult = await options.contentLoader(
      url,
      fileEncoding,
      onProgress,
      signal,
    );
    if (isNil(loaderResult)) {
      throw new Error("内容加载器未返回有效的文本内容");
    }
    return loaderResult ?? "";
  } else {
    const response = await fetch(url, {
      redirect: "error",
      signal,
    });

    if (!response.ok) {
      throw { status: response.status, text: await response.text() };
    }

    const bytes = await readResponseBytesWithProgress(response, onProgress);
    if (isNil(bytes)) {
      throw {
        status: response.status,
        text: "无法读取响应内容",
      };
    }
    return new TextDecoder(fileEncoding).decode(bytes);
  }
}
