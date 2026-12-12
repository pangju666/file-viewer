<script lang="ts" setup>
import { ref } from "vue";
import { logEvent } from "histoire/client";
import FilePreview from "@/components/FilePreview.vue";
import type { FileItem } from "@/types/file.ts";

// 真实可访问样本，与各 viewer 的 story 保持一致（带 Access-Control-Allow-Origin: *）
const IMAGE = "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg";
const VIDEO = "https://vjs.zencdn.net/v/oceans.mp4";
const VTT = "https://vjs.zencdn.net/v/oceans.vtt";
const AUDIO = "https://disk.sample.cat/samples/wav/suzume_no_tojimari.wav";
const PDF = "https://disk.sample.cat/samples/pdf/sample-a4.pdf";
const DOCX = "https://disk.sample.cat/samples/docx/sample4.docx";
const XLSX = "https://disk.sample.cat/samples/xlsx/sample2.xlsx";
const MARKDOWN =
  "https://gist.githubusercontent.com/AlanDecode/7d31f3fac75b698ff1fa67240c56832b/raw/a75fc70d9e3efad92d67f009159add5c4ca2802d/Markdown-Demo.md";
const JSON = "https://disk.sample.cat/samples/json/sample-1.json";
const TEXT =
  "https://raw.githubusercontent.com/JeremyHeleine/Photo-Sphere-Viewer/refs/heads/master/README.md";
const DXF =
  "https://raw.githubusercontent.com/gdsestimating/three-dxf/refs/heads/master/sample/data/demo.dxf";
const MODEL = "https://threejs.org/examples/models/obj/male02/male02.obj";

// 每个样本只给 source + mimeType，由 FilePreview 自己按 mimeType 路由到对应 viewer
const fileFixtures: { label: string; file: FileItem }[] = [
  {
    label: "图片 · image/jpeg → ImageViewer",
    file: { name: "07akioni.jpeg", mimeType: "image/jpeg", source: IMAGE },
  },
  {
    label: "视频 · video/mp4 → VideoViewer",
    file: { name: "oceans.mp4", mimeType: "video/mp4", source: VIDEO },
  },
  {
    label: "音频 · audio/wav → AudioViewer",
    file: {
      name: "suzume_no_tojimari.wav",
      mimeType: "audio/wav",
      source: AUDIO,
      cover: IMAGE,
    },
  },
  {
    label: "PDF · application/pdf → PdfViewer",
    file: { name: "sample-a4.pdf", mimeType: "application/pdf", source: PDF },
  },
  {
    label: "PDF · 带 charset → PdfViewer（切掉参数后才命中）",
    file: {
      name: "sample-a4.pdf",
      mimeType: "application/pdf; charset=binary",
      source: PDF,
    },
  },
  {
    label: "Word · docx → OfficeViewer",
    file: {
      name: "sample4.docx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      source: DOCX,
    },
  },
  {
    label: "Excel · xlsx → OfficeViewer",
    file: {
      name: "sample2.xlsx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      source: XLSX,
    },
  },
  {
    label: "Markdown · text/x-web-markdown → MarkdownViewer",
    file: {
      name: "Markdown-Demo.md",
      mimeType: "text/x-web-markdown",
      source: MARKDOWN,
    },
  },
  {
    label: "JSON · application/json → JsonViewer",
    file: {
      name: "sample-1.json",
      mimeType: "application/json",
      source: JSON,
    },
  },
  {
    label: "纯文本 · text/plain → TextViewer（走 text/* 前缀匹配）",
    file: { name: "README.md", mimeType: "text/plain", source: TEXT },
  },
  {
    label: "DXF · image/vnd.dxf → DxfViewer",
    file: { name: "demo.dxf", mimeType: "image/vnd.dxf", source: DXF },
  },
  {
    label: "3D 模型 · model/obj → ModelViewer",
    file: { name: "male02.obj", mimeType: "model/obj", source: MODEL },
  },
  {
    label: "未知类型 · application/octet-stream → UnknownViewer",
    file: {
      name: "07akioni.jpeg",
      mimeType: "application/octet-stream",
      source: IMAGE,
    },
  },
];

// source 缺失，用于演示 loading-error 与 error 插槽
const emptyFile: FileItem = { name: "没有链接的文件.pdf", source: "" };

// 无效地址，用于演示 viewer 内部的 error 分支
const brokenPdf: FileItem = {
  name: "broken.pdf",
  mimeType: "application/pdf",
  source: "https://example.invalid/broken.pdf",
};

// Blob 输入：FilePreview 会自己 URL.createObjectURL 并在卸载时 revoke
const blobFile: FileItem = {
  name: "blob-sample.md",
  mimeType: "text/x-web-markdown",
  source: new File(
    ["# Blob 输入\n\n这个文件由 `new File(...)` 构造，没有真实地址。"],
    "blob-sample.md",
    { type: "text/x-web-markdown" },
  ),
};

// customViewerMatcher 的两种形态
const matcherList = ["application/octet-stream"];
const matcherFn = (file: FileItem): boolean =>
  (file.name ?? "").endsWith(".jpeg");

const previewRef = ref<InstanceType<typeof FilePreview> | null>(null);
const triggerSetError = (): void => {
  previewRef.value?.setError("父组件主动设置错误", new Error("demo-error"));
};

const onLoadingStart = (): void => logEvent("loading-start", undefined);
const onLoadingEnd = (): void => logEvent("loading-end", undefined);
const onLoadingError = (): void => logEvent("loading-error", undefined);
</script>

