<script lang="ts" setup>
import { logEvent } from "histoire/client";
import PdfViewer from "@/components/viewer/PdfViewer.vue";

// 真实可访问样本（带 Access-Control-Allow-Origin: *）
const pdfFixtures = [
  {
    name: "Sample A4 PDF",
    filename: "sample-a4.pdf",
    mimeType: "application/pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
  },
  {
    name: "Sample PDF with fit size images",
    filename: "sample-images-fit.pdf",
    mimeType: "application/pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-images-fit.pdf",
  },
  {
    name: "Sample Multilingual Texts PDF",
    filename: "sample-multilingual-text.pdf",
    mimeType: "application/pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-multilingual-text.pdf",
  },
];

// 无效地址，用于演示 error 分支
const brokenPdf = "https://example.invalid/broken.pdf";

const onReady = (): void => logEvent("ready", undefined);
const onError = (errorDescription?: string, errorCode?: number): void =>
  logEvent("error", { errorDescription, errorCode });
</script>

<template>
  <Story title="PdfViewer PDF 预览">
    <Variant
      v-for="item in pdfFixtures"
      :key="item.filename"
      :title="`${item.name}（${item.filename}）`"
    >
      <div style="width: 900px; height: 680px">
        <pdf-viewer :src="item.source" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="对象地址（PdfUrl）">
      <div style="width: 900px; height: 680px">
        <pdf-viewer
          :src="{ url: pdfFixtures[2].source }"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="空地址（error 事件）">
      <div style="width: 900px; height: 320px">
        <pdf-viewer src="" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div style="width: 900px; height: 320px">
        <pdf-viewer :src="brokenPdf" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="onlyOffice 模式未配置服务器（告警并回落 pdf.js）">
      <div style="width: 900px; height: 680px">
        <pdf-viewer
          :src="pdfFixtures[0].source"
          mode="onlyOffice"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>
  </Story>
</template>
