import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import FileList from "@/components/FileList.vue";
import type { FileItem } from "@/types/common.ts";
import { mountBrowser } from "./mount.ts";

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

describe("FileList（浏览器挂载）", () => {
  it("本地 data 模式下按数组渲染对应数量的文件卡片并展示文件名", async () => {
    const wrapper = await mountBrowser(FileList, { props: { data } });
    await flushPromises();

    const cards = wrapper.findAll(".file-card");
    expect(cards).toHaveLength(2);
    expect(cards[0].text()).toContain("第一张图片");
    expect(cards[1].text()).toContain("第二张图片");
  });

  it("传入空数组时展示空状态", async () => {
    const wrapper = await mountBrowser(FileList, { props: { data: [] } });
    await flushPromises();

    expect(wrapper.findAll(".file-card")).toHaveLength(0);
    expect(wrapper.find(".n-empty, [class*='empty']").exists()).toBe(true);
  });
});
