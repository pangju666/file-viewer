<script lang="ts" setup>
import { h, ref, type VNode } from "vue";
import type { JsonViewerProps } from "@/types/options.ts";
import type { FetchResponseError, JsonTreeOption } from "@/types/common.ts";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import {
  NSpin,
  NScrollbar,
  NTree,
  NIcon,
  NFloatButton,
  NTooltip,
  type TreeOption,
  NEllipsis,
} from "naive-ui";
import JSON5 from "json5";
import "@/assets/css/pangju.css";
import { CopyOutline } from "@vicons/ionicons5";
import { isFiniteNumber } from "@pangju666/utils/predicate";
import { isFunction, isNil, isNotNil, isPrimitive } from "es-toolkit/predicate";
import { nanoid } from "nanoid";
import { copyToClipboard } from "@pangju666/utils/dom";
import { message } from "@/utils/constants.ts";

const props = withDefaults(defineProps<JsonViewerProps>(), {
  showLoading: true,
  loadingSize: "large",
  contentLoader: undefined,
  symbolColor: "rgb(118, 124, 130)",
  keyColor: "#1F2225",
  numberValueColor: "#2080F0",
  stringValueColor: "#18A058",
  booleanValueColor: "#D03050",
  nullValueColor: "#F0A020",
  mergeText: true,
  defaultExpandAll: true,
  accordion: false,
  showLine: false,
  virtualScroll: false,
  indent: undefined,
  ellipsis: true,
  renderLabel: undefined,
  showArrayIndex: true,
  showDoubleQuotes: true,
  maxValueWidth: 240,
  showCopy: true,
  copyIcon: CopyOutline,
  onCopySuccess: undefined,
  copyButtonRight: 16,
  copyButtonTop: 16,
  copyButtonBottom: undefined,
  copyButtonLeft: undefined,
});

const emits = defineEmits<{
  /** JSON 预览就绪 */
  (e: "ready"): void;
  /** 内容加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error: Error | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /**
   * 读取进度。`phase` 为加载阶段：`fetch` 文件加载（下载/读取）、`parse` JSON / JSON5 解析、`build` 构建节点树；
   * `loadingProgress` 为该阶段进度：`fetch` 为连续读取百分比，`parse` 与 `build` 仅在阶段开始与结束上报 `0` 与 `100`。
   */
  (
    e: "progress",
    phase: "fetch" | "parse" | "build",
    loadingProgress: number,
  ): void;
}>();

const { loading, isCurrent, result } = useTextContentLoader({
  source: () => props.source,
  contentLoader: props.contentLoader,
  onReady: (result, _source, isCurrent) => {
    if (!isCurrent()) {
      return;
    }

    let jsonData: Record<string, unknown>;
    if (isCurrent()) {
      reportProgress("parse", 0);
      jsonData = parseJson(result);
    } else {
      return;
    }

    if (isCurrent()) {
      reportProgress("parse", 100);
    }

    // eslint-disable-next-line no-useless-assignment
    let treeOptions: JsonTreeOption[] = [];
    if (isCurrent()) {
      reportProgress("build", 0);
      treeOptions = toTree(jsonData);
    } else {
      return;
    }

    if (isCurrent()) {
      treeData.value = treeOptions;
      isReady.value = true;

      reportProgress("build", 100);

      emits("ready");
    }
  },
  onReset: () => {
    treeData.value = [];
    isReady.value = false;
  },
  onError: (error) => {
    if (isCurrent()) {
      isReady.value = true;
      treeData.value = [];

      emits("error", error);
    }
  },
  onEmptySource: () => {
    if (isCurrent()) {
      isReady.value = true;
      treeData.value = [];

      emits("empty-source");
    }
  },
  onProgress: handleFetchProgress,
});

const loadingText = ref<string>();

const isReady = ref<boolean>(false);

const treeData = ref<TreeOption[]>([]);

