import { flushPromises, mount, type Stubs } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";
import type { CompressionViewerProps } from "@/types/options.ts";
import { detectFileType, getMimeType } from "@pangju666/utils/file";

// 组件 onMounted 会动态 import("libarchive.js")，这里把 Archive 构造器替换为桩，
// 通过 open 返回的读取器桩控制加密状态与解析结果
const mocks = vi.hoisted(() => ({
  init: vi.fn(),
  open: vi.fn(),
}));

vi.mock("libarchive.js", () => ({
  Archive: { init: mocks.init, open: mocks.open },
}));

// 隔离二进制嗅探：file-type 等依赖不在单测环境链接，这里按用例需要回填桩结果，
// 避免真实包体嗅探带来的不确定类型/扩展名。
vi.mock("@pangju666/utils/file", () => ({
  OCTET_STREAM_MIME_TYPE: "application/octet-stream",
  detectFileType: vi.fn(),
  getExtensionSync: vi.fn((name?: string) => {
    if (!name) return undefined;
    const idx = name.lastIndexOf(".");
    return idx >= 0 ? name.slice(idx + 1).toLowerCase() : undefined;
  }),
  getMimeTypeCharsetSync: vi.fn(() => "utf-8"),
  getMimeType: vi.fn(),
}));

const makeZipFile = (): File =>
  new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], "sample.zip", {
    type: "application/zip",
  });

const makeReader = (
  encrypted: boolean,
  entries: Record<string, unknown> = {},
) => ({
  hasEncryptedData: vi.fn().mockResolvedValue(encrypted),
  extractFiles: vi.fn().mockResolvedValue(entries),
  close: vi.fn().mockResolvedValue(undefined),
  usePassword: vi.fn().mockResolvedValue(undefined),
});

// NTree 桩：透传节点数据与 node-props，点击叶子/目录时回写触发对应节点的 onClick，
// 便于在 jsdom 下验证 `click-file` 事件链路，不必依赖 naive-ui 真实树的 DOM 交互。
const NTreeStub = {
  name: "NTree",
  props: ["data", "nodeProps"],
  methods: {
    // 模拟 naive-ui：nodeProps 返回的 onClick 需挂到节点元素上触发
    handle(
      option: { isLeaf?: boolean; disabled?: boolean; [key: string]: unknown },
      nodeProps?: (ctx: { option: typeof option }) => { onClick?: () => void },
    ) {
      const props = nodeProps?.({ option });
      props?.onClick?.();
    },
  },
  template: `<div class="n-tree-stub">
    <template v-for="node in data" :key="node.key">
      <div class="tree-node" @click="handle(node, nodeProps)">
        <template v-for="child in node.children" :key="child.key">
          <div class="tree-child" :data-key="child.key" @click="handle(child, nodeProps)">
            {{ child.label }}
          </div>
        </template>
      </div>
    </template>
  </div>`,
};

