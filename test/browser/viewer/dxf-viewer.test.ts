import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import { dxfFixtures } from "../../fixtures/dxf.ts";
import { mountBrowser, waitFor } from "../mount.ts";

describe("DxfViewer（浏览器挂载）", () => {
  it("本地 DXF 样本加载后挂载查看器容器", async () => {
    // 选用最小的 demo.dxf，降低无头浏览器 WebGL 解析成本
    const sample = dxfFixtures[0];

    const wrapper = await mountBrowser(DxfViewer, {
      props: { source: { url: sample.source as string } },
    });
    await flushPromises();

    // 模块加载完成后才渲染 n-layout 与图纸容器
    await waitFor(
      () => expect(wrapper.find(".n-layout").exists()).toBe(true),
      { timeout: 6000 },
    );
    expect(wrapper.find(".pangju-wh-100").exists()).toBe(true);

    // 图纸解析完成后抛出 ready，且期间不出现错误
    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 6000 },
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(DxfViewer, {
      props: { source: { url: "" } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
