import { flushPromises } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import CsvViewer from "@/components/viewer/CsvViewer.vue";
import { csvFixtures } from "../../fixtures/csv.ts";
import { mountBrowser, waitFor } from "../mount.ts";

const findFixture = (suffix: string) =>
  csvFixtures.find((item) => String(item.originalName).endsWith(suffix))!;

describe("CsvViewer（浏览器挂载）", () => {
  it("本地 CSV（含表头）加载后渲染表格并发出 ready", async () => {
    const sample = findFixture(".csv");
    const wrapper = await mountBrowser(CsvViewer, {
      props: {
        source: { source: sample.source, ...sample.csv },
      },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 10000,
    });
    expect(wrapper.find(".n-data-table").exists()).toBe(true);
    await waitFor(() =>
      expect(wrapper.text()).toContain("Prairie Wind Farms"),
    );
  });

  it("无表头 CSV 按“第 N 列”生成列名并渲染数据行", async () => {
    const sample = findFixture("no-header.csv");
    const wrapper = await mountBrowser(CsvViewer, {
      props: {
        source: { source: sample.source, ...sample.csv },
      },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 10000,
    });
    expect(wrapper.text()).toContain("第1列");
    expect(wrapper.text()).toContain("PB-100001");
  });

  it("制表符分隔按 separator 解析并渲染", async () => {
    const wrapper = await mountBrowser(CsvViewer, {
      props: {
        source: {
          content: "order_id\tcustomer\nPB-100001\tPrairie Wind Farms",
          separator: "\t",
        },
      },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 10000,
    });
    expect(wrapper.text()).toContain("Prairie Wind Farms");
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(CsvViewer, {
      props: { source: { source: "" } },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.emitted("empty-source")).toHaveLength(1));
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("linesProcessor 抛错时上报 error，不触发 ready", async () => {
    const linesProcessor = vi.fn(() => {
      throw new Error("processor failed");
    });
    const wrapper = await mountBrowser(CsvViewer, {
      props: {
        source: { source: "https://example.com/a.csv" },
        linesProcessor,
      },
    });
    await flushPromises();

    await waitFor(() => expect(wrapper.emitted("error")).toHaveLength(1));
    expect(wrapper.emitted("ready")).toBeUndefined();
  });
});
