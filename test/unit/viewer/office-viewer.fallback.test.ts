import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import type { OfficeViewerProps } from "@/types/options.ts";

// onlyOffice 模式下动态 import("@onlyoffice/document-editor-vue") 失败，
// 进入模块加载失败分支，不渲染编辑器组件
vi.mock("@onlyoffice/document-editor-vue", () =>
  Promise.reject(new Error("mock editor fail")),
);

const ONLY_OFFICE_SERVER = "https://onlyoffice.example.com";

const mountOffice = async (props: Record<string, unknown>) => {
  const wrapper = mount(OfficeViewer, {
    props: props as OfficeViewerProps,
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const docxSource = {
  url: "https://example.com/a.docx",
  mimeType:
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

describe("OfficeViewer 兜底分支（OnlyOffice 编辑器模块加载失败）", () => {
  it("发出 module-load-failed，不渲染编辑器且不抛 error", async () => {
    const wrapper = await mountOffice({
      source: docxSource,
      mode: "onlyOffice",
      onlyOfficeOptions: { onlyOfficeServerUrl: ONLY_OFFICE_SERVER },
    });

    expect(wrapper.findComponent({ name: "DocumentEditor" }).exists()).toBe(false);
    expect(wrapper.emitted("error")).toBeUndefined();

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("@onlyoffice/document-editor-vue");
    expect(error).toBeInstanceOf(Error);
  });
});
