import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import type { PdfViewerProps } from "@/types/options.ts";

// onlyOffice 模式下动态 import("@onlyoffice/document-editor-vue") 失败，
// 进入模块加载失败分支，不渲染编辑器组件
vi.mock("@onlyoffice/document-editor-vue", () =>
  Promise.reject(new Error("mock editor fail")),
);

const ONLY_OFFICE_SERVER = "https://onlyoffice.example.com";

const mountPdf = async (props: Record<string, unknown>) => {
  const wrapper = mount(PdfViewer, {
    props: props as PdfViewerProps,
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const pdfSource = {
  source: "https://example.com/a.pdf",
  extension: "pdf",
};

describe("PdfViewer 兜底分支（OnlyOffice 编辑器模块加载失败）", () => {
  it("发出 module-load-failed，不渲染编辑器且不抛 error", async () => {
    const wrapper = await mountPdf({
      source: pdfSource,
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
