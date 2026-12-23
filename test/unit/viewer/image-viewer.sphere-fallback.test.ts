import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { NImagePreview } from "naive-ui";

// viewerjs 模块在本场景成功加载，提供占位构造器避免真实包与样式被加载
vi.mock("viewerjs", () => ({ default: class {} }));
vi.mock("viewerjs/dist/viewer.css", () => ({}));
vi.mock("@photo-sphere-viewer/core/index.css", () => ({}));

// @photo-sphere-viewer/core 动态 import 失败：全景不可用，按链路退回 viewerjs
vi.mock("@photo-sphere-viewer/core", () =>
  Promise.reject(new Error("mock photo-sphere fail")),
);

import ImageViewer from "@/components/viewer/ImageViewer.vue";

const SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg";

const mountSphere = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ImageViewer, {
    props: { source: { url: SPHERE_URL, sphere: true }, ...props },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("ImageViewer 全景兜底（photo-sphere 失败、viewerjs 可用 → 退回 viewerjs）", () => {
  it("渲染 viewerjs 隐藏 img，不渲染全景容器与兜底预览", async () => {
    const wrapper = await mountSphere();

    expect(wrapper.find("img").exists()).toBe(true);
    expect(wrapper.find(".pangju-wh-100").exists()).toBe(false);
    expect(wrapper.findComponent(NImagePreview).exists()).toBe(false);

    const [moduleName, error] =
      wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@photo-sphere-viewer/core");
    expect(error).toBeInstanceOf(Error);
  });

  it("退回 viewerjs 时仍透传全景地址", async () => {
    const wrapper = await mountSphere();

    expect(wrapper.find("img").attributes("src")).toBe(SPHERE_URL);
  });
});
