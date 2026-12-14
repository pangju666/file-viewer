<script lang="ts" setup>
import { logEvent } from "histoire/client";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";
import { isBlob } from "es-toolkit/predicate";

// 真实可访问样本（gist / GitHub raw，带 Access-Control-Allow-Origin: *）
const markdownFixtures = [
  {
    name: "Markdown示例文件",
    filename: "Markdown-Demo.md",
    mimeType: "text/x-web-markdown",
    source:
      "https://gist.githubusercontent.com/AlanDecode/7d31f3fac75b698ff1fa67240c56832b/raw/a75fc70d9e3efad92d67f009159add5c4ca2802d/Markdown-Demo.md",
  },
  {
    name: "README",
    filename: "README.md",
    mimeType: "text/x-web-markdown",
    source:
      "https://raw.githubusercontent.com/JeremyHeleine/Photo-Sphere-Viewer/refs/heads/master/README.md",
  },
];

// 无效地址，用于演示 error 分支
const brokenMarkdown = "https://example.invalid/broken.md";

// 本地 Blob 内容，直接传入无需发起网络请求
const localMarkdownBlob = new Blob(
  [
    "# 本地 Blob 内容\n\n这是一段直接通过 `Blob` 传入的 Markdown，**无需发起网络请求**即可预览。",
  ],
  { type: "text/markdown; charset=utf-8" },
);

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error): void => logEvent("error", error);

// 自定义加载器：追加一段前言，验证 contentLoader 走通
const prefixedLoader = async (
  url: string | Blob,
  fileEncoding: string,
): Promise<string> => {
  let text;

  if (isBlob(url)) {
    text = await url.text();
  } else {
    const response = await fetch(url);
    text = await response.text();
  }

  return `> 由 contentLoader 注入的前言（编码：${fileEncoding}）\n\n${text}`;
};
</script>

<template>
  <Story title="MarkdownViewer Markdown 预览">
    <Variant
      v-for="item in markdownFixtures"
      :key="item.filename"
      :title="`${item.name}（${item.filename}，目录 350px）`"
    >
      <div style="width: 900px; height: 640px">
        <markdown-viewer :src="item.source" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="目录宽度 220px（catalogWidth）">
      <div style="width: 900px; height: 640px">
        <markdown-viewer
          :src="markdownFixtures[0].source"
          :catalog-width="220"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="关闭目录（showCatalog = false）">
      <div style="width: 900px; height: 640px">
        <markdown-viewer
          :src="markdownFixtures[0].source"
          :show-catalog="false"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="对象地址（UrlWithFileEncoding）">
      <div style="width: 900px; height: 640px">
        <markdown-viewer
          :src="{ url: markdownFixtures[1].source, fileEncoding: 'utf-8' }"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="本地 Blob 内容（不发起请求）">
      <div style="width: 900px; height: 640px">
        <markdown-viewer
          :src="localMarkdownBlob"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div style="width: 900px; height: 640px">
        <markdown-viewer
          :src="markdownFixtures[0].source"
          :content-loader="prefixedLoader"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="空地址（error 事件）">
      <div style="width: 900px; height: 320px">
        <markdown-viewer src="" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div style="width: 900px; height: 320px">
        <markdown-viewer
          :src="brokenMarkdown"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>
  </Story>
</template>
