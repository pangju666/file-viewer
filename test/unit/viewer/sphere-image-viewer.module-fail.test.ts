import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import SphereImageViewer from "@/components/viewer/SphereImageViewer.vue";

const SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg";

// @photo-sphere-viewer/core 模块加载失败：onMounted 中止加载流程，上报 module-load-failed。
vi.mock("@photo-sphere-viewer/core", () =>
  Promise.reject(new Error("mock sphere fail")),
);
vi.mock("@photo-sphere-viewer/core/index.css", () => ({}));

describe("SphereImageViewer 模块加载失败", () => {
  it("上报模块加载失败且不进入就绪/错误流程", async () => {
    const wrapper = mount(SphereImageViewer, {
      props: { source: SPHERE_URL },
    });
    await flushPromises();

    const failed = wrapper.emitted("module-load-failed");
    expect(failed).toHaveLength(1);
    expect(failed?.[0]?.[0]).toBe("@photo-sphere-viewer/core");
    expect(failed?.[0]?.[1]).toBeInstanceOf(Error);
    expect(wrapper.emitted("ready")).toBeUndefined();
    expect(wrapper.emitted("error")).toBeUndefined();
    expect(wrapper.emitted("empty-source")).toBeUndefined();
  });
});