function parseJson(content: string) {
  try {
    return JSON.parse(content);
  } catch (e) {
    try {
      return JSON5.parse(content);
    } catch {
      throw new Error("不是有效的JSON内容", { cause: e });
    }
  }
}

function getPrimitiveType(
  v: unknown,
): "string" | "number" | "boolean" | "null" {
  if (isNil(v)) {
    return "null";
  }

  switch (typeof v) {
    case "string":
      return "string";
    case "number":
      return "number";
    case "boolean":
      return "boolean";
    default:
      return "null";
  }
}

function isSimpleArray(value: unknown[]): boolean {
  return value.every((item) => isPrimitive(item));
}

function toTree(
  value: unknown,
  keyName?: string,
  index?: number,
): JsonTreeOption[] {
  if (isPrimitive(value)) {
    return [
      {
        key: nanoid(),
        keyName,
        index,
        value,
        children: [],
        isLeaf: true,
        type: getPrimitiveType(value),
      },
    ];
  }

  const isArray = Array.isArray(value);

  if (props.mergeText) {
    const entries = isArray
      ? (value as unknown[])
      : Object.values(value as Record<string, unknown>);

    if (entries.length === 0) {
      return [
        {
          key: nanoid(),
          keyName,
          index,
          value: isArray ? [] : {},
          children: [],
          isLeaf: true,
          type: isArray ? "array-start" : "object-start",
        },
      ];
    }

    if (isArray && isSimpleArray(value as unknown[])) {
      return [
        {
          key: nanoid(),
          keyName,
          index,
          value: value as unknown[],
          children: [],
          isLeaf: true,
          type: "array-start",
        },
      ];
    }
  }

  const entryList = isArray
    ? (value as unknown[]).map((item, i) => ({ k: undefined, v: item, i }))
    : Object.entries(value as Record<string, unknown>).map(([k, v]) => ({
        k,
        v,
        i: undefined,
      }));

  const startNode: JsonTreeOption = {
    key: nanoid(),
    keyName,
    index,
    children: [],
    isLeaf: false,
    type: isArray ? "array-start" : "object-start",
  };

  for (const { k, v, i } of entryList) {
    startNode.children.push(...toTree(v, k, i));
  }

  const endNode: JsonTreeOption = {
    key: nanoid(),
    index,
    children: [],
    isLeaf: true,
    type: isArray ? "array-end" : "object-end",
  };

  return [startNode, endNode];
}

function reportProgress(
  phase: "fetch" | "parse" | "build",
  loadingProgress: number,
) {
  if (!isCurrent()) {
    return;
  }

  switch (phase) {
    case "fetch":
      loadingText.value = `正在加载文件 ${loadingProgress}%`;
      emits("progress", "fetch", loadingProgress);
      break;
    case "parse":
      loadingText.value = "正在解析文件...";
      emits("progress", "parse", loadingProgress);
      break;
    case "build":
      loadingText.value = "正在构建节点树...";
      emits("progress", "build", loadingProgress);
      break;
  }
}

function handleFetchProgress(processedSize: number, totalSize: number) {
  if (isFiniteNumber(totalSize) && totalSize > 0) {
    reportProgress(
      "fetch",
      Math.min(Math.floor((processedSize / totalSize) * 100), 100),
    );
  }
}

