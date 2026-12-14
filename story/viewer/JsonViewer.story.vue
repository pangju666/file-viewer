<script lang="ts" setup>
import { logEvent } from "histoire/client";
import { isBlob } from "es-toolkit/predicate";
import JsonViewer from "@/components/viewer/JsonViewer.vue";

// 真实可访问样本（带 Access-Control-Allow-Origin: *）
const jsonFixtures = [
  {
    name: "Sample 1",
    filename: "sample-1.json",
    mimeType: "application/json",
    source: "https://disk.sample.cat/samples/json/sample-1.json",
  },
  {
    name: "Sample 2",
    filename: "sample-2.json",
    mimeType: "application/json",
    source: "https://disk.sample.cat/samples/json/sample-2.json",
  },
];

// 无效地址，用于演示 error 分支
const brokenJson = "https://example.invalid/broken.json";

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error): void => logEvent("error", error);

// 自定义加载器：追加一段前言，验证 contentLoader 走通
const shallowLoader = async (
  source: string | Blob,
  fileEncoding: string,
): Promise<string> => {
  const text = isBlob(source) ? await source.text() : await (await fetch(source)).text();

  return `// 由 contentLoader 注入（编码：${fileEncoding}）\n${text}`;
};

// 本地 Blob 内容，直接传入无需发起网络请求
const localJsonBlob = new Blob(
  [
    '{"store":{"name":"Sample.Cat Store","sku":42,"tags":["demo","viewer"]}}',
  ],
  { type: "application/json; charset=utf-8" },
);
</script>

<template>
  <Story title="JsonViewer JSON 预览">
    <Variant
      v-for="item in jsonFixtures"
      :key="item.filename"
      :title="`${item.name}（${item.filename}）`"
    >
      <div style="width: 760px; height: 520px">
        <json-viewer :src="item.source" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="对象地址（UrlWithFileEncoding）">
      <div style="width: 760px; height: 520px">
        <json-viewer
          :src="{ url: jsonFixtures[1].source, fileEncoding: 'utf-8' }"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="本地 Blob 内容（不发起请求）">
      <div style="width: 760px; height: 520px">
        <json-viewer :src="localJsonBlob" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div style="width: 760px; height: 260px">
        <json-viewer
          :src="jsonFixtures[0].source"
          :content-loader="shallowLoader"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="预览参数（viewerProps：折叠 + 关闭复制）">
      <div style="width: 760px; height: 320px">
        <json-viewer
          :src="jsonFixtures[0].source"
          :viewer-props="{
            copyable: false,
            expanded: false,
            expandDepth: 2,
          }"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="空地址（error 事件）">
      <div style="width: 760px; height: 160px">
        <json-viewer src="" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div style="width: 760px; height: 160px">
        <json-viewer :src="brokenJson" @ready="onReady" @error="onError" />
      </div>
    </Variant>
  </Story>
</template>
