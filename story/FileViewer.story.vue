<script lang="ts" setup>
import { logEvent } from "histoire/client";
import type { FileItem } from "@/types/file.ts";
import FileViewer from "@/components/FileViewer.vue";

const IMAGE = "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg";
const IMAGE_2 = "https://picsum.photos/seed/file-viewer-2/400/300";
const IMAGE_3 = "https://picsum.photos/seed/file-viewer-3/400/300";

const fileFixtures: FileItem[] = [
  {
    name: "07akioni.jpeg",
    type: { label: "图片", value: "image" },
    mimeType: "image/jpeg",
    source: IMAGE,
    cover: IMAGE,
    size: 253_710,
    tags: [{ value: "公开", type: "success" }],
  },
  {
    name: "oceans.mp4",
    type: { label: "视频", value: "video" },
    mimeType: "video/mp4",
    source: "https://vjs.zencdn.net/v/oceans.mp4",
    cover: IMAGE_2,
    size: 12_345_678,
  },
  {
    name: "sample-a4.pdf",
    type: "PDF",
    mimeType: "application/pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
    cover: IMAGE_3,
    size: 1_048_576,
  },
  {
    name: "sample4.docx",
    type: "Word",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    source: "https://disk.sample.cat/samples/docx/sample4.docx",
    size: 87_900,
  },
  {
    name: "sample2.xlsx",
    type: "Excel",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    source: "https://disk.sample.cat/samples/xlsx/sample2.xlsx",
    size: 45_120,
  },
];

// onLoad 分页：每页 3 条，模拟后端
const pagedFixtures: FileItem[] = Array.from({ length: 12 }, (_, index) => ({
  name: `archive-${String(index + 1).padStart(2, "0")}.pdf`,
  type: "PDF",
  mimeType: "application/pdf",
  source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
  size: 1024 * 300 * (index + 1),
}));

const loadPage = async (
  page: number,
  types: string[],
  keyword?: string,
): Promise<FileItem[]> => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  logEvent("onLoad", { page, types, keyword });
  const filtered = pagedFixtures.filter(
    (item) => !keyword || (item.name ?? "").includes(keyword),
  );
  const start = (page - 1) * 3;
  return filtered.slice(start, start + 3);
};

// 自定义类型识别：按扩展名回填 MIME
const detectFileType = (file: FileItem): Promise<string> =>
  Promise.resolve(
    file.name?.endsWith(".pdf")
      ? "application/pdf"
      : "application/octet-stream",
  );

const onLoadingStart = (): void => logEvent("loading-start", undefined);
const onLoadingEnd = (): void => logEvent("loading-end", undefined);
const onLoadingError = (): void => logEvent("loading-error", undefined);
const onClickFile = (file: FileItem): void => logEvent("click-file", file.name);
</script>

<template>
  <Story title="FileViewer 文件查看器（列表 + 预览分栏）">
    <Variant title="基础列表 + 预览（默认分栏 0.8）">
      <div style="width: 100%; height: 640px">
        <file-viewer
          :data="fileFixtures"
          @loading-start="onLoadingStart"
          @loading-end="onLoadingEnd"
          @loading-error="onLoadingError"
          @click-file="onClickFile"
        />
      </div>
    </Variant>

    <Variant title="服务端分页 onLoad">
      <div style="width: 100%; height: 640px">
        <file-viewer :on-load="loadPage" title="服务端分页" />
      </div>
    </Variant>

    <Variant title="自定义 detectFileType 回填 MIME">
      <div style="width: 100%; height: 640px">
        <file-viewer
          :data="fileFixtures"
          :detect-file-type="detectFileType"
          title="自定义类型识别"
        />
      </div>
    </Variant>

    <Variant title="关闭内置 loading 遮罩">
      <div style="width: 100%; height: 640px">
        <file-viewer
          :data="fileFixtures"
          :show-loading="false"
          title="无遮罩"
        />
      </div>
    </Variant>

    <Variant title="分栏比例 0.6（右侧预览更宽）">
      <div style="width: 100%; height: 640px">
        <file-viewer
          :data="fileFixtures"
          :default-split-size="0.6"
          :min-split-size="0.2"
          :max-split-size="0.8"
          title="自定义分栏"
        />
      </div>
    </Variant>

    <Variant title="关闭图片预览（图片落到 UnknownViewer）">
      <div style="width: 100%; height: 640px">
        <file-viewer :data="fileFixtures" :enable-image="false" />
      </div>
    </Variant>
  </Story>
</template>
