import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import XmindViewer from "@/components/viewer/XmindViewer.vue";
import { xmindFixtures } from "../../fixtures/xmind.ts";
import { mountBrowser, waitFor } from "../mount.ts";

describe("XmindViewer（浏览器挂载）", () => {
  it.each(xmindFixtures)(
    "$name 挂载后创建嵌入 iframe，不抛错误",
    async (sample) => {
      const wrapper = await mountBrowser(XmindViewer, {
        props: { source: sample.source as string },
      });
      await flushPromises();

      // 查看器通过 iframe 嵌入 xmind 在线渲染服务，构造后即落位 iframe；
      // map-ready 依赖外网服务回发，浏览器用例只校验容器与 iframe 落位，不等待就绪事件
      await waitFor(
        () => expect(wrapper.find("iframe").exists()).toBe(true),
        { timeout: 6000 },
      );
      const iframe = wrapper.find("iframe");
      const src = iframe.attributes("src") ?? "";
      expect(src).toContain("embed-viewer");
      expect(wrapper.emitted("error")).toBeUndefined();
    },
  );

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(XmindViewer, {
      props: { source: "" },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("Blob 来源读取后挂载嵌入 iframe，不抛错误", async () => {
    const sample = xmindFixtures[0];
    const response = await fetch(sample.source as string);
    const blob = await response.blob();

    const wrapper = await mountBrowser(XmindViewer, {
      props: { source: blob },
    });
    await flushPromises();

    // 同 string 来源：只校验 iframe 落位，不等待外网 map-ready
    await waitFor(
      () => expect(wrapper.find("iframe").exists()).toBe(true),
      { timeout: 6000 },
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
