import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NSpin } from "naive-ui";
import XmindViewer from "@/components/viewer/XmindViewer.vue";

const XMIND_URL = "https://example.com/sample.xmind";
const XMIND_BYTES = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);

// 桩住 `xmind-embed-viewer`：记录每次构造参数、注册的就绪回调与最终载入的字节，
// 便于在测试内手动触发 `map-ready` 并断言透传配置。
const mocks = vi.hoisted(() => ({
  instances: [] as Array<{
    args: Record<string, unknown>;
    listeners: Record<string, Array<() => void>>;
    loaded: ArrayBuffer | undefined;
    loadCalls: number;
  }>,
  throwOnLoad: false,
}));

vi.mock("xmind-embed-viewer", () => ({
  XMindEmbedViewer: class {
    args: Record<string, unknown>;
    listeners: Record<string, Array<() => void>> = {};
    loaded: ArrayBuffer | undefined;
    loadCalls = 0;

    constructor(args: Record<string, unknown>) {
      this.args = args;
      mocks.instances.push(this);
    }

    addEventListener(event: string, cb: () => void) {
      (this.listeners[event] ??= []).push(cb);
    }

    removeEventListener(event: string, cb: () => void) {
      const listeners = this.listeners[event];
      if (listeners) {
        this.listeners[event] = listeners.filter((fn) => fn !== cb);
      }
    }

    load(buffer: ArrayBuffer) {
      this.loadCalls += 1;
      this.loaded = buffer;
      if (mocks.throwOnLoad) {
        throw new Error("load boom");
      }
    }
  },
}));

const stubFetch = (
  body: Uint8Array,
  status = 200,
  options: { chunks?: Uint8Array[]; contentLength?: string } = {},
) => {
  const chunks = options.chunks ?? [body];
  let index = 0;
  const reader = {
    read: async () => {
      if (index >= chunks.length) {
        return { done: true, value: undefined };
      }
      const value = chunks[index++];
      return { done: false, value };
    },
  };
  const contentLength = options.contentLength ?? String(body.length);
  const fetchMock = vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => contentLength },
    body: { getReader: () => reader },
    text: async () => "",
  }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const mountXmind = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(XmindViewer, {
    props: { source: XMIND_URL, ...props },
  });
  await flushPromises();
  return wrapper;
};

beforeEach(() => {
  mocks.instances.length = 0;
  mocks.throwOnLoad = false;
  stubFetch(XMIND_BYTES);
});

