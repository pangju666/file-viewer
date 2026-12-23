import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
  }>,
}));

vi.mock("xmind-embed-viewer", () => ({
  XMindEmbedViewer: class {
    args: Record<string, unknown>;
    listeners: Record<string, Array<() => void>> = {};
    loaded: ArrayBuffer | undefined;

    constructor(args: Record<string, unknown>) {
      this.args = args;
      mocks.instances.push(this);
    }

    addEventListener(event: string, cb: () => void) {
      (this.listeners[event] ??= []).push(cb);
    }

    load(buffer: ArrayBuffer) {
      this.loaded = buffer;
    }
  },
}));

const stubFetch = (body: Uint8Array, status = 200) => {
  let delivered = false;
  const reader = {
    read: async () => {
      if (delivered) {
        return { done: true, value: undefined };
      }
      delivered = true;
      return { done: false, value: body };
    },
  };
  const fetchMock = vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => String(body.length) },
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
  stubFetch(XMIND_BYTES);
});

describe("XmindViewer", () => {
  it("远程来源读取字节后载入查看器，就绪事件触发 ready", async () => {
    const wrapper = await mountXmind();

    expect(mocks.instances).toHaveLength(1);
    const viewer = mocks.instances[0];
    expect(viewer.loaded).toBeInstanceOf(ArrayBuffer);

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

  it("viewerOptions 透传给查看器构造参数", async () => {
    await mountXmind({
      viewerOptions: {
        region: "cn",
        isPitchModeDisabled: true,
        styles: { height: "100%" },
      },
    });

    const args = mocks.instances[0].args;
    expect(args.region).toBe("cn");
    expect(args.isPitchModeDisabled).toBe(true);
    expect(args.styles).toEqual({ height: "100%" });
  });

  it("空地址发出 empty-source 且不构造查看器", async () => {
    const wrapper = await mountXmind({ source: "" });

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
    expect(mocks.instances).toHaveLength(0);
  });

  it("远程响应非 2xx 时发出 error 且不发 ready", async () => {
    stubFetch(XMIND_BYTES, 500);
    const wrapper = await mountXmind();

    expect(wrapper.emitted("ready")).toBeUndefined();
    expect(wrapper.emitted("error")).toHaveLength(1);
  });

  it("切换来源复用同一查看器实例并重新载入", async () => {
    const wrapper = await mountXmind();
    const firstLoaded = mocks.instances[0].loaded;

    await wrapper.setProps({ source: "https://example.com/other.xmind" });
    await flushPromises();

    expect(mocks.instances).toHaveLength(1);
    expect(mocks.instances[0].loaded).not.toBe(firstLoaded);
  });
});
