import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import DwgViewer from "@/components/viewer/DwgViewer.vue";
import { dwgFixtures } from "../../fixtures/dwg.ts";
import { mountBrowser, waitFor } from "../mount.ts";
// 与压缩包 worker bundle 惯例一致：把 wasm 作为资源地址导入，交由组件定位 glue 运行时。
// 该包 exports 仅暴露根入口，wasm 走相对文件路径导入以绕过子路径导出限制。
import libredwgWasmUrl from "../../../node_modules/@mlightcad/libredwg-web/wasm/libredwg-web.wasm?url";

/* locateFile 按 `${目录}/${文件名}` 拼接，这里从 wasm 完整地址截取其所在目录前缀 */
const libreDwgWasmDir = libredwgWasmUrl.replace(/\/[^/]*$/, "/");

describe("DwgViewer（浏览器挂载）", () => {
  it("本地 DWG 样本下载并转换后挂载内嵌预览容器", async () => {
    // 选用最小的齿轮泵样本，降低无头浏览器 wasm 解析与图纸渲染成本
    const sample = dwgFixtures[0];

    const wrapper = await mountBrowser(DwgViewer, {
      props: {
        source: sample.source as string,
        libreDwgWasmUrl: libreDwgWasmDir,
      },
    });
    await flushPromises();

    // wasm 初始化 → 下载 DWG → 转换 DXF/SVG → 生成预览地址，链路较长，放宽超时
    await waitFor(
      () => expect(wrapper.emitted("ready")).toBeDefined(),
      { timeout: 10000 },
    );
    // LibreDwg 实例就绪后才渲染的外层预览容器
    expect(wrapper.find(".pangju-wh-100").exists()).toBe(true);
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(DwgViewer, {
      props: {
        source: "",
        libreDwgWasmUrl: libreDwgWasmDir,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("第二个 DWG 样本下载并转换后发出 ready", async () => {
    const sample = dwgFixtures[1];

    const wrapper = await mountBrowser(DwgViewer, {
      props: {
        source: sample.source as string,
        libreDwgWasmUrl: libreDwgWasmDir,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toBeDefined(),
      { timeout: 10000 },
    );
  });

  it("Blob 来源读取后转换并挂载预览容器", async () => {
    const sample = dwgFixtures[0];
    const response = await fetch(sample.source as string);
    const blob = await response.blob();

    const wrapper = await mountBrowser(DwgViewer, {
      props: {
        source: blob,
        libreDwgWasmUrl: libreDwgWasmDir,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toBeDefined(),
      { timeout: 10000 },
    );
    expect(wrapper.find(".pangju-wh-100").exists()).toBe(true);
  });
});
