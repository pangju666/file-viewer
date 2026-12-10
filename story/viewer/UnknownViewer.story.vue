<script setup lang="ts">
import { logEvent } from "histoire/client";
import UnknownViewer from "@/components/viewer/UnknownViewer.vue";

const filename = "季度经营分析-对外版.7z";
const mimeType = "application/x-7z-compressed";
const src = "blob:https://disk.sample.cat/0b9d2f1c-7e43-4a11-9f02-8c5d1e3a6b20";

const longFilename =
  "2026年第三季度经营分析报告（修订稿）-附件二-财务明细-对外发布版本.7z";
const longSrc =
  "blob:https://disk.sample.cat/2026/q3/quarterly-report-final-revision-2.7z?token=6f1c9a0d7e2b4a8f9c3d5e7a1b2c4d6e";

// 非 http/blob 协议，用于演示链接退化为纯文本
const unsafeSrc = "javascript:alert('xss')";

const onReady = (): void => logEvent("ready", undefined);
</script>

<template>
  <Story title="UnknownViewer 不支持预览">
    <Variant title="默认（仅提示标题）">
      <unknown-viewer @ready="onReady" />
    </Variant>

    <Variant title="完整信息">
      <unknown-viewer
        :filename="filename"
        :mime-type="mimeType"
        :src="src"
        @ready="onReady"
      />
    </Variant>

    <Variant title="自定义标题">
      <unknown-viewer
        title="该文件已加密，暂不支持预览"
        :filename="filename"
        :mime-type="mimeType"
        @ready="onReady"
      />
    </Variant>

    <Variant title="长文件名与长链接（截断 + tooltip）">
      <unknown-viewer
        :filename="longFilename"
        :mime-type="mimeType"
        :src="longSrc"
        @ready="onReady"
      />
    </Variant>

    <Variant title="状态 info">
      <unknown-viewer
        title="该格式暂未适配"
        status="info"
        :filename="filename"
        :mime-type="mimeType"
        @ready="onReady"
      />
    </Variant>

    <Variant title="非法链接（退化为纯文本）">
      <unknown-viewer :filename="filename" :src="unsafeSrc" @ready="onReady" />
    </Variant>
  </Story>
</template>
