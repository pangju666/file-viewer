<script lang="ts" setup>
import type { TextViewerProps } from "@/types/options.ts";
import type { FetchResponseError, TextViewerSource } from "@/types/common.ts";
import {
  NProgress,
  NCode,
  NScrollbar,
  NTooltip,
  NIcon,
  NFloatButton,
} from "naive-ui";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { ref } from "vue";
import {
  isFile,
  isFunction,
  isNil,
  isNotNil,
  isPlainObject,
  isString,
} from "es-toolkit/predicate";
import "@/assets/css/pangju.css";
import type { HLJSApi } from "highlight.js";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { CopyOutline } from "@vicons/ionicons5";
import { copyToClipboard } from "@pangju666/utils/dom";
import { getExtensionSync } from "@pangju666/utils/file";
import { message } from "@/utils/constants.ts";

const props = withDefaults(defineProps<TextViewerProps>(), {
  showProgressBar: true,
  progressBarHeight: undefined,
  contentLoader: undefined,
  showLineNumbers: true,
  trim: true,
  hljsMode: "all",
  showCopy: true,
  copyIcon: CopyOutline,
  onCopySuccess: undefined,
  copyButtonRight: 16,
  copyButtonTop: 16,
  copyButtonBottom: undefined,
  copyButtonLeft: undefined,
  autoDetectLanguage: true,
});

const emits = defineEmits<{
  /** 文本预览就绪 */
  (e: "ready"): void;
  /** 文本加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error: Error | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /** 读取进度，`processedSize`/`totalSize` 为已读取与总大小（字节） */
  (e: "progress", processedSize: number, totalSize: number): void;
  /** 依赖模块加载失败，`moduleName` 为模块标识，`error` 为加载错误 */
  (e: "module-load-failed", moduleName: string, error?: unknown): void;
}>();

const { result, loading, currentProgress, isCurrent } =
  useTextContentLoader<TextViewerSource>({
    source: () => props.source,
    contentLoader: props.contentLoader,
    onMounted: async () => {
      try {
        if (props.hljsMode === "register") {
          hljs = (await import("highlight.js/lib/core")).default;
        } else {
          hljs = (await import("highlight.js")).default;
        }

        if (props.autoDetectLanguage) {
          hljs.listLanguages().forEach((languageName) => {
            const language = (hljs as HLJSApi).getLanguage(languageName);
            for (const alias of language?.aliases ?? []) {
              extensionLanguageMap.set(alias, languageName);
            }
          });
        }
      } catch (e) {
        emits("module-load-failed", "highlight.js", e);
      }
      return true;
    },
    onReady: (_result, source, isCurrent) => {
      if (isCurrent()) {
        if (isPlainObject(source)) {
          let sourceLanguage: string | undefined;
          if ("language" in source && isNotBlankString(source?.language)) {
            sourceLanguage = source?.language;
          }

          if (isNil(sourceLanguage) && props.autoDetectLanguage) {
            let extension;
            if ("extension" in source) {
              extension = source.extension;
            }
            if (!isNotBlankString(extension) && "source" in source) {
              if (isString(source?.source)) {
                extension = getExtensionSync(source?.source);
              } else if (isFile(source?.source)) {
                extension = getExtensionSync(source?.source.name);
              }
            }
            sourceLanguage = extensionLanguageMap.get(extension);
          }

          language.value = sourceLanguage;
        } else if (props.autoDetectLanguage) {
          if (isString(source)) {
            language.value = extensionLanguageMap.get(getExtensionSync(source));
          } else if (isFile(source)) {
            language.value = extensionLanguageMap.get(
              getExtensionSync((source as File).name),
            );
          }
        }

        isReady.value = true;
        emits("ready");
      }
    },
    onReset: () => {
      isReady.value = false;
      language.value = undefined;
      progressStatus.value = "default";
    },
    onError: (error) => {
      if (isCurrent()) {
        progressStatus.value = "error";
        emits("error", error);
      }
    },
    onEmptySource: () => {
      if (isCurrent()) {
        emits("empty-source");
      }
    },
    onProgress: (processedSize, totalSize) => {
      if (isCurrent()) {
        emits("progress", processedSize, totalSize);
      }
    },
  });

let hljs: HLJSApi | undefined;

let isReady = ref<boolean>(false);

const progressStatus = ref<
  "default" | "success" | "error" | "warning" | "info"
>("default");

const extensionLanguageMap = new Map();

const language = ref<string | undefined>();

async function handleCopyButtonClick() {
  if (isNotNil(result.value)) {
    if (await copyToClipboard(result.value)) {
      if (isFunction(props.onCopySuccess)) {
        props.onCopySuccess();
      } else {
        message.success("复制成功");
      }
    }
  }
}
</script>

<template>
  <div class="text-viewer">
    <n-progress
      v-if="showProgressBar"
      v-show="loading"
      class="pangju-progress-bar"
      type="line"
      :percentage="currentProgress"
      indicator-placement="inside"
      :height="progressBarHeight"
      :processing="progressStatus === 'default'"
      :status="progressStatus"
    >
    </n-progress>
    <n-float-button
      v-if="showCopy"
      position="absolute"
      :right="copyButtonRight"
      :top="copyButtonTop"
      :bottom="copyButtonBottom"
      :left="copyButtonLeft"
      style="z-index: 9998"
      @click="handleCopyButtonClick"
    >
      <n-tooltip trigger="hover">
        <template #trigger>
          <n-icon :component="copyIcon" />
        </template>
        复制
      </n-tooltip>
    </n-float-button>
    <n-scrollbar class="pangju-wh-100" x-scrollable>
      <n-code
        v-if="isReady && isNotNil(language)"
        :code="result"
        :hljs="hljs"
        :show-line-numbers="showLineNumbers"
        :trim="trim"
        :language="language"
      >
      </n-code>
      <pre v-else-if="isReady && isNil(language)" class="plain-text">
        {{ result }}
      </pre>
    </n-scrollbar>
  </div>
</template>

<style scoped lang="less">
.plain-text {
  padding: 8px;
  white-space: pre-wrap;
  overflow-wrap: break-word;
}
</style>