<template>
  <Story title="FilePreview 文件预览容器">
    <Variant v-for="item in fileFixtures" :key="item.label" :title="item.label">
      <div style="width: 900px; height: 600px">
        <file-preview
          :file="item.file"
          @loading-start="onLoadingStart"
          @loading-end="onLoadingEnd"
          @loading-error="onLoadingError"
        />
      </div>
    </Variant>

    <Variant title="enablePdf 关闭后同一份 PDF 落到 UnknownViewer">
      <div style="width: 900px; height: 480px">
        <file-preview
          :file="fileFixtures[3].file"
          :enable-pdf="false"
          @loading-start="onLoadingStart"
          @loading-end="onLoadingEnd"
          @loading-error="onLoadingError"
        />
      </div>
    </Variant>

    <Variant title="viewerProps 贯通 · 音频封面尺寸">
      <div style="width: 900px; height: 480px">
        <file-preview
          :file="fileFixtures[2].file"
          :viewer-props="{ audio: { coverSize: 320, coverObjectFit: 'cover' } }"
        />
      </div>
    </Variant>

    <Variant title="viewerProps 贯通 · 视频字幕与自动播放">
      <div style="width: 900px; height: 480px">
        <file-preview
          :file="fileFixtures[1].file"
          :viewer-props="{
            video: {
              autoplay: true,
              language: 'zh-CN',
              crossorigin: 'anonymous',
              subtitles: { src: VTT, label: 'English', default: true },
            },
          }"
        />
      </div>
    </Variant>

    <Variant title="customViewerMatcher 数组 + custom 插槽">
      <div style="width: 900px; height: 480px">
        <file-preview
          :file="fileFixtures[12].file"
          :custom-viewer-matcher="matcherList"
        >
          <template #custom="{ filename, fileUrl, mimeType }">
            <div
              style="
                display: flex;
                flex-direction: column;
                gap: 8px;
                padding: 24px;
                border: 1px dashed #999;
                border-radius: 8px;
              "
            >
              <div>命中 custom 插槽：{{ filename }}</div>
              <div>mimeType：{{ mimeType }}</div>
              <div style="word-break: break-all">{{ fileUrl }}</div>
            </div>
          </template>
        </file-preview>
      </div>
    </Variant>

    <Variant title="customViewerMatcher 函数（按扩展名）">
      <div style="width: 900px; height: 480px">
        <file-preview
          :file="fileFixtures[0].file"
          :custom-viewer-matcher="matcherFn"
        >
          <template #custom="{ filename }">
            <div
              style="padding: 24px; border: 1px dashed #999; border-radius: 8px"
            >
              matcher 返回 true，命中 {{ filename }}
            </div>
          </template>
        </file-preview>
      </div>
    </Variant>

    <Variant title="pdf 插槽（slot props 统一为 filename）">
      <div style="width: 900px; height: 520px">
        <file-preview :file="fileFixtures[4].file">
          <template #pdf="{ filename, mimeType, fileEncoding, fileUrl }">
            <div
              style="
                display: flex;
                flex-direction: column;
                gap: 8px;
                padding: 24px;
                border: 1px solid #999;
                border-radius: 8px;
              "
            >
              <div>filename：{{ filename }}</div>
              <div>mimeType：{{ mimeType }}</div>
              <div>fileEncoding：{{ fileEncoding }}</div>
              <div style="word-break: break-all">fileUrl：{{ fileUrl }}</div>
            </div>
          </template>
        </file-preview>
      </div>
    </Variant>

    <Variant title="error 插槽（source 缺失）">
      <div style="width: 900px; height: 360px">
        <file-preview :file="emptyFile">
          <template #error="{ reason, filename, error }">
            <div
              style="
                padding: 24px;
                border: 1px solid #f5222d;
                border-radius: 8px;
              "
            >
              <div>reason：{{ reason }}</div>
              <div>filename：{{ filename }}</div>
              <div>error：{{ error }}</div>
            </div>
          </template>
        </file-preview>
      </div>
    </Variant>

    <Variant title="error 插槽（viewer 加载失败）">
      <div style="width: 900px; height: 480px">
        <file-preview :file="brokenPdf" @loading-error="onLoadingError">
          <template #error="{ reason, filename }">
            <div
              style="
                padding: 24px;
                border: 1px solid #f5222d;
                border-radius: 8px;
              "
            >
              <div>reason：{{ reason }}</div>
              <div>filename：{{ filename }}</div>
            </div>
          </template>
        </file-preview>
      </div>
    </Variant>

    <Variant title="unknown 插槽">
      <div style="width: 900px; height: 360px">
        <file-preview :file="fileFixtures[12].file">
          <template #unknown="{ filename, mimeType }">
            <div
              style="padding: 24px; border: 1px dashed #999; border-radius: 8px"
            >
              暂不支持预览 {{ filename }}（{{ mimeType }}）
            </div>
          </template>
        </file-preview>
      </div>
    </Variant>

    <Variant title="Blob 输入（File 对象，自动 createObjectURL）">
      <div style="width: 900px; height: 360px">
        <file-preview :file="blobFile" @loading-start="onLoadingStart" />
      </div>
    </Variant>

    <Variant title="defineExpose 的 setError">
      <div
        style="
          display: flex;
          width: 900px;
          height: 480px;
          flex-direction: column;
          gap: 12px;
        "
      >
        <button style="align-self: flex-start" @click="triggerSetError">
          调用 setError
        </button>
        <file-preview
          ref="previewRef"
          :file="fileFixtures[9].file"
          @loading-error="onLoadingError"
        />
      </div>
    </Variant>
  </Story>
</template>
