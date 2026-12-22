import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
// 预热子 viewer 依赖模块，使动态 import 命中缓存
import "viewerjs";
import "viewerjs/dist/viewer.css";
import FileViewer from "@/components/FileViewer.vue";
import FilePreview from "@/components/FilePreview.vue";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import type { FileItem } from "@/types/common.ts";
import { mountBrowser, waitFor } from "./mount.ts";

const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const data: FileItem[] = [
  {
    id: "file-1",
    name: "第一张图片",
    originalName: "one.png",
    source: PNG_DATA_URL,
    mimeType: "image/png",
  },
  {
    id: "file-2",
    name: "第二张图片",
    originalName: "two.png",
    source: PNG_DATA_URL,
    mimeType: "image/png",
  },
];

describe("FileViewer（浏览器挂载）", () => {
  it("初始仅渲染列表，点击卡片后在预览区打开对应文件", async () => {
    const wrapper = await mountBrowser(FileViewer, {
      props: {
        // 关闭全量外部依赖预热，避免未决动态 import 跨用例累积
        preloadModules: false,
        data,
      },
    });
    await flushPromises();

    const cards = wrapper.findAll(".file-card");
    expect(cards).toHaveLength(2);
    // 尚未选中文件：预览区为空
    expect(wrapper.findComponent(FilePreview).exists()).toBe(false);

    // 点击卡片「查看」按钮触发 click-file
    const viewButton = cards[0].findAll("button")[0];
    await viewButton.trigger("click");
    await flushPromises();

    await waitFor(() =>
      expect(wrapper.findComponent(FilePreview).exists()).toBe(true),
    );
    await waitFor(() =>
      expect(wrapper.findComponent(ImageViewer).exists()).toBe(true),
    );
  });
});
