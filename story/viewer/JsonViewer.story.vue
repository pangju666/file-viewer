<script setup lang="ts">
import { logEvent } from "histoire/client";
import { isBlob, isPlainObject, isString } from "es-toolkit/predicate";
import { ClipboardOutline } from "@vicons/ionicons5";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import { jsonFixtures } from "../fixtures/json.ts";
import type {
  FetchResponseError,
  JsonTreeOption,
  TextContentLoader,
  TextSource,
} from "@/types/common.ts";

// 无效地址，用于演示 error 分支
const brokenJson: string = "https://example.invalid/broken.json";

const first = jsonFixtures[0];

const fixtures = [...jsonFixtures];
fixtures.pop();

const large = jsonFixtures[2];

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | FetchResponseError): void =>
  logEvent("error", error);
const onProgress = (
  phase: "fetch" | "parse" | "build",
  loadingProgress: number,
): void => logEvent("progress", { phase, loadingProgress });
const onEmptySource = (): void => logEvent("empty-source", undefined);
const onCopySuccess = (): void => logEvent("copy-success", undefined);

// 自定义节点渲染：在键名外包裹一层方括号标记
const customRenderLabel = (node: JsonTreeOption): string =>
  `[${node.keyName ?? "root"}]`;

// 自定义加载器：读取来源 JSON 后包裹一层自定义字段，验证 contentLoader 走通；返回值须为合法 JSON 文本
const shallowLoader: TextContentLoader<TextSource> = async (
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
      return resolveText((src as TextSource).source);
    }
    return new TextDecoder(fileEncoding).decode(src as ArrayBuffer);
  };

  const text = await resolveText(source);
  const data = JSON.parse(text);
  return JSON.stringify({ custom: true, data });
};

// 含注释、未加引号键、单引号字符串与尾随逗号的有效 JSON5 文本
const JSON5_SAMPLE = `{
  // 这是一条 JSON5 注释
  name: 'json5-demo',
  version: 2,
  active: true,
  tags: ['alpha', 'beta',],
  ratio: 0.5,
  note: null,
}`;

// 自定义加载器：直接返回内联 JSON5 文本，演示标准 JSON 解析失败后回退 JSON5.parse
const json5Loader: TextContentLoader<TextSource> = async () => JSON5_SAMPLE;

// 本地 Blob 内容，直接传入无需发起网络请求
const localJsonBlob = new Blob(
  [
    '{"store":{"name":"Sample.Cat Store","sku":42,"tags":["demo","viewer"], "single": ["test"], "singleObj":{"single": ["test"]}, "emptyArr": [], "emptyObj":{}}}',
  ],
  { type: "application/json; charset=utf-8" },
);

// 内联 JSON 文本，通过 `content` 直接传入，无需 `source` 或网络请求
const inlineJsonText =
  '{"store":{"name":"Sample.Cat Store","sku":42,"tags":["demo","viewer"]}}';
</script>

