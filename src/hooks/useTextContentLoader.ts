import { ref, type Ref } from "vue";
import { useSourceLoader } from "@/hooks/useSourceLoader.ts";
import { readResponseBytesWithProgress } from "@/utils/utils.ts";
import { utf8Charset } from "@/utils/constants.ts";
import { isBlob, isFunction, isNil, isPromise } from "es-toolkit/predicate";
import type {
  TextReadResult,
  TextResponseReader,
  TextSource,
} from "@/types/common.ts";
import type { UseTextContentLoaderOptions } from "@/types/options.ts";
import { isNotBlankString } from "@pangju666/utils/predicate";

/** {@link useTextContentLoader} 的返回状态：解析结果、加载态与读取进度。 */
export interface UseTextContentLoaderReturn {
  /** 解析后的文本内容，加载前为 `undefined` */
  content: Ref<string | undefined>;
  /** 是否正在加载 */
  loading: Ref<boolean>;
  /** 当前读取进度百分比（0~100），仅流式读取时更新 */
  currentProgress: Ref<number>;
}

/* 内置默认响应体读取：流式按块读取并累计进度，最终按编码解码为文本 */
const defaultReadResponseText: TextResponseReader = async (
  response,
  fileEncoding,
  helpers,
): Promise<TextReadResult> => {
  const bytes = await readResponseBytesWithProgress(
    response,
    helpers.onProgress,
  );
  if (isNil(bytes)) {
    helpers.onError({ status: response.status, text: "无法读取响应内容" });
    return { text: "", aborted: true };
  }
  return { text: new TextDecoder(fileEncoding).decode(bytes) };
};

/**
 * 文本类预览（纯文本 / Markdown / JSON）共享的来源加载逻辑。
 *
 * 代际竞态守卫、在途请求中断与生命周期接线由底层骨架 {@link useSourceLoader} 接管；
 * 本 hook 只负责：Blob 直读、地址 fetch 与编码解码、自定义加载器、进度上报，
 * 以及空源 / 读取中止等文本专有分支。对外事件回调通过选项注入，Hook 不直接依赖组件 `emits`。
 *
 * @param options 加载配置与事件回调
 * @returns 文本内容、加载态与进度状态
 */
export function useTextContentLoader(
  options: UseTextContentLoaderOptions,
): UseTextContentLoaderReturn {
  /* 解析后的文本内容，加载前为 `undefined` */
  const content = ref<string>();

  /* 当前读取进度百分比（0~100） */
  const currentProgress = ref<number>(0);

  /* 进度上报：先按总字节数刷新百分比，再透传给外部回调 */
  const handleProgress = (processedSize: number, totalSize: number) => {
    if (Number.isFinite(totalSize) && totalSize > 0) {
      const percentage = (processedSize / totalSize) * 100;
      currentProgress.value = Math.min(Math.floor(percentage), 100);
    }
    options.onProgress?.(processedSize, totalSize);
  };

  const { loading } = useSourceLoader<TextSource, TextReadResult>({
    source: options.source,
    // Blob 直读不存在地址；其余来源在无有效地址时判定为空源
    isEmptySource: (src) => !isBlob(src?.file) && !isNotBlankString(src?.file),
    onEmptySource: () => {
      options.onEmptySource?.();
    },
    onReset: () => {
      content.value = "";
      currentProgress.value = 0;
      options.onReset?.();
    },
    beforeMount: options.beforeMount,
    load: async (src, signal) => {
      if (isBlob(src?.file)) {
        let text: string;
        if (isFunction(options.contentLoader)) {
          const result = options.contentLoader(
            src?.file,
            isNotBlankString(src?.fileEncoding)
              ? src.fileEncoding
              : utf8Charset,
            handleProgress,
          );
          text = (isPromise(result) ? await result : result) ?? "";
        } else {
          if (
            isNotBlankString(src?.fileEncoding) &&
            src.fileEncoding !== utf8Charset
          ) {
            text = new TextDecoder(src?.fileEncoding).decode(
              await src?.file.arrayBuffer(),
            );
          } else {
            text = (await src?.file.text()) ?? "";
          }
        }
        return { text, aborted: false };
      } else if (isNotBlankString(src?.file)) {
        const fileEncoding = isNotBlankString(src?.fileEncoding)
          ? src.fileEncoding
          : utf8Charset;

        if (isFunction(options.contentLoader)) {
          const result = options.contentLoader(
            src?.file,
            fileEncoding,
            handleProgress,
          );
          const text = (isPromise(result) ? await result : result) ?? "";
          return { text, aborted: false };
        }

        const readResponseText =
          options.readResponseText ?? defaultReadResponseText;
        const response = await fetch(src?.file, { redirect: "error", signal });

        if (!response.ok) {
          throw { status: response.status, text: await response.text() };
        }

        return readResponseText(response, fileEncoding, {
          onProgress: handleProgress,
          onError: options.onError,
        });
      } else {
        throw new Error("文件地址为空");
      }
    },
    onReady: (result) => {
      // 读取策略主动中止：不写内容、不触发就绪事件
      if (result.aborted) {
        return;
      }
      content.value = result.text;
      options.onReady?.();
    },
    onError: (error) => options.onError?.(error),
  });

  return { content, loading, currentProgress };
}
