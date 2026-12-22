import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import UnknownViewer from "@/components/viewer/UnknownViewer.vue";
import { mountBrowser, waitFor } from "../mount.ts";

describe("UnknownViewer（浏览器挂载）", () => {
  it("挂载后发出 ready 并渲染未知类型占位", async () => {
    const wrapper = await mountBrowser(UnknownViewer, {
      props: { filename: "unknown.xyz", mimeType: "application/x-unknown" },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 5000 },
    );
    expect(wrapper.find(".n-result").exists()).toBe(true);
    expect(wrapper.text()).toContain("unknown.xyz");
  });
});