// 桩一个返回压缩包响应的 fetch；非 2xx 或抛错场景分别由用例覆盖。
// 用手工伪 Response：jsdom 的 Blob 缺少 stream()，交给 undici `new Response(blob)` 会构造失败。
const stubFetch = (body: Blob | string, init: { status?: number } = {}) => {
  const status = init.status ?? 200;
  const toBytes = async (): Promise<Uint8Array> => {
    if (body instanceof Blob) {
      return new Uint8Array(await body.arrayBuffer());
    }
    return new TextEncoder().encode(body);
  };
  let delivered = false;
  const streamReader = {
    read: async () => {
      if (delivered) {
        return { done: true, value: undefined };
      }
      delivered = true;
      return { done: false, value: await toBytes() };
    },
  };
  const fetchMock = vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "4" },
    body: { getReader: () => streamReader },
    blob: async () => (body instanceof Blob ? body : new Blob([body])),
    text: async () => String(body),
  }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const mountCompression = async (
  props: Record<string, unknown>,
  options: { stubs?: Stubs } = {},
) => {
  const wrapper = mount(CompressionViewer, {
    props: props as CompressionViewerProps,
    global: { stubs: options.stubs ?? {} },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

describe("CompressionViewer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // 默认嗅探失败、按传入/响应 MIME 兜底，个别用例再按需覆盖。
    vi.mocked(detectFileType).mockResolvedValue(undefined);
    vi.mocked(getMimeType).mockResolvedValue("application/zip");
  });

  it("描述对象缺少文件时发出 empty-source，不打开归档读取器", async () => {
    const wrapper = await mountCompression({ source: {} });

    expect(wrapper.emitted("empty-source")).toHaveLength(1);
    expect(mocks.open).not.toHaveBeenCalled();
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("MIME 不在压缩包清单时发出 unsupported-type，不打开归档读取器", async () => {
    const file = new File(["x"], "a.txt", { type: "text/plain" });

    const wrapper = await mountCompression({ source: file });

    expect(wrapper.emitted("unsupported-type")).toHaveLength(1);
    expect(mocks.open).not.toHaveBeenCalled();
  });

  it("MIME 未命中但扩展名命中压缩包清单时放行解析", async () => {
    const file = new File(["x"], "sample.zip", {
      type: "application/octet-stream",
    });
    const inner = new File(["hello"], "note.txt", { type: "text/plain" });
    const reader = makeReader(false, { "note.txt": inner });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({ source: file });

    expect(mocks.open).toHaveBeenCalled();
    expect(wrapper.emitted("unsupported-type")).toBeUndefined();
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("解析成功后发出 ready 并关闭读取器", async () => {
    const inner = new File(["hello"], "note.txt", { type: "text/plain" });
    const reader = makeReader(false, { "note.txt": inner });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({ source: makeZipFile() });

    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(reader.extractFiles).toHaveBeenCalled();
    expect(reader.close).toHaveBeenCalled();
  });

  it("加密压缩包且无法提供密码时发出 password-required", async () => {
    const reader = makeReader(true);
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({ source: makeZipFile() });

    expect(wrapper.emitted("password-required")).toHaveLength(1);
    expect(reader.usePassword).not.toHaveBeenCalled();
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("解析阶段 worker 异常时包装为“文件解压失败”Error 并发出 error", async () => {
    const reader = makeReader(false, {});
    reader.extractFiles.mockRejectedValueOnce(new Error("worker boom"));
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({ source: makeZipFile() });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("文件解压失败");
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("描述对象携带密码时使用密码并解析完成", async () => {
    const inner = new File(["hello"], "note.txt", { type: "text/plain" });
    const reader = makeReader(true, { "note.txt": inner });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({
      source: { file: makeZipFile(), password: "123456" },
    });

    expect(reader.usePassword).toHaveBeenCalledWith("123456");
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("字符串地址拉取成功后规整为 File 并解析完成", async () => {
    const fetchMock = stubFetch(
      new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]),
    );
    const inner = new File(["hello"], "note.txt", { type: "text/plain" });
    const reader = makeReader(false, { "note.txt": inner });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({
      source: "https://example.com/a.zip",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com/a.zip",
      expect.objectContaining({ redirect: "error" }),
    );
    expect(mocks.open.mock.calls[0][0]).toBeInstanceOf(File);
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(reader.close).toHaveBeenCalled();
  });

  it("流式下载时上报 fetch 阶段进度", async () => {
    const chunks = [new Uint8Array([0x50, 0x4b]), new Uint8Array([0x03, 0x04])];
    let idx = 0;
    const streamReader = {
      read: async () =>
        idx < chunks.length
          ? { done: false, value: chunks[idx++] }
          : { done: true, value: undefined },
    };
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => "4" },
      body: { getReader: () => streamReader },
      blob: async () => new Blob(chunks),
      text: async () => "",
    }));
    vi.stubGlobal("fetch", fetchMock);

    const inner = new File(["hello"], "note.txt", { type: "text/plain" });
    const archReader = makeReader(false, { "note.txt": inner });
    mocks.open.mockResolvedValueOnce(archReader);

    const wrapper = await mountCompression({
      source: "https://example.com/a.zip",
    });

    const fetchProgress = (wrapper.emitted("progress") ?? []).filter(
      (event) => event[0] === "fetch",
    );
    expect(fetchProgress).toEqual([
      ["fetch", 0],
      ["fetch", 50],
      ["fetch", 100],
    ]);
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("字符串地址返回非 2xx 时上报下载错误且不打开读取器", async () => {
    stubFetch("not found", { status: 404 });

    const wrapper = await mountCompression({
      source: "https://example.com/a.zip",
    });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect((error as { status: number }).status).toBe(404);
    expect(mocks.open).not.toHaveBeenCalled();
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("对象携带字符串地址与 mimeType 时按传入类型拉取", async () => {
    const fetchMock = stubFetch(
      new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]),
    );
    const inner = new File(["hello"], "note.txt", { type: "text/plain" });
    const reader = makeReader(false, { "note.txt": inner });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({
      source: {
        file: "https://example.com/a.zip",
        mimeType: "application/zip",
      },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com/a.zip",
      expect.objectContaining({ redirect: "error" }),
    );
    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("对象 file 为 Blob 时规整为 File 后解析", async () => {
    const blob = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], {
      type: "application/zip",
    });
    const inner = new File(["hello"], "note.txt", { type: "text/plain" });
    const reader = makeReader(false, { "note.txt": inner });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({
      source: { file: blob, mimeType: "application/zip" },
    });

    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(mocks.open.mock.calls[0][0]).toBeInstanceOf(File);
  });

  it("字符串地址遇到加密包时提示需要密码并关闭读取器", async () => {
    stubFetch(new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])]));
    const reader = makeReader(true);
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({
      source: "https://example.com/a.zip",
    });

    expect(reader.usePassword).not.toHaveBeenCalled();
    expect(reader.close).toHaveBeenCalled();
    expect(wrapper.emitted("password-required")).toHaveLength(1);
  });

  it("Blob 遇到加密包时提示需要密码并关闭读取器", async () => {
    const blob = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04])], {
      type: "application/zip",
    });
    // 裸 Blob 无显式 MIME，需靠内容嗅探判定为压缩包
    vi.mocked(detectFileType).mockResolvedValueOnce({
      mime: "application/zip",
      ext: "zip",
    });
    const reader = makeReader(true);
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({ source: blob });

    expect(reader.usePassword).not.toHaveBeenCalled();
    expect(reader.close).toHaveBeenCalled();
    expect(wrapper.emitted("password-required")).toHaveLength(1);
  });

  it("拉取网络异常时透传原始错误", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );

    const wrapper = await mountCompression({
      source: "https://example.com/a.zip",
    });

    const [error] = wrapper.emitted("error")?.[0] ?? [];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Failed to fetch");
    expect(mocks.open).not.toHaveBeenCalled();
  });

  it("嵌套目录递归构建文件树", async () => {
    const inner = new File(["hello"], "inner.txt", { type: "text/plain" });
    const reader = makeReader(false, { docs: { "inner.txt": inner } });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression(
      { source: makeZipFile() },
      { stubs: { Tree: NTreeStub } },
    );

    const data = wrapper.findComponent(NTreeStub).props("data") as Array<{
      label: string;
      children?: Array<unknown>;
    }>;
    expect(data[0].label).toBe("docs");
    expect(data[0].children?.length).toBe(1);
  });

  it("嗅探缺失时按条目名后缀回填扩展名", async () => {
    const inner = new File(["hello"], "photo.png", { type: "image/png" });
    const reader = makeReader(false, { "photo.png": inner });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression(
      { source: makeZipFile() },
      { stubs: { Tree: NTreeStub } },
    );

    const data = wrapper.findComponent(NTreeStub).props("data") as Array<{
      extension?: string;
    }>;
    expect(data[0].extension).toBe("png");
  });

  it("点击叶子文件时回传文件及其类型信息", async () => {
    const inner = new File(["hello"], "note.txt", { type: "text/plain" });
    const reader = makeReader(false, { "note.txt": inner });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression(
      { source: makeZipFile() },
      { stubs: { Tree: NTreeStub } },
    );

    await wrapper.find(".tree-node").trigger("click");

    const [file, mimeType, extension, fileEncoding] =
      wrapper.emitted("click-file")?.[0] ?? [];
    expect(file).toBe(inner);
    expect(mimeType).toBe("application/octet-stream");
    expect(extension).toBe("txt");
    expect(fileEncoding).toBe("utf-8");
  });

  it("showPreview 为 true 时渲染双栏布局", async () => {
    const inner = new File(["hello"], "note.txt", { type: "text/plain" });
    const reader = makeReader(false, { "note.txt": inner });
    mocks.open.mockResolvedValueOnce(reader);

    const wrapper = await mountCompression({
      source: makeZipFile(),
      showPreview: true,
    });

    expect(wrapper.find(".pangju-h-100").exists()).toBe(true);
  });

  it("切源后旧代解压晚到的结果不覆盖新代文件树", async () => {
    const innerA = new File(["old"], "a.txt", { type: "text/plain" });
    const innerB = new File(["new"], "b.txt", { type: "text/plain" });

    // 旧代读取器的解压结果先挂起，待切源后再手动放行
    let resolveOld: (entries: Record<string, unknown>) => void;
    const oldDeferred = new Promise<Record<string, unknown>>((resolve) => {
      resolveOld = resolve;
    });

    const readerA = makeReader(false, {});
    readerA.extractFiles.mockReturnValue(oldDeferred);
    const readerB = makeReader(false, { "b.txt": innerB });

    mocks.open.mockResolvedValueOnce(readerA).mockResolvedValueOnce(readerB);

    const wrapper = await mountCompression(
      { source: makeZipFile() },
      { stubs: { Tree: NTreeStub } },
    );

    // 切到第二个压缩包，新代读取器立即解析完成
    await wrapper.setProps({ source: makeZipFile() });
    await flushPromises();

    const labelsAfterNew = () =>
      (
        wrapper.findComponent(NTreeStub).props("data") as Array<{
          label: string;
        }>
      ).map((node) => node.label);
    expect(labelsAfterNew()).toEqual(["b.txt"]);

    // 旧代解压此时才返回，结果必须被代际守卫丢弃，不得覆盖新代文件树
    resolveOld!({ "a.txt": innerA });
    await flushPromises();

    expect(labelsAfterNew()).toEqual(["b.txt"]);
    expect(readerA.close).toHaveBeenCalled();
  });
});
