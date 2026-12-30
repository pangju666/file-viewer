<script lang="ts" setup>
import { ref, h, computed } from "vue";
import type { XmlViewerProps } from "@/types/options.ts";
import type { FetchResponseError, XmlNodeTreeOption } from "@/types/common.ts";
import { useTextContentLoader } from "@/hooks/useTextContentLoader.ts";
import { NEllipsis, NSpin, NTree, type TreeOption } from "naive-ui";
import "@/assets/css/pangju.css";
import {
  isNotBlankString,
  isNotEmptyString,
  isFiniteNumber,
} from "@pangju666/utils/predicate";
import { nanoid } from "nanoid";
import { isFunction, isNil, isNotNil, isNumber } from "es-toolkit/predicate";

const props = withDefaults(defineProps<XmlViewerProps>(), {
  showLoading: true,
  loadingSize: "large",
  contentLoader: undefined,
  commentColor: "#6a737d",
  tagNameColor: "rgb(207, 42, 42)",
  tagContentColor: "#000",
  attributeNameColor: "rgb(61, 133, 35)",
  attributeValueColor: "rgb(42, 83, 207)",
  mergeText: true,
  includeComments: true,
  height: undefined,
  defaultExpandAll: true,
  accordion: false,
  showLine: false,
  virtualScroll: false,
  indent: undefined,
});

const emits = defineEmits<{
  /** XML 预览就绪 */
  (e: "ready"): void;
  /** 内容加载出错，`error` 为错误对象或 `{ status, text }` 响应描述 */
  (e: "error", error: Error | FetchResponseError): void;
  /** 文件来源为空，未进入加载流程 */
  (e: "empty-source"): void;
  /**
   * 读取进度。`phase` 为加载阶段：`fetch` 文件加载（下载/读取）、`parse` XML 解析、`build` 节点树构建；
   * `loadingProgress` 为该阶段进度：`fetch` 为连续读取百分比，`parse`/`build` 仅在阶段开始与结束上报 `0` 与 `100`。
   */
  (
    e: "progress",
    phase: "fetch" | "parse" | "build",
    loadingProgress: number,
  ): void;
}>();

const { loading, isCurrent } = useTextContentLoader({
  source: () => props.source,
  contentLoader: props.contentLoader,
  onReady: (result) => {
    if (!isCurrent()) {
      return;
    }

    const content: string = isNotBlankString(result) ? result : result?.content;

    let document: Document;
    if (isCurrent()) {
      reportProgress("parse", 0);
      document = parseXml(content);
    } else {
      return;
    }
    if (isCurrent()) {
      reportProgress("parse", 100);
    }

    // eslint-disable-next-line no-useless-assignment
    let treeOptions: XmlNodeTreeOption[] = [];
    if (isCurrent()) {
      reportProgress("build", 0);
      treeOptions = toTree(document);
    } else {
      return;
    }

    if (isCurrent()) {
      reportProgress("build", 100);

      treeData.value = treeOptions;
      isReady.value = true;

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

      emits("error", error);
    }
  },
  onEmptySource: () => {
    if (isCurrent()) {
      isReady.value = true;

      emits("empty-source");
    }
  },
  onProgress: (processedSize, totalSize) =>
    handleProgress("fetch", processedSize, totalSize),
});

const parser = new DOMParser();

const loadingText = ref<string>();

const treeData = ref<TreeOption[]>([]);

const isReady = ref<boolean>(false);

const treeStyle = computed(() => {
  if (isNil(props.height)) {
    return "";
  } else if (isNumber(props.height)) {
    return `height: ${props.height}px`;
  }
  return `height: ${props.height}`;
});

function parseXml(content: string) {
  const xmlDocument = parser.parseFromString(content, "application/xml");

  const parserError = xmlDocument.querySelector("parsererror");
  if (parserError) {
    throw new Error("解析失败");
  }

  return xmlDocument;
}

function toTree(document: Document): XmlNodeTreeOption[] {
  const options = [
    toTreeOption(
      document.documentElement,
      props.mergeText,
      props.includeComments,
    ),
  ];

  if (options[0].children.length > 0) {
    options.push({
      key: nanoid(),
      tagName: options[0].tagName,
      attrs: [],
      children: [],
      isLeaf: true,
      type: "closed",
    });
  }

  return options;
}