describe("XmindViewer", () => {
  it("远程来源读取字节后载入查看器，就绪事件触发 ready", async () => {
    const wrapper = await mountXmind();

    expect(mocks.instances).toHaveLength(1);
    const viewer = mocks.instances[0];
    expect(viewer.loaded).toBeInstanceOf(ArrayBuffer);

    // 载入文件先进入 render 阶段并上报 0，map-ready 后再上报 100
    expect(wrapper.emitted("progress")).toContainEqual(["render", 0]);

    viewer.listeners["map-ready"][0]();
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted("ready")).toHaveLength(1);
    const progress = wrapper.emitted("progress")?.at(-1) as [string, number];
    expect(progress[0]).toBe("render");
    expect(progress[1]).toBe(100);
  });

  it("Blob 来源直读字节，不发起请求", async () => {
    const fetchMock = stubFetch(XMIND_BYTES);
    const file = new File([XMIND_BYTES], "sample.xmind", {
      type: "application/vnd.xmind.workbook",
    });
    await mountXmind({ source: file });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.instances[0].loaded).toBeInstanceOf(ArrayBuffer);
  });

  it("自定义 contentLoader 返回的字节载入查看器", async () => {
    const customBuffer = new Uint8Array([0x01, 0x02, 0x03]).buffer;
    const contentLoader = vi.fn(async () => customBuffer);

    await mountXmind({ contentLoader });

    expect(contentLoader).toHaveBeenCalledTimes(1);
    expect(contentLoader).toHaveBeenCalledWith(
      XMIND_URL,
      expect.any(Function),
      expect.any(AbortSignal),
    );
    expect(mocks.instances[0].loaded).toBe(customBuffer);
  });

  it("viewerOptions 透传给查看器构造参数", async () => {
    await mountXmind({
      viewerOptions: {
        region: "cn",
        isPitchModeDisabled: true,
      },
    });

    const args = mocks.instances[0].args;
    expect(args.region).toBe("cn");
    expect(args.isPitchModeDisabled).toBe(true);
    expect(args.styles).toEqual({ width: "100%", height: "100%" });
  });

  it("空地址发出 empty-source 且不载入文件", async () => {
    const wrapper = await mountXmind({ source: "" });

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
    // 实例化与文件加载解耦：空源仍先初始化查看器，但不会载入文件数据
    expect(mocks.instances).toHaveLength(1);
    expect(mocks.instances[0].loaded).toBeUndefined();
  });

  it("远程响应非 2xx 时发出 error 且不发 ready", async () => {
    stubFetch(XMIND_BYTES, 500);
    const wrapper = await mountXmind();

    expect(wrapper.emitted("ready")).toBeUndefined();
    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toEqual(expect.objectContaining({ status: 500 }));
  });

  it("网络请求被中断或拒绝时发出 error 且不发 ready", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new TypeError("network down"))),
    );
    const wrapper = await mountXmind();

    expect(wrapper.emitted("ready")).toBeUndefined();
    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("network down");
  });

  it("响应体不可读取时发出 error 且不发 ready", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => String(XMIND_BYTES.length) },
      body: null,
      text: async () => "",
    })));
    const wrapper = await mountXmind();

    expect(wrapper.emitted("ready")).toBeUndefined();
    expect(wrapper.emitted("error")).toHaveLength(1);
    expect(wrapper.emitted("error")?.[0]?.[0]).toEqual(
      expect.objectContaining({ status: 200 }),
    );
  });

  it("查看器载入文件抛错时包装为 Error 并发出 error，不发 ready", async () => {
    mocks.throwOnLoad = true;
    const wrapper = await mountXmind();

    expect(wrapper.emitted("ready")).toBeUndefined();
    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("load boom");
  });

  it("切换来源复用同一查看器实例并重新载入", async () => {
    const wrapper = await mountXmind();
    const firstLoaded = mocks.instances[0].loaded;

    await wrapper.setProps({ source: "https://example.com/other.xmind" });
    await flushPromises();

    expect(mocks.instances).toHaveLength(1);
    expect(mocks.instances[0].loadCalls).toBe(2);
    expect(mocks.instances[0].loaded).not.toBe(firstLoaded);
  });

  it("切源后旧代加载器晚到的字节不载入查看器", async () => {
    const oldBuf = new Uint8Array([0x01, 0x02]).buffer;
    const newBuf = new Uint8Array([0x03, 0x04]).buffer;
    let resolveOld: (value: ArrayBuffer) => void;
    const oldPending = new Promise<ArrayBuffer>((resolve) => {
      resolveOld = resolve;
    });
    let callCount = 0;
    const contentLoader = vi.fn(async () => {
      callCount += 1;
      return callCount === 1 ? oldPending : newBuf;
    });

    const wrapper = await mountXmind({ contentLoader });
    await flushPromises();

    // 首代加载器挂起中，切到新来源，新代字节立即载入查看器
    await wrapper.setProps({ source: "https://example.com/other.xmind" });
    await flushPromises();
    expect(mocks.instances[0].loaded).toBe(newBuf);

    const loadCallsAfterNew = mocks.instances[0].loadCalls;

    // 旧代字节此时才放行，必须被代际守卫丢弃，不得再次载入查看器
    resolveOld!(oldBuf);
    await flushPromises();

    expect(mocks.instances[0].loaded).toBe(newBuf);
    expect(mocks.instances[0].loadCalls).toBe(loadCallsAfterNew);
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("已加载文件后置空来源，发出 empty-source 且不再载入文件", async () => {
    const wrapper = await mountXmind();
    const firstLoaded = mocks.instances[0].loaded;

    await wrapper.setProps({ source: "" });
    await flushPromises();

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
    expect(mocks.instances[0].loadCalls).toBe(1);
    expect(mocks.instances[0].loaded).toBe(firstLoaded);
  });

  it("分块下载时上报 fetch 阶段进度百分比", async () => {
    const half = XMIND_BYTES.slice(0, 2);
    const rest = XMIND_BYTES.slice(2, 4);
    stubFetch(XMIND_BYTES, 200, { chunks: [half, rest] });

    const wrapper = await mountXmind();

    const progress = wrapper.emitted("progress") ?? [];
    expect(progress).toContainEqual(["fetch", 50]);
    expect(progress).toContainEqual(["fetch", 100]);
  });

  it("响应未返回有效 Content-Length 时不上报 fetch 进度", async () => {
    stubFetch(XMIND_BYTES, 200, { contentLength: "0" });

    const wrapper = await mountXmind();

    const phases = (wrapper.emitted("progress") ?? []).map(([phase]) => phase);
    expect(phases).not.toContain("fetch");
  });

  it("未传 viewerOptions 时默认使用 cn 区域", async () => {
    await mountXmind();

    expect(mocks.instances[0].args.region).toBe("cn");
  });

  it("loadingSize 透传到加载指示器", async () => {
    const wrapper = await mountXmind({ loadingSize: "small" });

    expect(wrapper.findComponent(NSpin).props("size")).toBe("small");
  });

  it("showLoading 关闭时查看器容器仍渲染在兜底分支", async () => {
    const wrapper = await mountXmind({ showLoading: false });

    expect(wrapper.find(".pangju-wh-100").exists()).toBe(true);
  });

  it("卸载时移除查看器就绪监听", async () => {
    const wrapper = await mountXmind();
    const viewer = mocks.instances[0];
    expect(viewer.listeners["map-ready"]).toHaveLength(1);

    await wrapper.unmount();
    expect(viewer.listeners["map-ready"]).toHaveLength(0);
  });
});
