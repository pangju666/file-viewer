import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { NImagePreview } from "naive-ui";

// 全景模块在本场景不参与渲染，提供成功占位避免真实包与样式被加载
vi.mock("@photo-sphere-viewer/core", () => ({ Viewer: class {} }));
vi.mock("@photo-sphere-viewer/core/index.css", () => ({}));
vi.mock("viewerjs/dist/viewer.css", () => ({}));

// viewerjs 模块动态 import 失败，进入 useViewerJs === false 的兜底分支
vi.mock("viewerjs", () => Promise.reject(new Error("mock viewerjs fail")));

import ImageViewer from "@/components/viewer/ImageViewer.vue";

const IMAGE = "https://example.com/a.jpeg";

const mountImage = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ImageViewer, { props: { source: IMAGE, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("ImageViewer 兜底分支（viewerjs 模块加载失败）", () => {
  it("渲染 NImagePreview 兜底预览，不渲染 img", async () => {
    const wrapper = await mountImage();

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.findComponent(NImagePreview).exists()).toBe(true);

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("viewerjs");
    expect(error).toBeInstanceOf(Error);
  });

  it("兜底预览仍透传图片地址", async () => {
    const wrapper = await mountImage();

    const preview = wrapper.findComponent(NImagePreview);

    expect(preview.props("src")).toBe(IMAGE);
  });

  it("对象源非全景时同样进入 NImagePreview 兜底", async () => {
    const wrapper = await mountImage({
      source: { url: IMAGE, sphere: false },
    });

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.findComponent(NImagePreview).exists()).toBe(true);
  });
});
