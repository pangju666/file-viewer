<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import XmlViewer from "@/components/viewer/XmlViewer.vue";
import { xmlFixtures } from "../fixtures/xml.ts";
import type {
  FetchResponseError,
  TextContentLoader,
  TextContentSource,
} from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenXml: string = "https://example.invalid/broken.xml";

const first = xmlFixtures[0];

const large = xmlFixtures[1];

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (phase: string, loadingProgress?: number): void =>
  logEvent("progress", { phase, loadingProgress });
const onEmptySource = (): void => logEvent("empty-source", undefined);

// 自定义节点渲染：在标签名外包裹一层方括号标记
const customRenderNode = (node: { tagName?: string }): string =>
  `[${node.tagName ?? "text"}]`;

// 自定义加载器：读取来源 XML 文本并透传，验证 contentLoader 走通；不得向文档头部插入注释等非法内容
const markedLoader: TextContentLoader<TextContentSource> = async (
  source,
  fileEncoding,
  onProgress,
  signal,
) => {
  const resolveText = async (src: unknown): Promise<string> => {
    if (isBlob(src)) {
      return await src.text();
    }
    if (isString(src)) {
      const response = await fetch(src, { signal });
      onProgress?.(0, Number.NaN);
      return await response.text();
    }
    if (isPlainObject(src)) {
      return resolveText((src as TextContentSource).source);
    }
    return new TextDecoder(fileEncoding).decode(src as ArrayBuffer);
  };

  return await resolveText(source);
};

// 本地 Blob 内容，直接传入无需发起网络请求
const localXmlBlob = new Blob(
  [
    '<?xml version="1.0" encoding="UTF-8"?><urlset  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"  xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd"> <!-- 测试用注释 --> <url>    <loc>https://example.com/news/651</loc>    <lastmod>2022-08-04T15:46:40.285Z</lastmod>  </url> <url>    <loc>https://example.com/news/650</loc>    <lastmod>2022-08-04T15:46:40.285Z</lastmod>  </url>  <url>    <loc>https://example.com/news/649ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss</loc>    <lastmod>2022-08-04T15:46:40.285Z</lastmod>  </url><selfClosedTag></selfClosedTag></urlset>',
  ],
  {
    type: "application/xml; charset=utf-8",
  },
);
</script>

<template>
  <Story title="XmlViewer XML 预览" :layout="{ type: 'single' }" group="data">
    <Variant
      v-for="(item, i) in xmlFixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}`"
    >
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="item.source as string"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="指定文件编码（fileEncoding=utf-8）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="{ source: first.source, fileEncoding: 'utf-8' }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="本地 Blob 内容（不发起请求）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="localXmlBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :content-loader="markedLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义节点渲染（renderNode）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :render-node="customRenderNode"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义节点配色">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          comment-color="#8c8c8c"
          tag-name-color="#c0392b"
          tag-content-color="#1f2d3d"
          attribute-name-color="#27ae60"
          attribute-value-color="#2980b9"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="文本独立成节点（mergeText=false）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :merge-text="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏注释节点（includeComments=false）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 240px"
          :source="localXmlBlob"
          :include-comments="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="手风琴模式（accordion=true）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :accordion="true"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="显示节点连接线（showLine=true）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :show-line="true"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="默认收起节点（defaultExpandAll=false）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :default-expand-all="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义节点缩进（indent=32）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :indent="32"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="虚拟滚动（virtualScroll=true + treeHeight）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="large.source as string"
          :virtual-scroll="true"
          :tree-height="320"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="小尺寸加载指示器（loadingSize=small）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          loading-size="small"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏加载遮罩（showLoading=false）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :show-loading="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 240px"
          :source="''"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div>
        <xml-viewer
          class="pangju-wh-100"
          style="height: 240px"
          :source="brokenXml"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>
  </Story>
</template>

<docs lang="md">
# XmlViewer XML 预览

基于浏览器内置 `DOMParser` 解析 XML 并以树形结构展示的预览组件，支持加载进度、文件编码、自定义内容加载器、节点配色与自定义节点渲染，并透传就绪、加载进度、错误与空来源事件。

## 基本用法

