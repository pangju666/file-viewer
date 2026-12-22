import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { NImagePreview } from "naive-ui";

// @photo-sphere-viewer/core 动态 import 失败，进入 usePhotoSphereViewer === false 的兜底分支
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

describe("ImageViewer 全景兜底分支（@photo-sphere-viewer/core 模块加载失败）", () => {
  it("渲染 NImagePreview 兜底预览，不渲染全景容器与 img", async () => {
    const wrapper = await mountSphere();

    expect(wrapper.find("img").exists()).toBe(false);
    expect(wrapper.findComponent(NImagePreview).exists()).toBe(true);

    const [moduleName, error] =
      wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@photo-sphere-viewer/core");
    expect(error).toBeInstanceOf(Error);
  });

  it("兜底预览仍透传全景地址", async () => {
    const wrapper = await mountSphere();

    expect(wrapper.findComponent(NImagePreview).props("src")).toBe(SPHERE_URL);
  });
});
