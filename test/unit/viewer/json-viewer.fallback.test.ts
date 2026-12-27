import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import JsonViewer from "@/components/viewer/JsonViewer.vue";

// vue3-json-viewer 动态 import 失败，进入模块加载失败分支
vi.mock("vue3-json-viewer", () => Promise.reject(new Error("mock json fail")));

const mountJson = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(JsonViewer, {
    props: { source: { source: "https://example.com/a.json" }, ...props },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("JsonViewer 兜底分支（vue3-json-viewer 模块加载失败）", () => {
  it("发出 module-load-failed，不渲染查看器且不抛 error", async () => {
    const wrapper = await mountJson();

    await vi.waitFor(() => {
      expect(wrapper.emitted("module-load-failed")).toHaveLength(1);
    });
    expect(wrapper.find(".jv-container").exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("vue3-json-viewer");
    expect(error).toBeInstanceOf(Error);
  });
});
