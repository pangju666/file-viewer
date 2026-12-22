import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick, type Component } from "vue";

import FilePreview from "@/components/FilePreview.vue";

// 沙箱里的 @pangju666/utils 整体 stub：避免加载真实模块依赖的 file-type 包，
// 主包与 `/file` 子路径分别 mock（源码同时从两者导入）。
vi.mock("@pangju666/utils", () => ({
  getMimeType: vi.fn(async () => {
    throw new Error("无法识别文件类型");
  }),
  getExtension: vi.fn(async () => undefined),
  getMimeTypeCharset: vi.fn(async () => "utf-8"),
  isNotEmptyArray: (value: unknown) => Array.isArray(value) && value.length > 0,
}));

vi.mock("@pangju666/utils/file", () => ({
  OCTET_STREAM_MIME_TYPE: "application/octet-stream",
  getMimeType: vi.fn(async () => {
    throw new Error("无法识别文件类型");
  }),
  getExtension: vi.fn(async () => undefined),
  getMimeTypeCharset: vi.fn(async () => "utf-8"),
  detectFileType: vi.fn(async () => undefined),
  getExtensionSync: vi.fn(() => undefined),
  getMimeTypeCharsetSync: vi.fn(() => "utf-8"),
  isAnyMimeTypeSync: (mimeType: unknown, list: unknown[]) =>
    Array.isArray(list) && list.includes(mimeType),
}));

// 压缩包依赖 libarchive.js 动态 import 失败，loadModule 的压缩分支进入 catch，
// 置 isSupported=false，最终退回未知预览。
vi.mock("libarchive.js", () => Promise.reject(new Error("mock libarchive fail")));

const ZIP = "https://example.com/a.zip";

const UnknownStub = {
  name: "UnknownViewer",
  template: '<div class="unknown-stub" />',
};

const CompressionStub = {
  name: "CompressionViewer",
  template: '<div class="compression-stub" />',
};

const stubs = {
  UnknownViewer: UnknownStub,
  CompressionViewer: CompressionStub,
};

// 收集每个用例挂载的组件实例，用例结束后统一卸载，避免异步链遗留句柄跨用例累积。
const mountedWrappers: ReturnType<typeof mount>[] = [];

const mountFilePreview = (options: Parameters<typeof mount>[1] = {}) => {
  const wrapper = mount(FilePreview as unknown as Component, {
    ...options,
    // 测试环境关闭全量外部依赖预热，避免预热的未决动态 import 遗留句柄跨用例累积
    props: { preloadModules: false, ...(options.props ?? {}) },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
};

afterEach(async () => {
  mountedWrappers.forEach((wrapper) => wrapper.unmount());
  mountedWrappers.length = 0;
  await flushPromises();
  await nextTick();
});

describe("FilePreview 压缩包依赖加载失败兜底", () => {
  it("命中压缩包类型但 libarchive.js 加载失败时退回未知预览", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.zip", source: ZIP, mimeType: "application/zip" },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".compression-stub").exists()).toBe(false);
    expect(wrapper.find(".unknown-stub").exists()).toBe(true);
  });

  it("依赖失败时上报模块加载结束，且不冒泡文件错误", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: { name: "a.zip", source: ZIP, mimeType: "application/zip" },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.emitted("module-loading-end")).toEqual([["压缩包"]]);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
