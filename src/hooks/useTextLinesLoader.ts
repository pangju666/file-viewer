import { ref, type Ref } from "vue";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import {
  isArrayBuffer,
  isBlob,
  isFunction,
  isNil,
  isPlainObject,
  isString,
} from "es-toolkit/predicate";
import { isFiniteNumber, isNotBlankString } from "@pangju666/utils/predicate";
import type {
  FetchResponseError,
  ProgressCallback,
  TextSource,
  TextLinesProcessor,
} from "@/types/common.ts";
import {
  readBatchLinesFromResponse,
  readLinesFromResponse,
  readLinesFromStream,
  UTF_8_CHARSET,
  readBatchLinesFromStream,
} from "@pangju666/utils/dom";
import { getProgressPercentage, isEmptyTextSource } from "@/utils/utils.ts";

/** {@link useTextLinesLoader} 的配置项与事件回调。 */
export interface UseTextLinesLoaderOptions<
  T extends TextSource | Blob | string | ArrayBuffer,
> {
  /** 来源 getter，通常传入 `() => props.source`，在每次加载前取最新值 */
  source: () => T | string | Blob | ArrayBuffer;
  /**
   * 自定义行批处理器；读取来源并经 `onBatch` 按批推送行内容。
   * 缺省时使用内置读取逻辑。
   */
  processor?: TextLinesProcessor<T>;
  /**
   * 每批行数阈值。传入且大于 `1` 时，一批最多 `batchSize` 行（按批读取）；
   * 缺省或不大于 `1` 时每行单独成批（逐行读取）。
   */
  batchSize?: number;
  /**
   * 批次回调：每读到一批行触发一次，仅当前代际执行。
   *
   * @param batch 本批批次信息
   * @param batch.lines 本批行内容（不含换行符，空行同样计入）
   * @param batch.startLineIndex 本批首行行号（从 `0` 开始）
   * @param batch.totalLines 截至本批累计已读行数，最后一批即真实总行数
   * @param source 本次加载的来源，与进入加载流程时的来源一致
   * @param signal 本次加载对应的中止信号，批次读取流程可据此监听来源中断
   * @param isCurrent 判断当前代际是否仍有效的函数；旧代异步回调中据此丢弃过期写入
   */
  onBatch?: (
    batch: {
      lines: string[];
      startLineIndex: number;
      totalLines: number;
    },
    source: T | string | Blob | ArrayBuffer,
    signal: AbortSignal,
    isCurrent: () => boolean,
  ) => void;
  /**
   * 全部读取完成回调，仅当前代际触发一次。
   *
   * @param totalLines 本次读到的总行数
   * @param source 本次进入加载流程的来源
   * @param isCurrent 判断当前代际是否仍有效的函数；旧代异步回调中据此丢弃过期写入
   */
  onReady?: (
    totalLines: number,
    source: T | string | Blob | ArrayBuffer,
    isCurrent: () => boolean,
  ) => void;
  /** 加载出错回调，`error` 为错误对象或 `{ status, text }` 响应描述 */
  onError?: (error: Error | FetchResponseError) => void;
  /** 来源为空、未进入加载流程时触发的回调 */
  onEmptySource?: () => void;
  /** 重置回调：每次切换来源、主动 `reload` 前调用，用于清理上一代遗留的行数据
   *
   * @remarks 首次挂载不会触发，仅在来源发生变化或手动重载时触发。
   */
  onReset?: (source: T | string | Blob | ArrayBuffer) => void | Promise<void>;
  /** 读取进度回调（可获取总字节数时上报）；`processedSize` 为已读取字节数，`totalSize` 为总字节数 */
  onProgress?: ProgressCallback;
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
   * 来源 watch 是否深度监听，缺省 `true`。
   * 来源为对象时，其内部字段（如编码）原地变化保持深监听；传 `false` 按引用浅比较。
   */
  watchDeep?: boolean;
  /**
   * 是否识别双引号包裹：引号内的换行不作为行分隔（适用于 CSV 等场景），缺省 `true`。
   */
  respectQuotes?: boolean;
}

/** {@link useTextLinesLoader} 的返回状态：读取进度、加载态与骨架中断 / 重载方法。 */
export interface UseTextLinesLoaderReturn<
  T extends TextSource | Blob | string | ArrayBuffer,
