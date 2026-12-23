import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import XmindViewer from "@/components/viewer/XmindViewer.vue";

const XMIND_URL = "https://example.com/sample.xmind";

// xmind-embed-viewer 模块加载失败：onMounted 中止加载流程，上报 module-load-failed。
vi.mock("xmind-embed-viewer", () => Promise.reject(new Error("mock xmind fail")));

describe("XmindViewer 模块加载失败", () => {
  it("上报模块加载失败且不渲染查看器", async () => {
    const wrapper = mount(XmindViewer, { props: { source: XMIND_URL } });
    await flushPromises();

    const failed = wrapper.emitted("module-load-failed");
    expect(failed).toHaveLength(1);
    expect(failed?.[0]?.[0]).toBe("xmind-embed-viewer");
    expect(failed?.[0]?.[1]).toBeInstanceOf(Error);
    expect(wrapper.emitted("ready")).toBeUndefined();
    expect(wrapper.emitted("error")).toBeUndefined();
    // 模块加载失败后不构造查看器、不渲染嵌入 iframe
    expect(wrapper.find("iframe").exists()).toBe(false);
  });
});
