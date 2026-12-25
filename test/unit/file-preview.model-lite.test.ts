import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick, type Component } from "vue";

import FilePreview from "@/components/FilePreview.vue";

// core 不可用后运行时兜底到 lite 链；模型类型在 lite 下仅支持 gltf / babylon，
// 其余模型类型不进入支持预览。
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
  getExtensionSync: vi.fn((name?: string) => {
    if (!name) return undefined;
    const idx = name.lastIndexOf(".");
    return idx >= 0 ? name.slice(idx + 1).toLowerCase() : undefined;
  }),
  getMimeTypeCharsetSync: vi.fn(() => "utf-8"),
  isAnyMimeTypeSync: (mimeType: unknown, list: unknown[]) => {
    if (typeof mimeType !== "string" || !Array.isArray(list)) return false;
    const base = mimeType.split(";")[0].trim().toLowerCase();
    return list.some((expected) => {
      if (typeof expected !== "string") return false;
      const target = expected.split(";")[0].trim().toLowerCase();
      if (target === "*/*") return true;
      const [mediaType, subtype] = target.split("/");
      if (subtype === "*") return base.startsWith(`${mediaType}/`);
      return base === target;
    });
  },
}));

vi.mock("@/utils/utils.ts", () => ({
  getFileUrl: (src: unknown) =>
    typeof src === "string" ? src : (src as { url?: string })?.url,
  getExtensionByMimeType: () => undefined,
}));

// core 加载失败，回退 lite；lite 与 lite viewer 均可用
vi.mock("@babylonjs/core", () => Promise.reject(new Error("mock core fail")));
vi.mock("@babylonjs/lite", () => ({}));
vi.mock("@babylonjs/loaders", () => ({}));
vi.mock("@babylonjs/viewer", () => ({}));
vi.mock("@babylonjs/viewer/lite", () => ({}));

const ModelStub = {
  name: "ModelViewer",
  template: '<div class="model-stub" />',
};

const UnknownStub = {
  name: "UnknownViewer",
  template: '<div class="unknown-stub" />',
};

const stubs = {
  ModelViewer: ModelStub,
  UnknownViewer: UnknownStub,
};

const mountedWrappers: ReturnType<typeof mount>[] = [];

const mountFilePreview = (options: Parameters<typeof mount>[1] = {}) => {
  const wrapper = mount(FilePreview as unknown as Component, {
    ...options,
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

describe("FilePreview 模型 lite 兜底链", () => {
  it("core 失败回退 lite 后，gltf 模型仍进入模型预览", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "a.glb",
          source: "https://example.com/a.glb",
          mimeType: "model/gltf-binary",
        },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".model-stub").exists()).toBe(true);
    expect(wrapper.find(".unknown-stub").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("lite 不支持的模型类型（obj）退回未知预览", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "a.obj",
          source: "https://example.com/a.obj",
          mimeType: "model/obj",
        },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".model-stub").exists()).toBe(false);
    expect(wrapper.find(".unknown-stub").exists()).toBe(true);
    expect(wrapper.emitted("module-loading-end")).toEqual([["3D模型"]]);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