<template>
  <Story title="JsonViewer JSON 预览" :layout="{ type: 'single' }" group="data">
    <Variant
      v-for="(item, i) in fixtures"
      :key="item.originalName"
      :title="`示例文件${i + 1}`"
    >
      <div>
        <json-viewer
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
        <json-viewer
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
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="localJsonBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="内联文本（content）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="{ content: inlineJsonText }"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 260px"
          :source="first.source as string"
          :content-loader="shallowLoader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="JSON5 语法内容（注释 / 单引号 / 尾随逗号）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 320px"
          :source="first.source as string"
          :content-loader="json5Loader"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义节点渲染（renderLabel）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :render-label="customRenderLabel"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义整树渲染（default 插槽）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        >
          <template #default="{ data }">
            <ul style="padding: 12px; margin: 0; list-style: none">
              <li v-for="(node, index) in data" :key="index">
                {{ node.keyName ?? "根节点" }}
              </li>
            </ul>
          </template>
        </json-viewer>
      </div>
    </Variant>

    <Variant title="自定义节点配色">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          symbol-color="rgb(118, 124, 130)"
          key-color="#111111"
          number-value-color="#4098fc"
          string-value-color="#42b983"
          boolean-value-color="#fc1e70"
          null-value-color="#e08331"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="简单数组 / 空容器逐项展开（mergeText=false）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="localJsonBlob"
          :merge-text="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="文本内容不省略（ellipsis=false）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="localJsonBlob"
          :ellipsis="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="文本值窄宽度截断（maxValueWidth=80，未开启虚拟滚动）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="localJsonBlob"
          :max-value-width="80"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="横向滚动（窄容器，长条目 / 层级撑开横向滚动条）">
      <div style="width: 360px; height: 480px">
        <json-viewer
          :source="localJsonBlob"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="数组不显示索引、字符串不加引号">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :show-array-index="false"
          :show-double-quotes="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="手风琴模式（accordion=true）">
      <div>
        <json-viewer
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
        <json-viewer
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
        <json-viewer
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
        <json-viewer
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

    <Variant title="虚拟滚动（virtualScroll=true，需固定容器高度）">
      <div>
        <json-viewer
          style="padding: 15px; height: 500px"
          :source="large.source as string"
          :virtual-scroll="true"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="小尺寸加载指示器（loadingSize=small）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 320px"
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
        <json-viewer
          :source="first.source as string"
          :show-loading="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="隐藏复制按钮（showCopy=false）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :show-copy="false"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义复制成功回调（onCopySuccess）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :on-copy-success="onCopySuccess"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="自定义复制按钮图标（copyIcon）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :copy-icon="ClipboardOutline"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="复制按钮位置偏移（copyButtonBottom + copyButtonLeft）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 480px"
          :source="first.source as string"
          :copy-button-bottom="24"
          :copy-button-left="24"
          @ready="onReady"
          @error="onError"
          @progress="onProgress"
          @empty-source="onEmptySource"
        />
      </div>
    </Variant>

    <Variant title="空地址（empty-source 事件）">
      <div>
        <json-viewer
          class="pangju-wh-100"
          style="height: 200px"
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
        <json-viewer
          class="pangju-wh-100"
          style="height: 200px"
          :source="brokenJson"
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
# JsonViewer JSON 预览

将 JSON 文本解析后以树形结构展示的预览组件（基于 naive-ui 树组件）；标准 JSON 优先用 `JSON.parse`，解析失败后回退 `JSON5.parse`，兼容注释、单引号字符串、未加引号键、尾随逗号等 JSON5 语法。支持加载进度、文件编码、自定义内容加载器、节点配色与自定义节点渲染，并透传就绪、加载进度、错误与空来源事件。

## 基本用法

```vue
<json-viewer
  source="https://example.com/data.json"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

```vue
<json-viewer
  :source="{ source: 'https://example.com/data.json', fileEncoding: 'utf-8' }"
  @ready="onReady"
  @error="onError"
  @progress="onProgress"