> {
  /** 是否正在加载 */
  loading: Ref<boolean>;
  /** 当前读取进度百分比（0~100）；总字节数未知时不更新，原始进度通过 `onProgress` 上报 */
  currentProgress: Ref<number>;
  /** 最近一次读取完成的元信息：`totalLines` 为总行数；尚未成功或已复位时为 `undefined` */
  result: Ref<{ totalLines: number } | undefined>;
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
 * 文本按行 / 按批读取 Hook。
 *
 * 基于 {@link useSourceLoader} 骨架完成代际竞态守卫、在途请求中断与生命周期管理；
 * 支持本地 `Blob`、`ArrayBuffer`、资源地址字符串或文本来源对象（`TextSource`）。
 * 读取过程中按批经 {@link UseTextLinesLoaderOptions.onBatch} 回传行内容、起始行号与累计行数，
 * 全部读完后经 `onReady` 上报总行数。
 *
 * 与整段读取的 `useTextContentLoader` 不同，该 Hook 不保留完整文本；可经 `processor`
 * 自定义读取与分批逻辑，通过 `batchSize` 调整每批行数。
 *
 * @template T 来源类型
 * @param options 加载配置项与事件回调
 * @returns 读取进度、加载态与中断 / 重载方法
 */
export function useTextLinesLoader<
  T extends TextSource | Blob | string | ArrayBuffer,
>(options: UseTextLinesLoaderOptions<T>): UseTextLinesLoaderReturn<T> {
  const currentProgress = ref<number>(0);

  const handleProgress = (processedSize: number, totalSize: number) => {
    const percentage = getProgressPercentage(processedSize, totalSize);
    if (!Number.isNaN(percentage)) {
      currentProgress.value = percentage;
    }

    options.onProgress?.(processedSize, totalSize);
  };

  let activeStream: ReadableStream<ArrayBuffer | Uint8Array> | undefined;
  const cancelActiveStream = () => {
    if (activeStream) {
      void activeStream.cancel().catch(() => undefined);
      activeStream = undefined;
    }
  };

  const useBatch = isFiniteNumber(options.batchSize) && options.batchSize > 1;
  const batchSize = options.batchSize;

  const {
    loading,
    result,
    currentSource,
    abort,
    reload,
    isCurrent,
    isMounted,
  } = useSourceLoader<T | string | Blob | ArrayBuffer, { totalLines: number }>({
    source: options.source,
    watchDeep: options.watchDeep,
    isEmptySource: isEmptyTextSource,
    onEmptySource: options.onEmptySource,
    onReset: async (src) => {
      cancelActiveStream();
      currentProgress.value = 0;
      await options.onReset?.(src);
    },
    onMounted: options.onMounted,
    onUnmounted: () => {
      cancelActiveStream();
      options.onUnmounted?.();
    },
    load: async (
      source,
      signal,
      isCurrent,
    ): Promise<{ totalLines: number }> => {
      let lineIndex = 0;

      const emitBatch = (lines: string[]) => {
        if (!isCurrent() || lines.length === 0) {
          return;
        }
        const startLineIndex = lineIndex;
        lineIndex += lines.length;
        options.onBatch?.(
          {
            lines,
            startLineIndex,
            totalLines: lineIndex,
          },
          source,
          signal,
          isCurrent,
        );
      };

      const emitAllBatches = (lines: string[]) => {
        if (useBatch && isFiniteNumber(batchSize) && batchSize > 1) {
          const size = batchSize;
          for (let i = 0; i < lines.length; i += size) {
            emitBatch(lines.slice(i, i + size));
          }
        } else {
          for (const line of lines) {
            emitBatch([line]);
          }
        }
      };

      let encoding: string = UTF_8_CHARSET;
      if (
        isPlainObject(source) &&
        "fileEncoding" in source &&
        isNotBlankString(source?.fileEncoding)
      ) {
        encoding = source.fileEncoding;
      }

      signal.addEventListener("abort", cancelActiveStream);

      if (isFunction(options.processor)) {
        await options.processor(
          source,
          {
            fileEncoding: encoding,
            batchSize: options.batchSize ?? 1,
            respectQuotes: options.respectQuotes ?? true,
          },
          emitBatch,
          handleProgress,
          signal,
        );
        return { totalLines: lineIndex };
      }

      if (isArrayBuffer(source)) {
        emitAllBatches(
          splitBufferLines(source, encoding, options.respectQuotes),
        );
        return { totalLines: lineIndex };
      }

      if (isBlob(source)) {
        await readFromBlob(source, encoding, emitBatch, {
          useBatch,
          batchSize,
          onProgress: handleProgress,
          respectQuotes: options.respectQuotes,
          registerStream: (stream) => {
            activeStream = stream;
          },
        });
        return { totalLines: lineIndex };
      }

      if (isString(source)) {
        await readFromUrl(source, encoding, emitBatch, signal, {
          useBatch,
          batchSize,
          respectQuotes: options.respectQuotes,
          onProgress: handleProgress,
          registerStream: (stream) => {
            activeStream = stream;
          },
        });
        return { totalLines: lineIndex };
      }

      if (isPlainObject(source)) {
        if (isNotBlankString(source.content)) {
          emitAllBatches(splitTextLines(source.content, options.respectQuotes));
          return { totalLines: lineIndex };
        }

        const content = source.source;
        if (isNil(content)) {
          throw new Error("无效的文本来源：source 与 content 均未提供");
        } else if (isArrayBuffer(content)) {
          emitAllBatches(
            splitBufferLines(content, encoding, options.respectQuotes),
          );
          return { totalLines: lineIndex };
        } else if (isBlob(content)) {
          await readFromBlob(content, encoding, emitBatch, {
            useBatch,
            batchSize,
            respectQuotes: options.respectQuotes,
            onProgress: handleProgress,
            registerStream: (stream) => {
              activeStream = stream;
            },
          });
          return { totalLines: lineIndex };
        } else if (isString(content)) {
          await readFromUrl(content, encoding, emitBatch, signal, {
            useBatch,
            batchSize,
            respectQuotes: options.respectQuotes,
            onProgress: handleProgress,
            registerStream: (stream) => {
              activeStream = stream;
            },
          });
          return { totalLines: lineIndex };
        }
      }

      return Promise.reject();
    },
    onReady: (meta, source, isCurrent) => {
      options.onReady?.(meta.totalLines, source, isCurrent);
    },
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

function splitTextLines(text: string, respectQuotes?: boolean): string[] {
  const normalized = text.replace(/\r\n|\r/g, "\n");
  const shouldRespectQuotes = respectQuotes ?? true;

  if (!shouldRespectQuotes) {
    const lines = normalized.split("\n");
    if (normalized.endsWith("\n")) {
      lines.pop();
    }
    return lines;
  }

  const lines: string[] = [];
  let currentLine = "";
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    if (char === '"') {
      inQuotes = !inQuotes;
      currentLine += char;
    } else if (char === "\n" && !inQuotes) {
      lines.push(currentLine);
      currentLine = "";
    } else {
      currentLine += char;
    }
  }
  lines.push(currentLine);

  if (normalized.endsWith("\n")) {
    lines.pop();
  }
  return lines;
}

function splitBufferLines(
  buffer: ArrayBuffer,
  encoding: string,
  respectQuotes?: boolean,
): string[] {
  return splitTextLines(
    new TextDecoder(encoding).decode(buffer),
    respectQuotes,
  );
}

async function readFromUrl(
  url: string,
  encoding: string,
  emitBatch: (lines: string[]) => void,
  signal: AbortSignal,
  options: {
    useBatch: boolean;
    batchSize?: number;
    respectQuotes?: boolean;
    onProgress: ProgressCallback;
    registerStream: (stream: ReadableStream<Uint8Array>) => void;
  },
): Promise<void> {
  const response = await fetch(url, {
    redirect: "error",
    signal,
  });

  if (!response.ok) {
    throw { status: response.status, text: await response.text() };
  }
  if (isNil(response.body)) {
    throw {
      status: response.status,
      text: "无法读取响应内容",
    };
  }

  options.registerStream(response.body);

  if (options.useBatch) {
    await readBatchLinesFromResponse(response, emitBatch, {
      encoding,
      batchSize: options.batchSize,
      onProgress: options.onProgress,
      respectQuotes: options.respectQuotes,
    });
  } else {
    await readLinesFromResponse(response, (line) => emitBatch([line]), {
      encoding,
      onProgress: options.onProgress,
      respectQuotes: options.respectQuotes,
    });
  }
}

async function readFromBlob(
  blob: Blob,
  encoding: string,
  emitBatch: (lines: string[]) => void,
  options: {
    useBatch: boolean;
    batchSize?: number;
    respectQuotes?: boolean;
    onProgress: ProgressCallback;
    registerStream: (stream: ReadableStream<Uint8Array>) => void;
  },
): Promise<void> {
  const stream = blob.stream();

  options.registerStream(stream);

  if (options.useBatch) {
    await readBatchLinesFromStream(stream, emitBatch, {
      encoding,
      batchSize: options.batchSize,
      onProgress: options.onProgress,
      totalSize: blob.size,
      respectQuotes: options.respectQuotes,
    });
  } else {
    await readLinesFromStream(stream, (line) => emitBatch([line]), {
      encoding,
      onProgress: options.onProgress,
      totalSize: blob.size,
      respectQuotes: options.respectQuotes,
    });
  }
}
