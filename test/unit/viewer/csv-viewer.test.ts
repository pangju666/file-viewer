import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { NDataTable } from "naive-ui";
import CsvViewer from "@/components/viewer/CsvViewer.vue";
import { UTF_8_CHARSET } from "@pangju666/utils/dom";
import type { CsvViewerSource } from "@/types/common.ts";

type FetchInit = {
  status?: number;
  statusText?: string;
  contentType?: string;
};

const HEADER_CSV =
  "order_id,customer,region\nPB-100001,Prairie Wind Farms,Alberta\nPB-100002,Harbourfront Textiles,Quebec";

const NO_HEADER_CSV =
  "PB-100001,Prairie Wind Farms,Alberta\nPB-100002,Harbourfront Textiles,Quebec";

const TSV =
  "order_id\tcustomer\tregion\nPB-100001\tPrairie Wind Farms\tAlberta";

const QUOTED_CSV =
  '"PB-100001","2025-08-27","Prairie Wind Farms","Alberta","Data Migration","Services","9","2400.0","21600.0","Paid","Line one\nline two, with ""quotes"" and a comma #0"';

const stubFetch = (body: string, init: FetchInit = {}) => {
  const response = () =>
    new Response(body, {
      status: init.status ?? 200,
      statusText:
        init.statusText ?? (init.status === undefined ? "OK" : "Error"),
      headers: { "Content-Type": init.contentType ?? "text/csv" },
    });

  const fetchMock = vi.fn(async () => response());
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

const srcFixture = "https://example.com/data.csv";

describe("CsvViewer", () => {
  it("加载字符串地址并渲染表格", async () => {
    const fetchMock = stubFetch(HEADER_CSV);
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture, hasHeader: true } },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.find(".n-data-table").exists()).toBe(true);
    expect(wrapper.text()).toContain("Prairie Wind Farms");
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("流式读取时按字节上报 progress 进度", async () => {
    const body = HEADER_CSV;
    const fetchMock = vi.fn(
      async () =>
        new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "text/csv",
            "Content-Length": String(body.length),
          },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture } },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    const progressEvents = wrapper.emitted("progress") ?? [];
    expect(progressEvents.length).toBeGreaterThan(0);
    const [processedSize, totalSize] = progressEvents[0];
    expect(totalSize).toBe(body.length);
    expect(processedSize).toBeGreaterThan(0);
  });

  it("对象来源携带 fileEncoding 时透传编码", async () => {
    const fetchMock = stubFetch(HEADER_CSV);
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture, fileEncoding: "gbk" } },
    });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.text()).toContain("Prairie Wind Farms");
  });

  it("空字符串地址发出 empty-source 且不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(CsvViewer, { props: { source: { source: "" } } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("纯空白地址按空地址处理", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(CsvViewer, {
      props: { source: { source: "   " } },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it("响应 404 时上报错误且不触发 ready", async () => {
    stubFetch("<html>not found</html>", {
      status: 404,
      statusText: "Not Found",
    });
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture } },
    });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as { status: number }).status).toBe(404);
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("网络异常转换后上报错误", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture } },
    });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Failed to fetch");
  });

  it("hasHeader=true 时首行作为表头", async () => {
    stubFetch(HEADER_CSV);
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture, hasHeader: true } },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(wrapper.text()).toContain("order_id");
    expect(wrapper.text()).toContain("Prairie Wind Farms");
  });

  it("hasHeader=false 时列名按“第 N 列”生成", async () => {
    stubFetch(NO_HEADER_CSV);
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture, hasHeader: false } },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(wrapper.text()).toContain("第1列");
    expect(wrapper.text()).toContain("PB-100001");
    expect(wrapper.text()).not.toContain("order_id");
  });

  it("separator='\\t' 按制表符解析 TSV", async () => {
    stubFetch(TSV);
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture, separator: "\t" } },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(wrapper.text()).toContain("Prairie Wind Farms");
  });

  it("ArrayBuffer 整段解码逐行读取，不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const encoded = new TextEncoder().encode(NO_HEADER_CSV);
    const buffer = new Uint8Array(encoded).buffer;
    const wrapper = mount(CsvViewer, { props: { source: buffer } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Prairie Wind Farms");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("内联 content 直接作为预览文本，不读取 source", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(CsvViewer, {
      props: { source: { content: NO_HEADER_CSV } },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Harbourfront Textiles");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("引号包裹字段：分隔符与换行不拆分，双引号转义还原", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(CsvViewer, {
      props: { source: { content: QUOTED_CSV } },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("第11列");
    expect(wrapper.text()).not.toContain("第12列");
    expect(wrapper.text()).toContain("line two, with \"quotes\" and a comma #0");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("设置 columnWidth 后按列宽求和计算横向滚动宽度", async () => {
    stubFetch("never");
    const wrapper = mount(CsvViewer, {
      props: { source: { content: NO_HEADER_CSV }, columnWidth: 120 },
    });
    await flushPromises();

    const table = wrapper.findComponent(NDataTable);
    expect(table.props("scrollX")).toBe(360);
  });

  it("未设置 columnWidth 且未开 virtualScrollX 时不计算横向滚动宽度", async () => {
    stubFetch("never");
    const wrapper = mount(CsvViewer, {
      props: { source: { content: NO_HEADER_CSV } },
    });
    await flushPromises();

    const table = wrapper.findComponent(NDataTable);
    expect(table.props("scrollX")).toBeUndefined();
  });

  it("未设置 columnWidth 但开启 virtualScrollX 时按兜底列宽 100 求和", async () => {
    stubFetch("never");
    const wrapper = mount(CsvViewer, {
      props: { source: { content: NO_HEADER_CSV }, virtualScrollX: true },
    });
    await flushPromises();

    const table = wrapper.findComponent(NDataTable);
    expect(table.props("scrollX")).toBe(300);
  });

  it("无列数时即使设置 columnWidth 或 virtualScrollX 也不计算横向滚动宽度", async () => {
    stubFetch("never");
    const wrapper = mount(CsvViewer, {
      props: { source: { source: "" }, columnWidth: 120, virtualScrollX: true },
    });
    await flushPromises();

    const table = wrapper.findComponent(NDataTable);
    expect(table.props("scrollX")).toBeUndefined();
  });

  it("linesProcessor 收到来源、读取配置与中断信号", async () => {
    const fetchMock = stubFetch("never");
    const processor = vi.fn(async (src, _options, onBatch) => {
      onBatch(["apple,banana", "cherry,date"], 0, 2);
    });
    const source: CsvViewerSource = { source: srcFixture, fileEncoding: "gbk" };

    const wrapper = mount(CsvViewer, {
      props: { source, linesProcessor: processor },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(processor).toHaveBeenCalledWith(
      source,
      expect.objectContaining({
        fileEncoding: "gbk",
        batchSize: 100,
        respectQuotes: true,
      }),
      expect.any(Function),
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(wrapper.text()).toContain("apple");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("linesProcessor 经进度回调上报 progress", async () => {
    const processor = vi.fn(
      async (_source, _options, onBatch, reportProgress) => {
        reportProgress?.(50, 100);
        onBatch(["apple,banana"], 0, 1);
      },
    );
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture }, linesProcessor: processor },
    });
    await flushPromises();

    expect(wrapper.emitted("progress") ?? []).toContainEqual([50, 100]);
    expect(wrapper.text()).toContain("apple");
  });

  it("linesProcessor 抛错时上报错误且不触发 ready", async () => {
    const processor = vi.fn(() => {
      throw new Error("processor failed");
    });
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture }, linesProcessor: processor },
    });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("processor failed");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("首批无有效表头行时不建列、不推数据也不发 ready", async () => {
    const processor = vi.fn(async (_source, _options, onBatch) => {
      onBatch(["", "", ""], 0, 3);
    });
    const wrapper = mount(CsvViewer, {
      props: {
        source: { source: srcFixture, hasHeader: true },
        linesProcessor: processor,
      },
    });
    await flushPromises();

    const table = wrapper.findComponent(NDataTable);
    expect(table.props("columns")).toEqual([]);
    expect(table.props("data")).toEqual([]);
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("切换来源后重新加载并清空旧表格", async () => {
    const fetchMock = stubFetch(NO_HEADER_CSV);
    const wrapper = mount(CsvViewer, {
      props: { source: { source: srcFixture } },
    });
    await flushPromises();
    expect(wrapper.text()).toContain("Prairie Wind Farms");

    fetchMock.mockImplementation(
      async () =>
        new Response("x,y\n第二行,乙", { status: 200 }),
    );
    await wrapper.setProps({
      source: { source: "https://example.com/other.csv" },
    });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain("第二行");
    expect(wrapper.emitted("ready")).toHaveLength(2);
  });

  it("切源后旧代晚到批次不覆盖新代表格", async () => {
    let resolveOld: () => void;
    const oldPending = new Promise<void>((resolve) => {
      resolveOld = resolve;
    });
    let callCount = 0;
    const processor = vi.fn(async (_source, _options, onBatch) => {
      callCount += 1;
      if (callCount === 1) {
        // 旧代批次挂起，待切源后再放行
        await oldPending;
        onBatch(["first,甲"], 0, 1);
        return;
      }
      onBatch(["order_id,customer", "PB-new,乙"], 0, 2);
    });

    const wrapper = mount(CsvViewer, {
      props: {
        source: { source: srcFixture, hasHeader: true },
        linesProcessor: processor,
      },
    });
    await flushPromises();

    // 首代处理器挂起中，切到新来源，新代批次立即推入表格
    await wrapper.setProps({
      source: { source: "https://example.com/other.csv", hasHeader: true },
    });
    await flushPromises();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("乙");
    });

    // 旧代批次此时才放行，必须被代际守卫丢弃，不得覆盖新代表格
    resolveOld!();
    await flushPromises();

    expect(wrapper.text()).toContain("乙");
    expect(wrapper.text()).not.toContain("甲");
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  /* jsdom 未实现 `Blob.prototype.stream`，本地 Blob 流式路径单测跳过，留待 browser 用例覆盖 */
  it.skip("裸 Blob 直接读取并渲染，不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const blob = new Blob([NO_HEADER_CSV], { type: "text/csv" });
    const wrapper = mount(CsvViewer, { props: { source: blob } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Prairie Wind Farms");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });
});
