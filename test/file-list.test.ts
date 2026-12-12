import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import FileList from "@/components/FileList.vue";
import type { FileItem } from "@/types/file.ts";

const NInputStub = {
  name: "Input",
  props: ["value", "placeholder", "round"],
  emits: ["update:value"],
  template: '<div class="n-input-stub" />',
};

const NSelectStub = {
  name: "Select",
  props: ["value", "options", "multiple", "placeholder"],
  emits: ["update:value"],
  template: '<div class="n-select-stub" />',
};

const NCardStub = {
  name: "Card",
  template: `<div class="n-card-stub">
    <slot name="header" />
    <slot name="header-extra" />
    <slot name="cover" />
    <slot />
    <slot name="footer" />
    <slot name="action" />
  </div>`,
};

const NImageStub = {
  name: "Image",
  props: ["src", "lazy", "objectFit", "height"],
  template:
    '<div class="n-image-stub"><slot name="placeholder" /><slot name="error" /></div>',
};

const NSkeletonStub = {
  name: "Skeleton",
  template: '<div class="n-skeleton-stub" />',
};

const NEmptyStub = {
  name: "Empty",
  props: ["description"],
  template: '<div class="n-empty-stub" />',
};

const NInfiniteScrollStub = {
  name: "InfiniteScroll",
  emits: ["load"],
  template: '<div class="n-infinite-stub"><slot /></div>',
};

const passthroughStub = (name: string) => ({
  name,
  template: `<div class="stub-${name}" />`,
});

const NIconStub = {
  name: "Icon",
  props: ["size", "component"],
  template: '<div class="n-icon-stub"><slot /></div>',
};

// naive-ui 组件的 name 是去掉 N 前缀后的名字（如 Input / Select），
// 因此 stubs 的键必须用这些真实 name 才能替换成功。
const stubs = {
  Input: NInputStub,
  Select: NSelectStub,
  Card: NCardStub,
  Image: NImageStub,
  Skeleton: NSkeletonStub,
  Empty: NEmptyStub,
  InfiniteScroll: NInfiniteScrollStub,
  Icon: NIconStub,
  Tag: passthroughStub("Tag"),
  Space: passthroughStub("Space"),
  Button: passthroughStub("Button"),
  Ellipsis: passthroughStub("Ellipsis"),
  BackTop: passthroughStub("BackTop"),
};

const fileItem = (
  name: string,
  type?: FileItem["type"],
  size?: number,
): FileItem => ({
  name,
  type,
  size,
  source: "https://example.com/file.txt",
  mimeType: "text/plain",
});

type Exposed = { refreshData: () => void };

describe("FileList", () => {
  it("从 data 推导类型选项时去重", async () => {
    const wrapper = mount(FileList, {
      props: {
        data: [
          fileItem("a.txt", "文本"),
          fileItem("b.txt", "文本"),
          fileItem("c.json", "数据"),
        ],
      },
      global: { stubs },
    });
    await flushPromises();

    const options = wrapper.findComponent(NSelectStub).props("options") as {
      label: string;
      value: string;
    }[];

    expect(options).toEqual([
      { label: "文本", value: "文本" },
      { label: "数据", value: "数据" },
    ]);
  });

  it("空列表只显示空状态，不再叠加没有更多了", async () => {
    const wrapper = mount(FileList, {
      props: { data: [] },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".n-empty-stub").exists()).toBe(true);
    expect(wrapper.text()).not.toContain("没有更多了");
  });

  it("按文件名筛选", async () => {
    const wrapper = mount(FileList, {
      props: { data: [fileItem("alpha.txt"), fileItem("beta.txt")] },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.findAll(".n-card-stub")).toHaveLength(2);

    wrapper.findComponent(NInputStub).vm.$emit("update:value", "alpha");
    (wrapper.vm as unknown as Exposed).refreshData();
    await flushPromises();

    expect(wrapper.findAll(".n-card-stub")).toHaveLength(1);
  });

  it("按类型筛选", async () => {
    const wrapper = mount(FileList, {
      props: {
        data: [fileItem("a.txt", "文本"), fileItem("b.json", "数据")],
      },
      global: { stubs },
    });
    await flushPromises();

    wrapper.findComponent(NSelectStub).vm.$emit("update:value", ["数据"]);
    await flushPromises();

    expect(wrapper.findAll(".n-card-stub")).toHaveLength(1);
  });

  it("开启 coverLazy 时错误兜底仍然生效", async () => {
    const wrapper = mount(FileList, {
      props: {
        data: [{ ...fileItem("a.txt"), cover: "https://example.com/c.png" }],
        coverLazy: true,
      },
      global: { stubs },
    });
    await flushPromises();

    const card = wrapper.find(".n-card-stub");

    expect(card.findAll(".n-icon-stub")).toHaveLength(2);
  });

  it("没有封面时不请求相对路径 cover，直接渲染图标", async () => {
    const wrapper = mount(FileList, {
      props: { data: [fileItem("no-cover.txt")] },
      global: { stubs },
    });
    await flushPromises();

    const card = wrapper.find(".n-card-stub");

    expect(card.find(".n-image-stub").exists()).toBe(false);
    expect(card.findAll(".n-icon-stub")).toHaveLength(1);
  });

  it("onLoad 失败时收敛 loading 并只记录日志", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const onLoad = vi.fn(async () => {
      throw new Error("网络异常");
    });

    const wrapper = mount(FileList, {
      props: { onLoad },
      global: { stubs },
    });
    await flushPromises();

    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalled();
    expect(wrapper.find(".n-skeleton-stub").exists()).toBe(false);
  });

  it("滚动加载沿用已提交的关键词而不是输入框里的草稿", async () => {
    const onLoad = vi.fn(
      async (page: number, types: string[], keyword?: string) => [
        fileItem(`p${page}-${keyword ?? "none"}.txt`),
      ],
    );

    const wrapper = mount(FileList, {
      props: { onLoad },
      global: { stubs },
    });
    await flushPromises();

    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(onLoad.mock.calls[0][2]).toBeUndefined();

    wrapper.findComponent(NInputStub).vm.$emit("update:value", "draft");
    wrapper.findComponent(NInfiniteScrollStub).vm.$emit("load");
    await flushPromises();

    expect(onLoad).toHaveBeenCalledTimes(2);
    expect(onLoad.mock.calls[1][2]).toBeUndefined();
  });
});
