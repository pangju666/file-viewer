import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";
import { mountBrowser, waitFor } from "../mount.ts";

describe("ErrorViewer（浏览器挂载）", () => {
  it("展示错误原因、文件名与 MIME 类型", async () => {
    const wrapper = await mountBrowser(ErrorViewer, {
      props: {
        reason: "文件预览失败",
        filename: "sample.bin",
        mimeType: "application/octet-stream",
      },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.find(".error-viewer").exists()).toBe(true));
    expect(wrapper.find(".n-result-header__title").text()).toBe("文件预览失败");
    expect(wrapper.text()).toContain("sample.bin");
    expect(wrapper.text()).toContain("application/octet-stream");
  });

  it("安全的 http(s)/blob 链接渲染为可访问锚点", async () => {
    const wrapper = await mountBrowser(ErrorViewer, {
      props: { src: "https://example.com/a.bin" },
    });
    await flushPromises();

    const anchor = wrapper.find(".description-item a");
    expect(anchor.exists()).toBe(true);
    expect(anchor.attributes("href")).toBe("https://example.com/a.bin");
  });
});
