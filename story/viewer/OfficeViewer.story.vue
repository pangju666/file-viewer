<script lang="ts" setup>
import { logEvent } from "histoire/client";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import type { FileItem } from "@/types/common.ts";
import { ref } from "vue";

// 真实可访问样本（带 Access-Control-Allow-Origin: *）
const officeFixtures = ref<FileItem[]>([
  {
    name: "Sample DOC",
    mimeType: "application/msword",
    source: "https://disk.sample.cat/samples/docx/sample5.doc",
  },
  {
    name: "Sample DOCX 4",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    source: "https://disk.sample.cat/samples/docx/sample4.docx",
  },
  {
    name: "Sample XLS 1",
    mimeType: "application/vnd.ms-excel",
    source: "https://disk.sample.cat/samples/xlsx/sample1.xls",
  },
  {
    name: "Sample XLSX 2",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    source: "https://disk.sample.cat/samples/xlsx/sample2.xlsx",
  },
  {
    name: "Sample PPT",
    mimeType: "application/vnd.ms-powerpoint",
    source: "https://disk.sample.cat/samples/pptx/file_example_PPT_1MB.ppt",
  },
  {
    name: "Sample PPTX 2 (with image)",
    mimeType:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    source: "https://disk.sample.cat/samples/pptx/sample2.pptx",
  },
]);

// 无效地址，用于演示 error 分支
const brokenOffice = "https://example.invalid/broken.docx";

const onReady = (): void => logEvent("ready", undefined);
const onError = (errorDescription?: string, errorCode?: number): void =>
  logEvent("error", { errorDescription, errorCode });
</script>

<template>
  <Story title="OfficeViewer Office 文档预览">
    <Variant
      v-for="item in officeFixtures"
      :key="item.name"
      :title="`${item.name}`"
    >
      <div style="width: 900px; height: 620px">
        <office-viewer
          :src="item.source as string"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="对象地址（OnlyOfficeUrl）">
      <div style="width: 900px; height: 620px">
        <office-viewer
          :src="{
            url: <string>officeFixtures[1].source,
            mimeType: <string>officeFixtures[1].mimeType,
          }"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="自定义 microsoftViewBaseUrl（op/view.aspx）">
      <div style="width: 900px; height: 620px">
        <office-viewer
          :src="officeFixtures[0].source as string"
          microsoft-view-base-url="https://view.officeapps.live.com/op/view.aspx"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="空地址（error 事件）">
      <div style="width: 900px; height: 320px">
        <office-viewer src="" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div style="width: 900px; height: 320px">
        <office-viewer :src="brokenOffice" @ready="onReady" @error="onError" />
      </div>
    </Variant>

    <Variant title="onlyOffice 模式未配置服务器（告警且不渲染预览）">
      <div style="width: 900px; height: 320px">
        <office-viewer
          :src="officeFixtures[0].source as string"
          mode="onlyOffice"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>
  </Story>
</template>