function renderLabel({ option }: { option: TreeOption }) {
  const jsonOption = option as JsonTreeOption;

  if (isFunction(props.renderLabel)) {
    return props.renderLabel(jsonOption);
  }

  switch (jsonOption.type) {
    case "object-start":
      if (props.mergeText && jsonOption.children.length === 0) {
        return h("span", [
          renderKey(jsonOption),
          h(
            "span",
            {
              style: {
                color: props.symbolColor,
              },
            },
            "{ }",
          ),
        ]);
      }

      return h("span", [
        renderKey(jsonOption),
        h(
          "span",
          {
            style: {
              color: props.symbolColor,
            },
          },
          "{",
        ),
      ]);
    case "object-end":
      return h(
        "span",
        {
          style: {
            color: props.symbolColor,
          },
        },
        "}",
      );
    case "array-start":
      if (props.mergeText && jsonOption.children.length === 0) {
        return h(
          "span",
          {
            style: "cursor: auto;user-select: text;",
          },
          [
            renderKey(jsonOption),
            h(
              "span",
              {
                style: {
                  color: props.symbolColor,
                },
              },
              "[ ",
            ),
            ...(Array.isArray(jsonOption.value) && jsonOption.value.length > 0
              ? renderArrayValues(jsonOption.value as unknown[])
              : []),
            h(
              "span",
              {
                style: {
                  color: props.symbolColor,
                },
              },
              " ]",
            ),
          ],
        );
      }

      return h("span", [
        renderKey(jsonOption),
        h(
          "span",
          {
            style: {
              color: props.symbolColor,
            },
          },
          "[",
        ),
      ]);
    case "array-end":
      return h(
        "span",
        {
          style: {
            color: props.symbolColor,
          },
        },
        "]",
      );
    case "string":
      return h(
        "span",
        {
          style: "cursor: auto;user-select: text;",
        },
        [
          renderKey(jsonOption),
          props.ellipsis
            ? h(
                NEllipsis,
                {
                  style: {
                    color: props.stringValueColor,
                    ...(!props.virtualScroll
                      ? {
                          "max-width": `${props.maxValueWidth}px`,
                        }
                      : {}),
                  },
                },
                `${props.showDoubleQuotes ? '"' : ""}${jsonOption.value}${props.showDoubleQuotes ? '"' : ""}`,
              )
            : h(
                "span",
                {
                  style: {
                    color: props.stringValueColor,
                  },
                },
                `${props.showDoubleQuotes ? '"' : ""}${jsonOption.value}${props.showDoubleQuotes ? '"' : ""}`,
              ),
        ],
      );
    case "number":
      return h(
        "span",
        {
          style: "cursor: auto;user-select: text;",
        },
        [
          renderKey(jsonOption),
          props.ellipsis
            ? h(
                NEllipsis,
                {
                  style: {
                    color: props.numberValueColor,
                    ...(!props.virtualScroll
                      ? {
                          "max-width": `${props.maxValueWidth}px`,
                        }
                      : {}),
                  },
                },
                (jsonOption.value as number).toString(),
              )
            : h(
                "span",
                {
                  style: {
                    color: props.numberValueColor,
                  },
                },
                (jsonOption.value as number).toString(),
              ),
        ],
      );
    case "boolean":
      return h(
        "span",
        {
          style: "cursor: auto;user-select: text",
        },
        [
          renderKey(jsonOption),
          h(
            "span",
            {
              style: {
                color: props.booleanValueColor,
              },
            },
            jsonOption.value ? "true" : "false",
          ),
        ],
      );
    case "null":
      return h(
        "span",
        {
          style: "cursor: auto;user-select: text;",
        },
        [
          renderKey(jsonOption),
          h(
            "span",
            {
              style: {
                color: props.nullValueColor,
              },
            },
            "null",
          ),
        ],
      );
    default:
      break;
  }
}

function renderKey(option: JsonTreeOption) {
  return h(
    "span",
    {
      style: {
        color: props.keyColor,
      },
    },
    isNotNil(option.keyName)
      ? option.keyName + " : "
      : isNotNil(option.index) && props.showArrayIndex
        ? option.index + " : "
        : "",
  );
}

