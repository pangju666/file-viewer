<script lang="ts" setup>
import { logEvent } from "histoire/client";
import { isBlob } from "es-toolkit/predicate";
import TextViewer from "@/components/viewer/TextViewer.vue";

// 真实可访问样本（gist / GitHub raw，带 Access-Control-Allow-Origin: *）
const textFixtures = [
  {
    name: "Markdown示例文件",
    filename: "Markdown-Demo.md",
    mimeType: "text/plain",
    source:
      "https://gist.githubusercontent.com/AlanDecode/7d31f3fac75b698ff1fa67240c56832b/raw/a75fc70d9e3efad92d67f009159add5c4ca2802d/Markdown-Demo.md",
  },
  {
    name: "README",
    filename: "README.md",
    mimeType: "text/plain",
    source:
      "https://raw.githubusercontent.com/JeremyHeleine/Photo-Sphere-Viewer/refs/heads/master/README.md",
  },
];

// 无效地址，用于演示 error 分支
const brokenText = "https://example.invalid/broken.txt";

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error): void => logEvent("error", error);

// 自定义加载器：把行首补上行号，验证 contentLoader 走通
const numberedLoader = async (source: string | Blob): Promise<string> => {
  const text = isBlob(source) ? await source.text() : await (await fetch(source)).text();

  return text
    .split("\n")
    .map((line, index) => `${String(index + 1).padStart(3, " ")} | ${line}`)
    .join("\n");
};

// 本地 Blob 内容，直接传入无需发起网络请求
const localTextBlob = new Blob(
  [
    "# 纯文本预览\n\n这是一段直接通过 `Blob` 传入的文本，**无需发起网络请求**即可预览。",
  ],
  { type: "text/plain; charset=utf-8" },
);
</script>

<template>
  <Story title="TextViewer 纯文本预览">
    <Variant
      v-for="item in textFixtures"
      :key="item.filename"
      :title="`${item.name}（${item.filename}）`"
    >
      <div style="width: 760px; height: 420px">
        <text-viewer :src="item.source" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="对象地址（UrlWithFileEncoding）">
      <div style="width: 760px; height: 420px">
        <text-viewer
          :src="{ url: textFixtures[1].source, fileEncoding: 'utf-8' }"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="本地 Blob 内容（不发起请求）">
      <div style="width: 760px; height: 420px">
        <text-viewer :src="localTextBlob" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="自定义内容加载器（contentLoader）">
      <div style="width: 760px; height: 420px">
        <text-viewer
          :src="textFixtures[1].source"
          :content-loader="numberedLoader"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="空地址（error 事件）">
      <div style="width: 760px; height: 200px">
        <text-viewer src="" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div style="width: 760px; height: 200px">
        <text-viewer :src="brokenText" @ready="onReady" @error="onError" />
      </div>
    </Variant>
  </Story>
</template>
