import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import { officeFixtures } from "../../fixtures/office.ts";
import { mountBrowser, waitFor } from "../mount.ts";

describe("OfficeViewer（浏览器挂载）", () => {
  it("本地文档样本拼装在线服务 iframe 并落位文件地址", async () => {
    const sample = officeFixtures[0];

    const wrapper = await mountBrowser(OfficeViewer, {
      props: {
        source: { url: sample.source, mimeType: sample.mimeType },
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.find("iframe").exists()).toBe(true),
      { timeout: 5000 },
    );
    const iframe = wrapper.find("iframe");
    const src = iframe.attributes("src") ?? "";
    expect(src).toContain("?src=");
    expect(src).toContain(encodeURIComponent(sample.source));
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(OfficeViewer, {
      props: { source: { url: "" } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});
