import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import TextViewer from "@/components/viewer/TextViewer.vue";
import type { TextSource } from "@/types/common.ts";

type FetchInit = {
  status?: number;
  statusText?: string;
  contentType?: string;
};

const stubFetch = (body: string, init: FetchInit = {}) => {
  const response = () =>
    new Response(body, {
      status: init.status ?? 200,
      statusText:
        init.statusText ?? (init.status === undefined ? "OK" : "Error"),
      headers: { "Content-Type": init.contentType ?? "text/plain" },
    });

  const fetchMock = vi.fn(async () => response());
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

const srcFixture = "https://example.com/a.txt";

// 组件级用例统一关闭分批推送间的延时，避免串行等待默认 500ms
const mountText = (props: Record<string, unknown> = {}) =>
  mount(TextViewer, {
    props: { source: { source: srcFixture }, delayMs: 0, ...props },
  });

const waitForText = (wrapper: ReturnType<typeof mount>, text: string) =>
  vi.waitFor(() => expect(wrapper.text()).toContain(text), {
    timeout: 5000,
    interval: 100,
  });

describe("TextViewer", () => {
  it("加载字符串地址并逐行渲染内容", async () => {
    const fetchMock = stubFetch("hello world");
    const wrapper = mountText();
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.find(".n-log").exists()).toBe(true);
    await waitForText(wrapper, "hello world");
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("流式读取时按字节上报 progress 进度", async () => {
    const body = "hello progress";
    const fetchMock = vi.fn(
      async () =>
        new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "text/plain",
            "Content-Length": String(body.length),
          },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const wrapper = mountText();
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    const progressEvents = wrapper.emitted("progress") ?? [];
    expect(progressEvents.length).toBeGreaterThan(0);
    const [processedSize, totalSize] = progressEvents[0];
    expect(totalSize).toBe(body.length);
    expect(processedSize).toBeGreaterThan(0);
    await waitForText(wrapper, body);
  });

  it("加载对象地址时取 source 字段", async () => {
    const fetchMock = stubFetch("encoded text");
    const wrapper = mountText({
      source: { source: srcFixture, fileEncoding: "gbk" },
    });
    await waitForText(wrapper, "encoded text");

    expect(fetchMock).toHaveBeenCalledWith(
      srcFixture,
      expect.objectContaining({ redirect: "error" }),
    );
  });

  it("空字符串地址发出 empty-source 且不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(TextViewer, {
      props: { source: { source: "" }, delayMs: 0 },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("纯空白地址按空地址处理", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(TextViewer, {
      props: { source: { source: "   " }, delayMs: 0 },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it("空对象按空地址处理", async () => {
    const fetchMock = stubFetch("never");
    const wrapper = mount(TextViewer, {
      props: { source: {}, delayMs: 0 },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it("响应 404 时上报错误，不触发 ready", async () => {
    stubFetch("<html>not found</html>", {
      status: 404,
      statusText: "Not Found",
    });
    const wrapper = mountText();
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
    const wrapper = mountText();
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Failed to fetch");
  });

  it("内联 content 逐行拆分渲染，不读取 source、不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const source: TextSource = {
      source: "https://example.com/a.txt",
      content: "line one\nline two",
    };
    const wrapper = mountText({ source });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    await waitForText(wrapper, "line one");
    expect(wrapper.text()).toContain("line two");
  });

  it("ArrayBuffer 入参整段解码逐行读取，不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const buffer = new Uint8Array([
      98, 108, 111, 98, 32, 108, 105, 110, 101, 32, 111, 110, 101, 10,
      98, 108, 111, 98, 32, 108, 105, 110, 101, 32, 116, 119, 111,
    ]).buffer;
    const wrapper = mount(TextViewer, {
      props: { source: buffer, delayMs: 0 },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(fetchMock).not.toHaveBeenCalled();
    await waitForText(wrapper, "blob line one");
    expect(wrapper.text()).toContain("blob line two");
  });

  /* jsdom 未实现 `Blob.prototype.stream`，本地裸 Blob 走流式读取时无法产出批次，
     单测环境跳过，留待 browser 用例覆盖 */
  it.skip("裸 Blob 入参逐行读取，不发起请求", async () => {
    const fetchMock = stubFetch("never");
    const blob = new Blob(["blob one\nblob two"], { type: "text/plain" });
    const wrapper = mount(TextViewer, {
      props: { source: blob, delayMs: 0 },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("blob one");
  });

  it("自定义行批处理器推送批次内容", async () => {
    const processor = vi.fn((_source, _options, onBatch) => {
      onBatch(["processor one", "processor two"]);
    });
    const wrapper = mountText({ linesProcessor: processor });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    expect(processor).toHaveBeenCalledTimes(1);
    await waitForText(wrapper, "processor one");
    expect(wrapper.text()).toContain("processor two");
  });

  it("切换地址后重新加载并渲染新代内容", async () => {
    const fetchMock = stubFetch("first");
    const wrapper = mountText();
    await waitForText(wrapper, "first");

    fetchMock.mockImplementation(
      async () => new Response("second", { status: 200 }),
    );
    await wrapper.setProps({ source: { source: "https://example.com/b.txt" } });
    await waitForText(wrapper, "second");

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(wrapper.emitted("ready")).toHaveLength(2);
  });

  it("切换到空地址时发出 empty-source", async () => {
    stubFetch("first");
    const wrapper = mountText();
    await flushPromises();

    await wrapper.setProps({ source: { source: "" } });
    await flushPromises();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
  });

  it("切源后旧代处理器晚到的批次不覆盖新代内容", async () => {
    let resolveOld: (() => void) | undefined;
    const oldPending = new Promise<void>((resolve) => {
      resolveOld = resolve;
    });
    let callCount = 0;
    const processor = vi.fn(async (_source, _options, onBatch) => {
      callCount += 1;
      if (callCount === 1) {
        await oldPending;
        onBatch(["first text"]);
      } else {
        onBatch(["second text"]);
      }
    });

    const wrapper = mountText({ linesProcessor: processor });
    await flushPromises();

    // 首代处理器挂起中，切到新来源，新代批次立即推送
    await wrapper.setProps({
      source: { source: "https://example.com/b.txt" },
    });
    await flushPromises();
    await waitForText(wrapper, "second text");

    // 旧代批次此时才放行，必须被代际守卫丢弃，不得覆盖新代内容
    resolveOld!();
    await flushPromises();

    expect(wrapper.text()).toContain("second text");
    expect(wrapper.text()).not.toContain("first text");
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("非 utf-8 编码按指定编码解码响应体", async () => {
    const body = new TextEncoder().encode("gbk encoded text");
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(body, {
            status: 200,
            headers: { "Content-Type": "text/plain; charset=gbk" },
          }),
      ),
    );
    const wrapper = mountText({
      source: { source: srcFixture, fileEncoding: "gbk" },
    });
    await vi.waitFor(() => expect(wrapper.emitted("ready")).toHaveLength(1), {
      timeout: 5000,
      interval: 100,
    });

    await waitForText(wrapper, "gbk encoded text");
  });
});
