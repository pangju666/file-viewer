import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { NTabs } from "naive-ui";
// 预热子 viewer 依赖模块，使动态 import 命中缓存
import "viewerjs";
import "viewerjs/dist/viewer.css";
import FileViewer from "@/components/FileViewer.vue";
import FilePreview from "@/components/FilePreview.vue";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import UnknownViewer from "@/components/viewer/UnknownViewer.vue";
import TextViewer from "@/components/viewer/TextViewer.vue";
import type { FileItem } from "@/types/common.ts";
import { textFixtures } from "../fixtures/text.ts";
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
        data,
        // 关闭 FilePreview 全量外部依赖预热，避免未决动态 import 跨用例累积
        previewOptions: { preloadModules: false },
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
    await waitFor(
      () => expect(wrapper.findComponent(ImageViewer).exists()).toBe(true),
      { timeout: 5000 },
    );

    const clickEvents = wrapper.emitted("click-file");
    expect(clickEvents).toHaveLength(1);
    const clicked = clickEvents?.[0]?.[0] as FileItem;
    expect(clicked.id).toBe(data[0].id);
    expect(clicked.name).toBe(data[0].name);
  });

  it("多标签模式下点击两张文件生成两个预览面板，标签标题对应文件名", async () => {
    const wrapper = await mountBrowser(FileViewer, {
      props: {
        data,
        previewOptions: { preloadModules: false },
      },
    });
    await flushPromises();

    const cards = wrapper.findAll(".file-card");

    await cards[0].findAll("button")[0].trigger("click");
    await flushPromises();
    await waitFor(() =>
      expect(wrapper.findAllComponents(FilePreview)).toHaveLength(1),
    );

    await cards[1].findAll("button")[0].trigger("click");
    await flushPromises();
    await waitFor(() =>
      expect(wrapper.findAllComponents(FilePreview)).toHaveLength(2),
    );

    const previews = wrapper.findAllComponents(FilePreview);
    const previewNames = previews.map(
      (panel) => (panel.props("source") as FileItem).name,
    );
    expect(previewNames).toEqual(["第一张图片", "第二张图片"]);
  });

  it("showTabs=false 单预览模式下切换文件只保留一个预览面板", async () => {
    const wrapper = await mountBrowser(FileViewer, {
      props: {
        data,
        showTabs: false,
        previewOptions: { preloadModules: false },
      },
    });
    await flushPromises();

    const cards = wrapper.findAll(".file-card");

    await cards[0].findAll("button")[0].trigger("click");
    await flushPromises();
    await waitFor(() =>
      expect(wrapper.findAllComponents(FilePreview)).toHaveLength(1),
    );

    await cards[1].findAll("button")[0].trigger("click");
    await flushPromises();
    await waitFor(() =>
      expect(wrapper.findAllComponents(FilePreview)).toHaveLength(1),
    );
  });

  it("data 为空时不渲染文件卡片与预览面板", async () => {
    const wrapper = await mountBrowser(FileViewer, {
      props: { data: [], previewOptions: { preloadModules: false } },
    });
    await flushPromises();

    expect(wrapper.findAll(".file-card")).toHaveLength(0);
    expect(wrapper.findComponent(FilePreview).exists()).toBe(false);
  });

  it("未知类型文件点击后进入 UnknownViewer 兜底预览", async () => {
    const unknown: FileItem = {
      id: "u-1",
      name: "未知.bin",
      originalName: "unknown.bin",
      source: "data:application/octet-stream;base64,AAAA",
      mimeType: "application/x-unknown-custom",
    };
    const wrapper = await mountBrowser(FileViewer, {
      props: { data: [unknown], previewOptions: { preloadModules: false } },
    });
    await flushPromises();

    const cards = wrapper.findAll(".file-card");
    await cards[0].findAll("button")[0].trigger("click");
    await flushPromises();

    await waitFor(() =>
      expect(wrapper.findComponent(UnknownViewer).exists()).toBe(true),
    );
  });

  it("自定义 list 插槽内容落位且不渲染默认文件列表", async () => {
    const wrapper = await mountBrowser(FileViewer, {
      props: { data, previewOptions: { preloadModules: false } },
      slots: { list: '<div class="custom-list">自定义列表区</div>' },
    });
    await flushPromises();

    expect(wrapper.find(".custom-list").exists()).toBe(true);
    expect(wrapper.find(".file-card").exists()).toBe(false);
  });

  it("preview 插槽替换默认预览面板并接收文件作用域", async () => {
    const wrapper = await mountBrowser(FileViewer, {
      props: {
        data,
        showLoading: false,
        previewOptions: { preloadModules: false },
      },
      slots: {
        preview: '<div class="custom-preview">{{ file.name }}</div>',
      },
    });
    await flushPromises();

    const cards = wrapper.findAll(".file-card");
    await cards[0].findAll("button")[0].trigger("click");
    await flushPromises();

    expect(wrapper.findComponent(FilePreview).exists()).toBe(false);
    await waitFor(() => expect(wrapper.find(".custom-preview").exists()).toBe(true));
    expect(wrapper.find(".custom-preview").text()).toBe(data[0].name);
  });

  it("多标签下关闭已打开的标签后仅移除对应面板", async () => {
    const wrapper = await mountBrowser(FileViewer, {
      props: { data, previewOptions: { preloadModules: false } },
    });
    await flushPromises();

    const cards = wrapper.findAll(".file-card");
    await cards[0].findAll("button")[0].trigger("click");
    await flushPromises();
    await waitFor(() => expect(wrapper.findAllComponents(FilePreview)).toHaveLength(1));

    await cards[1].findAll("button")[0].trigger("click");
    await flushPromises();
    await waitFor(() => expect(wrapper.findAllComponents(FilePreview)).toHaveLength(2));

    const tabs = wrapper.findComponent(NTabs);
    tabs.vm.$emit("close", data[0].id);
    await flushPromises();
    await waitFor(() => expect(wrapper.findAllComponents(FilePreview)).toHaveLength(1));

    const remaining = wrapper.findComponent(FilePreview).props("source") as FileItem;
    expect(remaining.id).toBe(data[1].id);
  });

  it("纯文本文件经列表点击后路由到 TextViewer", async () => {
    const text: FileItem = { ...textFixtures[0] };
    const wrapper = await mountBrowser(FileViewer, {
      props: { data: [text], previewOptions: { preloadModules: false } },
    });
    await flushPromises();

    const cards = wrapper.findAll(".file-card");
    await cards[0].findAll("button")[0].trigger("click");
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(TextViewer).exists()).toBe(true),
      { timeout: 5000 },
    );
  });
});
