import { onMounted, onUnmounted, ref, watch, type Ref } from "vue";
import { getFileEncoding, getFileUrl } from "@/utils/utils.ts";
import { utf8Charset } from "@/utils/constants.ts";
import { isBlob, isFunction, isNil, isPromise } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import type {
  TextReadResult,
  TextResponseReader,
  TextSource,
} from "@/types/common.ts";
import type { UseTextContentLoaderOptions } from "@/types/options.ts";

export interface UseTextContentLoaderReturn {
  /** 解析后的文本内容，加载前为 `undefined` */
  content: Ref<string | undefined>;
  /** 是否正在加载 */
  loading: Ref<boolean>;
  /** 当前读取进度百分比（0~100），仅流式读取时更新 */
  currentProgress: Ref<number>;
}

/** 内置默认响应体读取：流式按块读取并累计进度，最终按编码解码为文本 */
const defaultReadResponseText: TextResponseReader = async (
  response,
  fileEncoding,
  helpers,
): Promise<TextReadResult> => {
  const reader = response.body?.getReader();
  if (isNil(reader)) {
    helpers.onError({ status: response.status, text: "无法读取响应内容" });
    return { text: "", aborted: true };
  }

  let contentLength: number | undefined;
  const contentLengthHeader = response.headers.get("Content-Length");
  if (isNotBlankString(contentLengthHeader)) {
    contentLength = parseInt(contentLengthHeader, 10);
  } else {
    contentLength = 0;
  }

  let receivedLength = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (isNil(value)) {
      continue;
    }

    chunks.push(value);
    receivedLength += value.length;
    helpers.onProgress?.(receivedLength, contentLength);
  }

  const chunksAll = new Uint8Array(receivedLength);
  let position = 0;
  for (const chunk of chunks) {
    chunksAll.set(chunk, position);
    position += chunk.length;
  }

  return { text: new TextDecoder(fileEncoding).decode(chunksAll) };
};

/**
 * 文本类预览（纯文本 / Markdown / JSON）共享的来源加载逻辑。
 *
 * 负责：Blob 直读、地址 fetch 与编码解码、自定义加载器、代际竞态守卫、
 * 在途请求中断，以及 `watch(source)` / `onMounted` / `onUnmounted` 生命周期。
 * 对外的事件回调通过选项注入，Hook 不直接依赖组件 `emits`。
 *
 * @param options 加载配置与事件回调
 * @returns 文本内容、加载态与进度状态
 */
export function useTextContentLoader(
  options: UseTextContentLoaderOptions,
): UseTextContentLoaderReturn {
  /** 解析后的文本内容，加载前为 `undefined` */
  const content = ref<string>();

  /** 是否正在加载 */
  const loading = ref<boolean>(false);

  /** 当前读取进度百分比（0~100） */
  const currentProgress = ref<number>(0);

  /** 加载代际序号：每次切换来源递增，在途旧代据此丢弃过期结果 */
  let generation = 0;

  /** 当前代际的 fetch 控制器，切换来源或卸载时中断旧请求 */
  let fetchController: AbortController | undefined;

  /** 读取并解析来源内容：Blob 直接读取，URL 按编码 fetch；失败时抛出交由外层捕获 */
  async function getContent(src: TextSource, signal?: AbortSignal) {
    loading.value = true;
    const gen = generation;

    /** 进度上报：先按总字节数刷新百分比，再透传给外部回调 */
    const handleProgress = (processedSize: number, totalSize: number) => {
      if (Number.isFinite(totalSize) && totalSize > 0) {
        const percentage = (processedSize / totalSize) * 100;
        currentProgress.value = Math.min(Math.floor(percentage), 100);
      }
      options.onProgress?.(processedSize, totalSize);
    };

    try {
      if (isBlob(src)) {
        let text: string;
        if (isFunction(options.contentLoader)) {
          const result = options.contentLoader(src, utf8Charset);
          text = (isPromise(result) ? await result : result) ?? "";
        } else {
          text = (await src.text()) ?? "";
        }

        if (gen !== generation) {
          return;
        }

        content.value = text;
        options.onReady();
        return;
      }

      const fileUrl: string | undefined = getFileUrl(src);
      if (isNil(fileUrl)) {
        options.onEmptySource();
        return;
      }

      const fileEncoding = getFileEncoding(src);

      if (isFunction(options.contentLoader)) {
        const result = options.contentLoader(fileUrl, fileEncoding);
        const text = (isPromise(result) ? await result : result) ?? "";

        if (gen !== generation) {
          return;
        }

        content.value = text;
        options.onReady();
      } else {
        const readResponseText =
          options.readResponseText ?? defaultReadResponseText;
        const response = await fetch(fileUrl, { redirect: "error", signal });

        if (response.ok) {
          const { text, aborted } = await readResponseText(
            response,
            fileEncoding,
            {
              onProgress: handleProgress,
              onError: options.onError,
            },
          );

          if (aborted || gen !== generation) {
            return;
          }

          content.value = text;
          options.onReady();
        } else if (gen === generation) {
          options.onError({
            status: response.status,
            text: await response.text(),
          });
        }
      }
    } catch (e) {
      if (gen === generation && !signal?.aborted) {
        options.onError(e);
      }
    } finally {
      loading.value = false;
    }
  }

  watch(
    () => options.source(),
    (newVal) => {
      generation += 1;
      content.value = "";

      fetchController?.abort();
      fetchController = new AbortController();

      getContent(newVal, fetchController.signal);
    },
    { deep: true },
  );

  onMounted(async () => {
    if (options.beforeMount) {
      const ok = await options.beforeMount();
      if (!ok) {
        return;
      }
    }

    fetchController = new AbortController();
    await getContent(options.source(), fetchController.signal);
  });

  onUnmounted(() => {
    generation += 1;
    fetchController?.abort();
  });

  return { content, loading, currentProgress };
}
