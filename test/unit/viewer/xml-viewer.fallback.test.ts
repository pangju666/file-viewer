import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import XmlViewer from "@/components/viewer/XmlViewer.vue";

// pretty-xml-vue3 动态 import 失败，进入模块加载失败分支
vi.mock("pretty-xml-vue3", () => Promise.reject(new Error("mock xml fail")));

const mountXml = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(XmlViewer, {
    props: { source: { source: "https://example.com/a.xml" }, ...props },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("XmlViewer 兜底分支（pretty-xml-vue3 模块加载失败）", () => {
  it("发出 module-load-failed，不渲染查看器且不抛 error", async () => {
    const wrapper = await mountXml();

    await vi.waitFor(() => {
      expect(wrapper.emitted("module-load-failed")).toHaveLength(1);
    });
    expect(wrapper.find(".xml-viewer").exists()).toBe(true);
    // 模块未就绪，插槽内不渲染 PrettyXml 子节点
    expect(wrapper.find(".xml-viewer").element.childElementCount).toBe(0);
    expect(wrapper.emitted("error")).toBeUndefined();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("pretty-xml-vue3");
    expect(error).toBeInstanceOf(Error);
  });
});
