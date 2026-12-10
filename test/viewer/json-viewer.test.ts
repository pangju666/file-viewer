import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import sample1Raw from "../fixtures/samples/sample-1.json?raw";
import sample2Raw from "../fixtures/samples/sample-2.json?raw";

const stubFetch = (
  body: string,
  init: { status?: number; contentType?: string } = {},
) => {
  const fetchMock = vi.fn(
    async () =>
      new Response(body, {
        status: init.status ?? 200,
        statusText: init.status === undefined ? "OK" : "Error",
        headers: { "Content-Type": init.contentType ?? "application/json" },
      }),
  );
  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
};

const srcFixture = "https://example.com/a.json";

describe("JsonViewer", () => {
  it("加载 JSON 并渲染键值", async () => {
    const fetchMock = stubFetch('{"name":"file-viewer","version":"1.0.0"}');
    const wrapper = mount(JsonViewer, { props: { src: srcFixture } });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(srcFixture);
    expect(wrapper.find(".jv-container").exists()).toBe(true);
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("file-viewer");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("加载对象地址时取 url 字段", async () => {
    const fetchMock = stubFetch('{"a":1}');
    const wrapper = mount(JsonViewer, {
      props: { src: { url: srcFixture, fileEncoding: "gbk" } },
    });
    await flushPromises();

    expect(fetchMock).toHaveBeenCalledWith(srcFixture);
    await vi.waitFor(() => {
      expect(wrapper.find(".jv-code").text()).toContain("a");
    });
  });

  it("空地址上报错误且不发起请求", async () => {
    const fetchMock = stubFetch("{}");
    const wrapper = mount(JsonViewer, { props: { src: "" } });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("文件地址为空");
  });

  it("响应 404 时上报错误", async () => {
    stubFetch("{}", { status: 404 });
    const wrapper = mount(JsonViewer, { props: { src: srcFixture } });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toContain("404");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("响应体不是合法 JSON 时上报错误", async () => {
    stubFetch("<html>oops</html>");
    const wrapper = mount(JsonViewer, { props: { src: srcFixture } });
    await flushPromises();

    expect(wrapper.emitted("error")).toHaveLength(1);
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("contentLoader 收到文件地址与编码", async () => {
    const fetchMock = stubFetch("{}");
    const contentLoader = vi.fn(() => ({ loaded: true }));
    const wrapper = mount(JsonViewer, {
      props: { src: { url: srcFixture, fileEncoding: "gbk" }, contentLoader },
    });
    await flushPromises();

    expect(fetchMock).not.toHaveBeenCalled();
    expect(contentLoader).toHaveBeenCalledWith(srcFixture, "gbk");
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("loaded");
    });
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("contentLoader 抛错时上报错误", async () => {
    const contentLoader = vi.fn(() => {
      throw new Error("loader failed");
    });
    const wrapper = mount(JsonViewer, {
      props: { src: srcFixture, contentLoader },
    });
    await flushPromises();

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as Error).message).toBe("loader failed");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("关闭复制按钮（jsonViewerProps.copyable 为 false）", async () => {
    stubFetch('{"a":1}');
    const copyableWrapper = mount(JsonViewer, {
      props: { src: srcFixture },
    });
    await flushPromises();
    expect(copyableWrapper.find(".jv-button").exists()).toBe(true);

    const plainWrapper = mount(JsonViewer, {
      props: { src: srcFixture, jsonViewerProps: { copyable: false } },
    });
    await flushPromises();
    expect(plainWrapper.find(".jv-button").exists()).toBe(false);
  });

  it("切换地址后重新加载", async () => {
    const fetchMock = stubFetch('{"first":1}');
    const wrapper = mount(JsonViewer, { props: { src: srcFixture } });
    await flushPromises();
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("first");
    });

    fetchMock.mockImplementation(
      async () => new Response('{"second":2}', { status: 200 }),
    );
    await wrapper.setProps({ src: "https://example.com/b.json" });
    await flushPromises();

    expect(fetchMock).toHaveBeenLastCalledWith("https://example.com/b.json");
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain("second");
    });
    expect(wrapper.emitted("ready")).toHaveLength(2);
  });

  it("切换到空地址时上报错误", async () => {
    stubFetch('{"a":1}');
    const wrapper = mount(JsonViewer, { props: { src: srcFixture } });
    await flushPromises();

    await wrapper.setProps({ src: "" });
    await flushPromises();

    expect(wrapper.emitted("error")).toHaveLength(1);
  });
});

// disk.sample.cat 只有在带代理时才可达（沙箱内 Node fetch 直连超时），
// 因此真实样本先落到 test/fixtures/samples，测试时用 mock 响应回放；
// story 里仍用远程地址，浏览器侧可直接请求。
const srcFixtures = {
  sample1: "https://disk.sample.cat/samples/json/sample-1.json",
  sample2: "https://disk.sample.cat/samples/json/sample-2.json",
};

describe("JsonViewer 真实样本内容", () => {
  it("渲染 sample-2.json 的 users 数组", async () => {
    stubFetch(sample2Raw);
    const wrapper = mount(JsonViewer, { props: { src: srcFixtures.sample2 } });

    await vi.waitFor(
      () => {
        expect(wrapper.text()).toContain("users");
      },
      { timeout: 10000, interval: 200 },
    );

    expect(wrapper.text()).toContain("John Doe");
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  }, 20000);

  it("渲染 sample-1.json 的嵌套 store 结构", async () => {
    stubFetch(sample1Raw);
    const wrapper = mount(JsonViewer, {
      props: { src: srcFixtures.sample1, jsonViewerProps: { expandDepth: 2 } },
    });

    await vi.waitFor(
      () => {
        expect(wrapper.emitted("ready")).toHaveLength(1);
      },
      { timeout: 10000, interval: 200 },
    );

    expect(wrapper.text()).toContain("Sample.Cat Store");
    expect(wrapper.find(".jv-container").exists()).toBe(true);
    expect(wrapper.emitted("error")).toBeUndefined();
  }, 20000);
});
