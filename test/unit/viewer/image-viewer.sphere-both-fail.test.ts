import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { NImagePreview } from "naive-ui";

// 两个全景/普通图片模块均动态 import 失败，进入 NImagePreview 兜底分支
vi.mock("@photo-sphere-viewer/core", () =>
  Promise.reject(new Error("mock photo-sphere fail")),
);
vi.mock("viewerjs", () => Promise.reject(new Error("mock viewerjs fail")));
vi.mock("@photo-sphere-viewer/core/index.css", () => ({}));
vi.mock("viewerjs/dist/viewer.css", () => ({}));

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

describe("ImageViewer 全景兜底（photo-sphere 与 viewerjs 均失败 → NImagePreview）", () => {
  it("渲染 NImagePreview 兜底预览，不渲染 img", async () => {
    const wrapper = await mountSphere();

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.findComponent(NImagePreview).exists()).toBe(true);

    const failed = wrapper.emitted("module-load-failed") ?? [];
    const moduleNames = failed.map(([name]) => name);
    expect(moduleNames).toEqual([
      "@photo-sphere-viewer/core",
      "viewerjs",
    ]);
    for (const [, error] of failed) {
      expect(error).toBeInstanceOf(Error);
    }
  });

  it("兜底预览仍透传全景地址", async () => {
    const wrapper = await mountSphere();

    expect(wrapper.findComponent(NImagePreview).props("src")).toBe(SPHERE_URL);
  });
});
