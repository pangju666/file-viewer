import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import SphereImageViewer from "@/components/viewer/SphereImageViewer.vue";
import { mountBrowser, waitFor } from "../mount.ts";

// 官方演示全景图；无头环境只校验容器挂载与不抛错，不强断言 WebGL 场景与 ready
const SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg";

describe("SphereImageViewer（浏览器挂载）", () => {
  it("全景样本加载后挂载查看器容器，期间不出现错误", async () => {
    const wrapper = await mountBrowser(SphereImageViewer, {
      props: { source: SPHERE_URL, title: "全景封面" },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.find(".pangju-wh-100").exists()).toBe(true),
      { timeout: 6000 },
    );

    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(SphereImageViewer, {
      props: { source: "" },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
