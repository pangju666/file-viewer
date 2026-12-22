import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { NImagePreview } from "naive-ui";

// 组件 onMounted 内动态 import("viewerjs")；这里把该模块 mock 成 reject，使组件
// 进入 catch 分支、置位 `useViewerJs === false`，渲染 naive-ui `<n-image-preview>` 兜底。
// 注意：vi.mock 为文件级生效，兜底用例必须与主路径用例分文件存放。
vi.mock("viewerjs", () => Promise.reject(new Error("mock viewerjs fail")));

import ImageViewer from "@/components/viewer/ImageViewer.vue";
import { findByTag, mountBrowser, waitFor } from "../mount.ts";

// 内联 data URL，兜底分支只校验预览落位与地址透传，不要求真实解码
const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("ImageViewer 兜底分支（browser，viewerjs 加载失败）", () => {
  it("渲染 NImagePreview 兜底预览，不渲染隐藏 img 且透传地址", async () => {
    const wrapper = await mountBrowser(ImageViewer, {
      props: { source: { url: PNG_DATA_URL, title: "示例图片" } },
    });
    await flushPromises();

    await waitFor(() =>
      expect(wrapper.findComponent(NImagePreview).exists()).toBe(true),
    );

    // 兜底分支不应出现主路径那张 display:none 的隐藏 img
    expect(findByTag(wrapper, "img")).toBeNull();

    const preview = wrapper.findComponent(NImagePreview);
    expect(preview.props("src")).toBe(PNG_DATA_URL);

    const [moduleName, error] = wrapper.emitted("module-load-failed")?.[0] ?? [];
    expect(moduleName).toBe("viewerjs");
    expect(error).toBeInstanceOf(Error);
  });
});
