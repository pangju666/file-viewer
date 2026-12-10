<script setup lang="ts">
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";

const filename = "季度经营分析-对外版.pptx";
const mimeType =
  "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const src = "https://disk.sample.cat/files/quarterly-report.pptx";

const longFilename =
  "2026年第三季度经营分析报告（修订稿）-附件二-财务明细-对外发布版本.pptx";
const longSrc =
  "https://disk.sample.cat/files/2026/q3/quarterly-report-final-revision-2.pptx?token=6f1c9a0d7e2b4a8f9c3d5e7a1b2c4d6e";

// 非 http/blob 协议，用于演示链接退化为纯文本
const unsafeSrc = "javascript:alert('xss')";
</script>

<template>
  <Story title="ErrorViewer 预览失败">
    <Variant title="仅标题（默认）">
      <error-viewer />
    </Variant>

    <Variant title="完整信息">
      <error-viewer
        reason="该文件格式暂不支持预览"
        :filename="filename"
        :mime-type="mimeType"
        :src="src"
      />
    </Variant>

    <Variant title="长文件名与长链接（截断 + tooltip）">
      <error-viewer
        :filename="longFilename"
        :mime-type="mimeType"
        :src="longSrc"
      />
    </Variant>

    <Variant title="状态 404（文件不存在）">
      <error-viewer
        reason="文件不存在"
        status="404"
        :filename="filename"
        :src="longSrc"
      />
    </Variant>

    <Variant title="状态 500（服务异常）">
      <error-viewer
        reason="文件服务暂时不可用"
        status="500"
        :filename="filename"
        :src="src"
      />
    </Variant>

    <Variant title="非法链接（退化为纯文本）">
      <error-viewer :filename="filename" :src="unsafeSrc" />
    </Variant>
  </Story>
</template>
