<script lang="ts" setup>
import { logEvent } from "histoire/client";
import type { FileItem, FileTag } from "@/types/file.ts";
import FileList from "@/components/FileList.vue";

// 真实可访问样本，与其它 story 保持一致
const IMAGE = "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg";
const IMAGE_2 = "https://picsum.photos/seed/file-list-2/400/300";
const IMAGE_3 = "https://picsum.photos/seed/file-list-3/400/300";
const IMAGE_4 = "https://picsum.photos/seed/file-list-4/400/300";
const IMAGE_5 = "https://picsum.photos/seed/file-list-5/400/300";
const BROKEN = "https://example.invalid/cover-not-found.png";

// 基础样本：覆盖类型、标签、描述、尺寸、封面的全部可选字段
const fileFixtures: FileItem[] = [
  {
    name: "07akioni.jpeg",
    type: { label: "图片", value: "image" },
    mimeType: "image/jpeg",
    source: IMAGE,
    cover: IMAGE,
    size: 253_710,
    tags: [
      { value: "公开", type: "success" },
      { value: "已审核", type: "primary" },
    ],
    descriptions: [
      { name: "上传者", value: "pangju666" },
      { name: "上传时间", value: "2026-12-11 09:30" },
    ],
  },
  {
    name: "oceans.mp4",
    type: { label: "视频", value: "video" },
    mimeType: "video/mp4",
    source: "https://vjs.zencdn.net/v/oceans.mp4",
    cover: IMAGE_2,
    size: 12_345_678,
    tags: [{ value: "大文件", type: "warning" } as FileTag],
    descriptions: [{ name: "时长", value: "46s" }],
  },
  {
    name: "suzume_no_tojimari.wav",
    type: { label: "音频", value: "audio" },
    mimeType: "audio/wav",
    source: "https://disk.sample.cat/samples/wav/suzume_no_tojimari.wav",
    cover: IMAGE_3,
    size: 3_600_000,
  },
  {
    name: "sample-a4.pdf",
    type: "PDF",
    mimeType: "application/pdf",
    source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
    cover: IMAGE_4,
    size: 1_048_576,
    tags: ["合同", "只读"],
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
    tags: [{ value: "待归档", type: "info" }],
  },
  {
    name: "demo.dxf",
    type: "DXF",
    mimeType: "image/vnd.dxf",
    source:
      "https://raw.githubusercontent.com/gdsestimating/three-dxf/refs/heads/master/sample/data/demo.dxf",
    size: 2_048_000,
  },
  {
    name: "male02.obj",
    type: "3D 模型",
    mimeType: "model/obj",
    source: "https://threejs.org/examples/models/obj/male02/male02.obj",
    size: 6_500_000,
    descriptions: [
      { name: "面数", value: "约 12 万" },
      { name: "材质", value: "含贴图" },
    ],
  },
  {
    name: "文件封面地址失效.png",
    type: "图片",
    source: IMAGE_5,
    cover: BROKEN,
    size: 102_400,
  },
  {
    name: "没有 size 的文件.txt",
    type: "文本",
    mimeType: "text/plain",
    source: "https://example.com/no-size.txt",
  },
];

// 供 types 属性使用：直接给类型清单，不再从 data 推导
const typeOptions = ["图片", "视频", "音频", "PDF", "Word", "Excel"];

// 大量数据，用于验证滚动加载与去重后的类型下拉
const largeFixtures: FileItem[] = Array.from({ length: 40 }, (_, index) => ({
  name: `report-${String(index + 1).padStart(2, "0")}.pdf`,
  type: index % 3 === 0 ? "PDF" : index % 3 === 1 ? "Excel" : "Word",
  mimeType: "application/pdf",
  source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
  cover: index % 4 === 0 ? IMAGE_2 : IMAGE_4,
  size: 1024 * (index + 1) * 13,
  tags: index % 5 === 0 ? ["自动扫描"] : undefined,
}));

// onLoad 分页：模拟后端，每页 6 条，支持关键词与类型过滤
const pagedFixtures: FileItem[] = Array.from({ length: 30 }, (_, index) => ({
  name: `archive-${String(index + 1).padStart(2, "0")}.${index % 2 === 0 ? "pdf" : "docx"}`,
  type: index % 2 === 0 ? "PDF" : "Word",
  mimeType:
    index % 2 === 0
      ? "application/pdf"
      : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  source: "https://disk.sample.cat/samples/pdf/sample-a4.pdf",
  cover: IMAGE_3,
  size: 1024 * 300 * (index + 1),
}));

const PAGE_SIZE = 6;