function toTreeOption(
  node: Element,
  mergeText: boolean,
  includeComments: boolean,
): XmlNodeTreeOption {
  const item: XmlNodeTreeOption = {
    key: nanoid(),
    tagName: node.nodeName,
    attrs: [],
    children: [],
    content: undefined,
    isLeaf: false,
    type: "open",
  };

  if (node.attributes) {
    for (let i = 0; i < node.attributes.length; i++) {
      const attr = node.attributes[i];
      item.attrs.push([attr.name, attr.value]);
    }
  }

  const childNodes = node.childNodes;
  for (let i = 0; i < childNodes.length; i++) {
    const child = childNodes[i];

    if (child.nodeType === Node.ELEMENT_NODE) {
      const childItem = toTreeOption(
        child as Element,
        mergeText,
        includeComments,
      );
      item.children.push(childItem);

      if (childItem.children.length > 0) {
        item.children.push({
          key: nanoid(),
          tagName: child.nodeName,
          type: "closed",
          isLeaf: true,
        });
      } else {
        if (mergeText) {
          if (!childItem.content) {
            childItem.type = "self-closed";
          }
        } else {
          if (childItem.content) {
            item.children.push({
              key: nanoid(),
              tagName: child.nodeName,
              type: "closed",
              isLeaf: true,
            });
          } else {
            childItem.type = "self-closed";
          }
        }
      }
    } else if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent?.trim();
      if (isNotEmptyString(text)) {
        if (mergeText) {
          item.content = (item.content || "") + text;
        } else {
          item.children.push({
            key: nanoid(),
            tagName: undefined,
            content: text,
            isLeaf: true,
            type: "content",
          });
        }
      }
    } else if (child.nodeType === Node.COMMENT_NODE && includeComments) {
      const comment = child.nodeValue?.trim();
      if (isNotEmptyString(comment)) {
        item.children.push({
          key: nanoid(),
          tagName: undefined,
          content: comment,
          isLeaf: true,
          type: "comment",
        });
      }
    }
  }

  item.isLeaf = item.children.length === 0;

  return item;
}

function renderAttrs(attrs: [string, string][]) {
  return h(
    "span",
    { style: "overflow-wrap: break-word" },
    attrs.map((attr) =>
      h(
        "span",
        {
          style: "cursor: auto;user-select: text",
        },
        [
          h(
            "span",
            { style: `color: ${props.attributeNameColor}` },
            ` ${attr[0]}=`,
          ),
          h(
            "span",
            { style: `color: ${props.attributeValueColor}` },
            `"${attr[1]}"`,
          ),
        ],
      ),
    ),
  );
}

function renderLabel({ option }: { option: TreeOption }) {
  const xmlOption = option as XmlNodeTreeOption;

  if (isFunction(props.renderNode)) {
    return props.renderNode(xmlOption);
  }

  switch (xmlOption.type) {
    case "comment":
      return h(
        "span",
        {
          style: `color: ${props.commentColor}; cursor: auto;user-select: text;font-style: italic`,
        },
        [
          h("span", "<!-- "),
          h(NEllipsis, xmlOption.content),
          h("span", " -->"),
        ],
      );
    case "content":
      return h(
        NEllipsis,
        {
          style: `color: ${props.tagContentColor}; cursor: auto;user-select: text`,
        },
        xmlOption.content,
      );
    case "self-closed":
      return h("span", { style: `color: ${props.tagNameColor}` }, [
        h("span", `<${xmlOption.tagName}`),
        renderAttrs(xmlOption.attrs),
        h("span", "/>"),
      ]);
    case "closed":
      return h(
        "div",
        { style: `color: ${props.tagNameColor}` },
        `</${xmlOption.tagName}>`,
      );
    default:
      return h("span", { style: `color: ${props.tagNameColor}` }, [
        h("span", `<${xmlOption.tagName}`),
        renderAttrs(xmlOption.attrs),
        h("span", ">"),
        isNotNil(xmlOption.content) && props.mergeText
          ? [
              h(
                NEllipsis,
                {
                  style: `color: ${props.tagContentColor};cursor: auto;user-select: text`,
                },
                xmlOption.content,
              ),
              h("span", `</${xmlOption.tagName}>`),
            ]
          : [...[]],
      ]);
  }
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

function handleProgress(
  phase: "fetch" | "parse" | "build",
  processedSize: number,
  totalSize: number,
) {
  if (isFiniteNumber(totalSize) && totalSize > 0) {
    reportProgress(
      phase,
      Math.min(Math.floor((processedSize / totalSize) * 100), 100),
    );
  }
}
</script>

<template>
  <div>
    <n-spin
      v-if="showLoading"
      :size="loadingSize"
      class="pangju-wh-100"
      :description="loadingText"
      content-class="pangju-wh-100"
      :show="loading || !isReady"
      :content-style="virtualScroll ? '' : 'overflow: auto'"
    >
      <n-tree
        :data="treeData"
        :default-expand-all="defaultExpandAll"
        :accordion="accordion"
        :show-line="showLine"
        block-node
        expand-on-click
        :render-label="renderLabel"
        :virtual-scroll="virtualScroll"
        :style="treeStyle"
        :indent="indent"
      />
    </n-spin>
    <div
      v-else
      :style="virtualScroll ? '' : 'overflow: auto'"
      class="pangju-wh-100"
    >
      <n-tree
        :data="treeData"
        :default-expand-all="defaultExpandAll"
        :accordion="accordion"
        :show-line="showLine"
        block-node
        expand-on-click
        :render-label="renderLabel"
        :virtual-scroll="virtualScroll"
        :style="treeStyle"
        :indent="indent"
      />
    </div>
  </div>
</template>