```vue
<xml-viewer
  source="https://example.com/data.xml"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<xml-viewer
  :source="{ source: 'https://example.com/data.xml', fileEncoding: 'utf-8' }"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为地址字符串、本地 `Blob`/`ArrayBuffer`，或文本来源对象 `TextContentSource`。

| 字段           | 类型                            | 说明                                               |
| -------------- | ------------------------------- | -------------------------------------------------- |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：地址字符串、本地 `Blob` 或 `ArrayBuffer` |
| `fileEncoding` | `string`                        | 文本编码，可选；缺省时按默认编码解析               |

## Props

| 属性                  | 类型                                                 | 默认值                  | 说明                                                                                                                                                                                                                                 |
| --------------------- | ---------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `source`              | `string \| Blob \| ArrayBuffer \| TextContentSource` | —                       | XML 文本来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或文本来源对象（字段见「来源 `source`」）                                                                                                                                       |
| `showLoading`         | `boolean`                                            | `true`                  | 是否在预览区显示加载遮罩                                                                                                                                                                                                             |
| `loadingSize`         | `"small" \| "medium" \| "large" \| number`           | `"large"`               | 加载指示器尺寸，可选尺寸档位或像素数值                                                                                                                                                                                               |
| `contentLoader`       | `TextContentLoader<TextContentSource>`               | —                       | 自定义内容加载器：根据来源与编码读取并返回 XML 文本，缺省走内置读取逻辑；返回的字符串 / `content` 须为合法 XML，不要在文档头部插入注释等非法内容；返回对象形式 `{ source, content }` 可携带 `fileEncoding`，仅返回字符串无法携带编码 |
| `commentColor`        | `string`                                             | `#6a737d`               | 注释节点文字颜色                                                                                                                                                                                                                     |
| `tagNameColor`        | `string`                                             | `rgb(207, 42, 42)`      | 标签名颜色（开标签、闭标签与自闭合标签）                                                                                                                                                                                             |
| `tagContentColor`     | `string`                                             | `#000`                  | 标签内文本内容颜色                                                                                                                                                                                                                   |
| `attributeNameColor`  | `string`                                             | `rgb(61, 133, 35)`      | 属性名颜色                                                                                                                                                                                                                           |
| `attributeValueColor` | `string`                                             | `rgb(42, 83, 207)`      | 属性值颜色                                                                                                                                                                                                                           |
| `mergeText`           | `boolean`                                            | `true`                  | 是否将元素内文本节点合并进标签节点内容；为 `false` 时文本作为独立子节点展示                                                                                                                                                          |
| `includeComments`     | `boolean`                                            | `true`                  | 是否在树中展示 XML 注释节点                                                                                                                                                                                                          |
| `virtualScroll`       | `boolean`                                            | `false`                 | 是否启用树节点虚拟滚动；设置为 `true` 时建议同时设置 `height`                                                                                                                                                                        |
| `height`              | `number \| string`                                   | 未设置                  | 树容器高度（px 数值或合法 CSS 长度）                                                                                                                                                                                                 |
| `defaultExpandAll`    | `boolean`                                            | `true`                  | 是否默认展开全部树节点                                                                                                                                                                                                               |
| `accordion`           | `boolean`                                            | `false`                 | 是否启用手风琴模式（同一时间仅展开一个同级节点）                                                                                                                                                                                     |
| `showLine`            | `boolean`                                            | `false`                 | 是否展示树节点之间的连接线                                                                                                                                                                                                           |
| `indent`              | `number`                                             | `24`（`n-tree` 默认值） | 树节点层级缩进宽度（单位 px）                                                                                                                                                                                                        |
| `renderNode`          | `(node: XmlNodeTreeOption) => VNodeChild`            | —                       | 自定义树节点渲染函数；传入后替换内置按类型渲染，返回该节点在树中展示的内容                                                                                                                                                           |

## Events

| 事件           | 载荷                                                              | 说明                                                                                                                                                                                    |
| -------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ready`        | —                                                                 | 内容渲染完成后发出，同一来源仅触发一次                                                                                                                                                  |
| `error`        | `error: Error \| FetchResponseError`                              | 内容加载或解析失败，`error` 为错误对象或响应描述                                                                                                                                        |
| `progress`     | `(phase: "fetch" \| "parse" \| "build", loadingProgress: number)` | 读取进度；`phase` 为加载阶段，`loadingProgress` 为该阶段百分比；`fetch` 为地址下载连续进度（本地 `Blob`/`ArrayBuffer` 不触发），`parse`/`build` 拿不到分段进度，以 `0` 开始、`100` 结束 |
| `empty-source` | —                                                                 | 来源为空，未进入加载流程                                                                                                                                                                |
</docs>