/>
```

## 来源 `source`

类型为地址字符串、本地 `Blob`/`ArrayBuffer`，或文本来源对象 `TextSource`。

| 字段           | 类型                            | 说明                                                                                |
| -------------- | ------------------------------- | ----------------------------------------------------------------------------------- |
| `source`       | `string \| Blob \| ArrayBuffer` | 文件本体：地址字符串、本地 `Blob` 或 `ArrayBuffer`；与 `content` 二选一             |
| `content`      | `string`                        | 内联文本内容；传入后直接作为预览文本，不再读取 `source`；与 `source` 二选一         |
| `fileEncoding` | `string`                        | 文本解码编码，仅对 `source`（地址 / `Blob` / `ArrayBuffer`）生效；缺省按 UTF-8 解析 |

## Props

| 属性                | 类型                                          | 默认值                  | 说明                                                                                                          |
| ------------------- | --------------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `source`            | `string \| Blob \| ArrayBuffer \| TextSource` | —                       | JSON 文本来源：地址字符串、本地 `Blob`/`ArrayBuffer`，或文本来源对象（字段见「来源 `source`」）               |
| `showLoading`       | `boolean`                                     | `true`                  | 是否在预览区显示加载遮罩                                                                                      |
| `loadingSize`       | `"small" \| "medium" \| "large" \| number`    | `"large"`               | 加载指示器尺寸，可选尺寸档位或像素数值                                                                        |
| `contentLoader`     | `TextContentLoader<TextSource>`               | —                       | 自定义内容加载器：根据来源与编码读取并返回 JSON 文本，缺省走内置读取逻辑                                      |
| `symbolColor`       | `string`                                      | `rgb(118, 124, 130)`    | 括号、方括号与逗号等分隔符号颜色                                                                              |
| `keyColor`          | `string`                                      | `#111111`               | 键名颜色                                                                                                      |
| `numberValueColor`  | `string`                                      | `#4098fc`               | 数字值颜色                                                                                                    |
| `stringValueColor`  | `string`                                      | `#42b983`               | 字符串值颜色                                                                                                  |
| `booleanValueColor` | `string`                                      | `#fc1e70`               | 布尔值（`true` / `false`）颜色                                                                                |
| `nullValueColor`    | `string`                                      | `#e08331`               | `null` 值颜色                                                                                                 |
| `mergeText`         | `boolean`                                     | `true`                  | 是否将空对象 / 空数组及仅含原始值的简单数组合并进父节点一行展示；为 `false` 时逐项展开为子节点                |
| `virtualScroll`     | `boolean`                                     | `false`                 | 是否启用树节点虚拟滚动；开启后需通过 CSS 为组件设置固定容器高度，否则虚拟列表无法正确计算可视区               |
| `defaultExpandAll`  | `boolean`                                     | `true`                  | 是否默认展开全部树节点                                                                                        |
| `accordion`         | `boolean`                                     | `false`                 | 是否启用手风琴模式（同一时间仅展开一个同级节点）                                                              |
| `showLine`          | `boolean`                                     | `false`                 | 是否展示树节点之间的连接线                                                                                    |
| `indent`            | `number`                                      | `24`（`n-tree` 默认值） | 树节点层级缩进宽度（单位 px）                                                                                 |
| `renderLabel`       | `(node: JsonTreeOption) => VNodeChild`        | —                       | 自定义树节点渲染函数；传入后替换内置按类型渲染，返回该节点在树中展示的内容                                    |
| `ellipsis`          | `boolean`                                     | `true`                  | 是否省略截断字符串、数字及合并展示的简单数组值；为 `true` 且非虚拟滚动时，超出 `maxValueWidth` 宽度显示省略号 |
| `showArrayIndex`    | `boolean`                                     | `true`                  | 数组元素是否在键名位置显示索引序号                                                                            |
| `showDoubleQuotes`  | `boolean`                                     | `true`                  | 字符串值是否包裹双引号展示                                                                                    |
| `maxValueWidth`     | `number`                                      | `240`                   | 文本值最大宽度（单位 px）；仅在非虚拟滚动下作为省略组件最大宽度，超出该宽度显示省略号                         |
| `showCopy`          | `boolean`                                     | `true`                  | 是否显示复制按钮（将当前预览文本复制到剪贴板）                                                                |
| `copyIcon`          | `Component`                                   | `CopyOutline`           | 复制按钮图标组件（`@vicons/ionicons5`）                                                                       |
| `onCopySuccess`     | `() => void`                                  | —                       | 复制成功后的回调；传入后替代内置“复制成功”消息提示，缺省时弹出内置成功提示                                    |
| `copyButtonTop`     | `string \| number`                            | `16`                    | 复制按钮距容器顶部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                             |
| `copyButtonBottom`  | `string \| number`                            | 未设置                  | 复制按钮距容器底部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                             |
| `copyButtonLeft`    | `string \| number`                            | 未设置                  | 复制按钮距容器左侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                             |
| `copyButtonRight`   | `string \| number`                            | `16`                    | 复制按钮距容器右侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮                                             |

## Slots

| 插槽      | 作用域参数               | 说明                                                                                        |
| --------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| `default` | `data: JsonTreeOption[]` | 整树自定义渲染插槽；传入后替换内置树形展示，`data` 为解析后的顶层树节点数组，可据此自行渲染 |

## Events

| 事件           | 载荷                                                              | 说明                                                                                                                                                                                    |
| -------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ready`        | —                                                                 | 内容渲染完成后发出，同一来源仅触发一次                                                                                                                                                  |
| `error`        | `error: Error \| FetchResponseError`                              | 内容加载或解析失败，`error` 为错误对象或响应描述                                                                                                                                        |
| `progress`     | `(phase: "fetch" \| "parse" \| "build", loadingProgress: number)` | 读取进度；`phase` 为加载阶段，`loadingProgress` 为该阶段百分比；`fetch` 为地址下载连续进度（本地 `Blob`/`ArrayBuffer` 不触发），`parse`/`build` 拿不到分段进度，以 `0` 开始、`100` 结束 |
| `empty-source` | —                                                                 | 来源为空，未进入加载流程                                                                                                                                                                |
</docs>
