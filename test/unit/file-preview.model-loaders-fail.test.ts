import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nextTick, type Component } from "vue";

import FilePreview from "@/components/FilePreview.vue";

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

// full 链：core 可用，loaders 加载失败，viewer 可用
vi.mock("@babylonjs/core", () => ({}));
vi.mock("@babylonjs/loaders", () =>
  Promise.reject(new Error("mock loaders fail")),
);
vi.mock("@babylonjs/viewer", () => ({}));
vi.mock("@babylonjs/lite", () => ({}));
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

describe("FilePreview 模型 full 链 loaders 加载失败", () => {
  it("mixed 模式下 .babylon 因无 loaders 仍保留模型预览", async () => {
    const wrapper = mountFilePreview({
      props: {
        source: {
          name: "a.babylon",
          source: "https://example.com/a.babylon",
          mimeType: "model/obj",
        },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".model-stub").exists()).toBe(true);
    expect(wrapper.find(".unknown-stub").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("mixed 模式下非 .babylon 模型（glb）在 loaders 失败后退回未知预览", async () => {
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

    expect(wrapper.find(".model-stub").exists()).toBe(false);
    expect(wrapper.find(".unknown-stub").exists()).toBe(true);
    expect(wrapper.emitted("module-loading-end")).toEqual([["3D模型"]]);
  });

  it("mime 模式下即便扩展名是 .babylon，loaders 失败仍退回未知预览", async () => {
    const wrapper = mountFilePreview({
      props: {
        matchMode: "mime",
        source: {
          name: "a.babylon",
          source: "https://example.com/a.babylon",
          mimeType: "model/obj",
        },
      },
      global: { stubs },
    });
    await flushPromises();

    expect(wrapper.find(".model-stub").exists()).toBe(false);
    expect(wrapper.find(".unknown-stub").exists()).toBe(true);
  });
});