const loadPage = async (
  page: number,
  types: string[],
  keyword?: string,
): Promise<FileItem[]> => {
  await new Promise((resolve) => setTimeout(resolve, 400));
  logEvent("onLoad", { page, types, keyword });

  const filtered = pagedFixtures.filter((item) => {
    const matchedType =
      types.length === 0 ||
      (typeof item.type === "string" && types.includes(item.type));
    const matchedKeyword =
      !keyword || (item.name ?? "").toLowerCase().includes(keyword);
    return matchedType && matchedKeyword;
  });

  const start = (page - 1) * PAGE_SIZE;
  return filtered.slice(start, start + PAGE_SIZE);
};

// 自定义筛选：只看带标签的文件
const taggedFilter = (
  file: FileItem,
  types: string[],
  keyword?: string,
): boolean => {
  const hasTags = Array.isArray(file.tags) && file.tags.length > 0;
  const matchedType =
    types.length === 0 ||
    (typeof file.type === "string"
      ? types.includes(file.type)
      : types.includes(file.type?.value ?? ""));
  const matchedKeyword =
    !keyword || (file.name ?? "").toLowerCase().includes(keyword);
  return hasTags && matchedType && matchedKeyword;
};

const onCustomDownload = (file: FileItem): void => {
  logEvent("customDownload", { name: file.name, source: file.source });
};

const onClickFile = (file: FileItem): void => {
  logEvent("click-file", { name: file.name });
};
</script>

<template>
  <Story title="FileList 文件列表">
    <Variant title="基础列表（data 直出）">
      <div style="width: 900px; height: 760px">
        <file-list
          :data="fileFixtures"
          title="全部文件"
          @click-file="onClickFile"
        />
      </div>
    </Variant>

    <Variant title="指定 types（类型下拉来自 types 而非 data）">
      <div style="width: 900px; height: 760px">
        <file-list :data="fileFixtures" :types="typeOptions" title="指定类型" />
      </div>
    </Variant>

    <Variant title="自定义 filter（只看带标签的文件）">
      <div style="width: 900px; height: 620px">
        <file-list
          :data="fileFixtures"
          :filter="taggedFilter"
          title="自定义筛选"
        />
      </div>
    </Variant>

    <Variant title="分页 onLoad + 关键词/类型联动">
      <div style="width: 900px; height: 620px">
        <file-list :on-load="loadPage" :cover-height="140" title="服务端分页" />
      </div>
    </Variant>

    <Variant title="自定义下载 customDownload">
      <div style="width: 900px; height: 620px">
        <file-list
          :data="fileFixtures"
          :custom-download="onCustomDownload"
          title="自定义下载"
        />
      </div>
    </Variant>

    <Variant title="紧凑模式（不显示封面/描述/标签/搜索）">
      <div style="width: 900px; height: 620px">
        <file-list
          :data="fileFixtures"
          :show-cover="false"
          :show-descriptions="false"
          :show-tags="false"
          :show-search="false"
          :cover-height="120"
          title="紧凑模式"
        />
      </div>
    </Variant>

    <Variant title="封面懒加载 + 占位图 + 错误兜底">
      <div style="width: 900px; height: 620px">
        <file-list
          :data="fileFixtures"
          cover-lazy
          :cover-height="150"
          title="懒加载封面"
        />
      </div>
    </Variant>

    <Variant title="封面比例对比（fill / contain / cover）">
      <div style="width: 900px; height: 620px">
        <file-list
          :data="fileFixtures.slice(0, 4)"
          cover-object-fit="cover"
          :cover-height="180"
          title="coverObjectFit = cover"
        />
      </div>
    </Variant>

    <Variant title="空列表">
      <div style="width: 900px; height: 420px">
        <file-list :data="[]" title="空列表" />
      </div>
    </Variant>

    <Variant title="大量数据（40 条，滚动 + 类型去重）">
      <div style="width: 900px; height: 620px">
        <file-list :data="largeFixtures" :cover-height="120" title="大量数据" />
      </div>
    </Variant>

    <Variant title="隐藏标题/搜索/筛选">
      <div style="width: 900px; height: 560px">
        <file-list
          :data="fileFixtures"
          :show-title="false"
          :show-search="false"
          :show-filter="false"
          :show-back-top="false"
        />
      </div>
    </Variant>

    <Variant title="cardSize = medium + 无边框 hoverable">
      <div style="width: 900px; height: 620px">
        <file-list
          :data="fileFixtures.slice(0, 4)"
          card-size="medium"
          :card-bordered="false"
          title="medium 卡片"
        />
      </div>
    </Variant>
  </Story>
</template>
