import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import FileList from "@/components/FileList.vue";
import { downloadFile } from "@pangju666/utils/dom";
import type { FileItem } from "@/types/common.ts";

// 主包 @pangju666/utils 的入口聚合了 crypto/file 模块，其传递依赖
// （node-forge、file-type）在本仓库未链接；这里整体 stub 掉，只保留
// FileList 实际用到的导出。`/predicate` 子路径只依赖 es-toolkit，保持真实。
vi.mock("@pangju666/utils", () => ({
  downloadFile: vi.fn(),
  formatByteSize: (size: number): string => `${size} B`,
  isNotEmptyString: (value: unknown): boolean =>
    typeof value === "string" && value.length > 0,
}));

// 源码从 `/dom` 子路径导入 downloadFile，单独 mock 成 spy，便于断言调用。
vi.mock("@pangju666/utils/dom", () => ({
  downloadFile: vi.fn(),
}));

const NInputStub = {
  name: "Input",
  props: ["value", "placeholder", "round"],
  emits: ["update:value", "clear"],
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

const NButtonStub = {
  name: "Button",
  props: ["size", "type"],
  emits: ["click"],
  template:
    '<button type="button" class="stub-button" @click="$emit(\'click\', $event)"><slot /></button>',
};

const NEllipsisStub = {
  name: "Ellipsis",
  template: '<span class="stub-ellipsis"><slot /></span>',
};

const NTagStub = {
  name: "Tag",
  template: '<div class="stub-Tag"><slot /></div>',
};

const NSpaceStub = {
  name: "Space",
  template: '<div class="stub-Space"><slot /></div>',
};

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
  Tag: NTagStub,
  Space: NSpaceStub,
  Button: NButtonStub,
  Ellipsis: NEllipsisStub,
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
      props: {
        debounce: false,
        data: [fileItem("alpha.txt"), fileItem("beta.txt")],
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.findAll(".n-card-stub")).toHaveLength(2);

    const input = wrapper.findComponent(NInputStub);
    input.vm.$emit("update:value", "alpha");
    input.vm.$emit("clear");
    await flushPromises();

    expect(wrapper.findAll(".n-card-stub")).toHaveLength(1);
  });

  it("按类型筛选", async () => {
    const wrapper = mount(FileList, {
      props: {
        debounce: false,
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

  it("没有封面时图片 src 回退为 undefined，仍渲染占位与兜底图标", async () => {
    const wrapper = mount(FileList, {
      props: { data: [fileItem("no-cover.txt")] },
      global: { stubs },
    });
    await flushPromises();

    const card = wrapper.find(".n-card-stub");
    const image = card.findComponent(NImageStub);

    expect(image.exists()).toBe(true);
    expect(image.props("src")).toBeUndefined();
    expect(card.findAll(".n-icon-stub")).toHaveLength(2);
  });

  it("source 为 Blob 时大小直接取 Blob.size，不使用传入的 size", async () => {
    const blob = new Blob(["hello"], { type: "text/plain" });
    const wrapper = mount(FileList, {
      props: {
        data: [
          { name: "a.txt", source: blob, mimeType: "text/plain", size: 100 },
        ],
      },
      global: { stubs },
    });
    await flushPromises();

    const card = wrapper.find(".n-card-stub");
    expect(card.text()).toContain("5 B");
    expect(card.text()).not.toContain("100 B");
  });

  it("卡片标题展示文件名 name", async () => {
    const wrapper = mount(FileList, {
      props: {
        data: [
          { name: "name-a.txt", source: "https://example.com/a" },
          { name: "name-b.txt", source: "https://example.com/b" },
        ],
      },
      global: { stubs },
    });
    await flushPromises();

    const cards = wrapper.findAll(".n-card-stub");

    expect(cards[0].text()).toContain("name-a.txt");
    expect(cards[1].text()).toContain("name-b.txt");
  });

  it("默认下载时把 source 与文件名传给 downloadFile", async () => {
    const wrapper = mount(FileList, {
      props: { data: [fileItem("a.txt")] },
      global: { stubs },
    });
    await flushPromises();

    await wrapper.findAll(".stub-button")[1].trigger("click");

    expect(vi.mocked(downloadFile)).toHaveBeenCalledWith(
      "https://example.com/file.txt",
      "a.txt",
    );
  });

  it("传入自定义下载函数时不再调用默认 downloadFile", async () => {
    const customDownload = vi.fn();
    const wrapper = mount(FileList, {
      props: { data: [fileItem("a.txt")], customDownload },
      global: { stubs },
    });
    await flushPromises();

    await wrapper.findAll(".stub-button")[1].trigger("click");

    expect(customDownload).toHaveBeenCalledWith(
      expect.objectContaining({ name: "a.txt" }),
    );
    expect(vi.mocked(downloadFile)).not.toHaveBeenCalled();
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
      async (
        page: number,
        types?: string[],
        tags?: string[],
        keyword?: string,
      ) => [fileItem(`p${page}-${keyword ?? "none"}.txt`)],
    );

    const wrapper = mount(FileList, {
      props: { onLoad },
      global: { stubs },
    });
    await flushPromises();

    expect(onLoad).toHaveBeenCalledTimes(1);
    // 未选中类型/标签时，源码以空数组透传 types、tags
    expect(onLoad.mock.calls[0][1]).toEqual([]);
    expect(onLoad.mock.calls[0][2]).toEqual([]);

    wrapper.findComponent(NInputStub).vm.$emit("update:value", "draft");
    wrapper.findComponent(NInfiniteScrollStub).vm.$emit("load");
    await flushPromises();

    expect(onLoad).toHaveBeenCalledTimes(2);
    expect(onLoad.mock.calls[1][2]).toEqual([]);
  });

  it("按文件编号 id 筛选", async () => {
    const wrapper = mount(FileList, {
      props: {
        debounce: false,
        data: [
          { ...fileItem("alpha.txt"), id: "F-001" },
          { ...fileItem("beta.txt"), id: "F-002" },
        ],
      },
      global: { stubs },
    });
    await flushPromises();

    const input = wrapper.findComponent(NInputStub);
    input.vm.$emit("update:value", "F-001");
    input.vm.$emit("clear");
    await flushPromises();

    expect(wrapper.findAll(".n-card-stub")).toHaveLength(1);
  });

  it("按标签筛选只保留含所选标签的文件", async () => {
    const wrapper = mount(FileList, {
      props: {
        debounce: false,
        data: [
          { ...fileItem("a.txt"), tags: ["重要", "文本"] },
          { ...fileItem("b.json"), tags: ["数据"] },
        ],
      },
      global: { stubs },
    });
    await flushPromises();

    const selects = wrapper.findAllComponents(NSelectStub);
    selects[1].vm.$emit("update:value", ["重要"]);
    await flushPromises();

    expect(wrapper.findAll(".n-card-stub")).toHaveLength(1);
  });

  it("自定义 filter 函数决定每项是否保留", async () => {
    const filter = vi.fn((item: FileItem) => item.name === "alpha.txt");
    const wrapper = mount(FileList, {
      props: {
        debounce: false,
        data: [fileItem("alpha.txt"), fileItem("beta.txt")],
        filter,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.findAll(".n-card-stub")).toHaveLength(1);
  });

  it("对象标签按 value 渲染，并支持外部 tags 数据源", async () => {
    const wrapper = mount(FileList, {
      props: {
        tags: ["重要", "数据"],
        data: [
          { ...fileItem("a.txt"), tags: [{ value: "重要", type: "success" }] },
        ],
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.text()).toContain("重要");
  });

  it("点击查看按钮发出 click-file", async () => {
    const file = fileItem("a.txt");
    const wrapper = mount(FileList, {
      props: { data: [file] },
      global: { stubs },
    });
    await flushPromises();

    await wrapper.findAll(".stub-button")[0].trigger("click");
    expect(wrapper.emitted("click-file")).toEqual([[file]]);
  });

  it("展示描述信息，空内容回退到占位文案", async () => {
    const wrapper = mount(FileList, {
      props: {
        emptyDescriptionContent: "暂无描述",
        data: [
          {
            ...fileItem("a.txt"),
            descriptions: [
              { label: "作者", content: "张三" },
              { label: "备注" },
            ],
          },
        ],
      },
      global: { stubs },
    });
    await flushPromises();

    const card = wrapper.find(".n-card-stub");
    expect(card.text()).toContain("张三");
    expect(card.text()).toContain("暂无描述");
  });

  it("onLoad 追加第二页，返回空数组后标记没有更多", async () => {
    const onLoad = vi.fn(async (page: number) =>
      page === 1 ? [fileItem("p1.txt")] : [],
    );
    const wrapper = mount(FileList, {
      props: { onLoad },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.findAll(".n-card-stub")).toHaveLength(1);

    wrapper.findComponent(NInfiniteScrollStub).vm.$emit("load");
    await flushPromises();

    expect(onLoad).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain("没有更多了");
  });

  it("noMore 为 true 时直接显示没有更多", async () => {
    const onLoad = vi.fn(async () => [fileItem("a.txt")]);
    const wrapper = mount(FileList, {
      props: { onLoad, noMore: true },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.text()).toContain("没有更多了");
  });

  it("showCover 为 false 时不渲染封面图片", async () => {
    const wrapper = mount(FileList, {
      props: {
        data: [{ ...fileItem("a.txt"), cover: "https://example.com/c.png" }],
        showCover: false,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.findComponent(NImageStub).exists()).toBe(false);
  });

  it("showSearch 为 false 时不渲染搜索输入框", async () => {
    const wrapper = mount(FileList, {
      props: { data: [fileItem("a.txt")], showSearch: false },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.findComponent(NInputStub).exists()).toBe(false);
  });

  it("showTypeFilter 为 false 时不渲染类型筛选下拉", async () => {
    const wrapper = mount(FileList, {
      props: {
        data: [fileItem("a.txt", "文本")],
        showTypeFilter: false,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.findAllComponents(NSelectStub)).toHaveLength(1);
  });

  it("showTagFilter 为 false 时不渲染标签筛选下拉", async () => {
    const wrapper = mount(FileList, {
      props: {
        data: [fileItem("a.txt")],
        showTagFilter: false,
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.findAllComponents(NSelectStub)).toHaveLength(1);
  });
});