function renderArrayValues(values: unknown[]) {
  const valueNodes: VNode[] = [];

  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    const type = getPrimitiveType(value);

    switch (type) {
      case "string":
        valueNodes.push(
          h(
            "span",
            {
              style: {
                color: props.stringValueColor,
              },
            },
            `${props.showDoubleQuotes ? '"' : ""}${value}${props.showDoubleQuotes ? '"' : ""}`,
          ),
        );
        break;
      case "number":
        valueNodes.push(
          h(
            "span",
            {
              style: {
                color: props.numberValueColor,
              },
            },
            (value as number).toString(),
          ),
        );
        break;
      case "boolean":
        valueNodes.push(
          h(
            "span",
            {
              style: {
                color: props.booleanValueColor,
              },
            },
            value ? "true" : "false",
          ),
        );
        break;
      case "null":
        valueNodes.push(
          h(
            "span",
            {
              style: {
                color: props.nullValueColor,
              },
            },
            "null",
          ),
        );
        break;
      default:
        break;
    }

    if (i !== values.length - 1) {
      valueNodes.push(
        h(
          "span",
          {
            style: {
              color: props.symbolColor,
            },
          },
          ", ",
        ),
      );
    }
  }

  return props.ellipsis
    ? [
        h(
          NEllipsis,
          {
            style: {
              ...(!props.virtualScroll
                ? {
                    "max-width": `${props.maxValueWidth}px`,
                  }
                : {}),
            },
          },
          {
            default: () => h("span", valueNodes),
            tooltip: () =>
              h("div", { style: "text-align: center" }, values.join(", ")),
          },
        ),
      ]
    : valueNodes;
}

async function handleCopyButtonClick() {
  if (isNotNil(result.value)) {
    if (await copyToClipboard(result.value)) {
      if (isFunction(props.onCopySuccess)) {
        props.onCopySuccess();
      } else {
        message.success("复制成功", { closable: true });
      }
    }
  }
}
</script>

<template>
  <div>
    <n-float-button
      v-if="showCopy"
      position="absolute"
      :right="copyButtonRight"
      :top="copyButtonTop"
      :bottom="copyButtonBottom"
      :left="copyButtonLeft"
      style="z-index: 9999"
      @click="handleCopyButtonClick"
    >
      <n-tooltip trigger="hover">
        <template #trigger>
          <n-icon :component="copyIcon" />
        </template>
        复制
      </n-tooltip>
    </n-float-button>
    <n-spin
      v-if="showLoading"
      :size="loadingSize"
      class="pangju-wh-100"
      :description="loadingText"
      content-class="pangju-wh-100"
      :show="loading || !isReady"
    >
      <slot :data="treeData">
        <n-tree
          v-if="virtualScroll"
          virtual-scroll
          class="pangju-wh-100"
          :data="treeData"
          :default-expand-all="defaultExpandAll"
          :accordion="accordion"
          :show-line="showLine"
          block-node
          expand-on-click
          :render-label="renderLabel"
          :indent="indent"
        />
        <n-scrollbar v-else class="pangju-wh-100" x-scrollable>
          <n-tree
            :data="treeData"
            :default-expand-all="defaultExpandAll"
            :accordion="accordion"
            :show-line="showLine"
            block-node
            expand-on-click
            :render-label="renderLabel"
            :indent="indent"
          />
        </n-scrollbar>
      </slot>
    </n-spin>
    <div v-else class="pangju-wh-100">
      <slot :data="treeData">
        <n-tree
          v-if="virtualScroll"
          virtual-scroll
          class="pangju-wh-100"
          :data="treeData"
          :default-expand-all="defaultExpandAll"
          :accordion="accordion"
          :show-line="showLine"
          block-node
          expand-on-click
          :render-label="renderLabel"
          :indent="indent"
        />
        <n-scrollbar v-else class="pangju-wh-100" x-scrollable>
          <n-tree
            :data="treeData"
            :default-expand-all="defaultExpandAll"
            :accordion="accordion"
            :show-line="showLine"
            block-node
            expand-on-click
            :render-label="renderLabel"
            :indent="indent"
          />
        </n-scrollbar>
      </slot>
    </div>
  </div>
</template>
