import { flushPromises, mount, type Stubs } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DwgViewer from "@/components/viewer/DwgViewer.vue";

const DWG_URL = "https://example.com/sample.dwg";
const DWG_BYTES = new Uint8Array([0x41, 0x42, 0x43]);

// 桩住 @mlightcad/libredwg-web：create 返回固定实例，各转换方法挂到 spies 上，
// 便于按用例切换 DXF / SVG 两条转换路径与失败分支。
const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  writeDxf: vi.fn(),
  readData: vi.fn(),
  convert: vi.fn(),
  free: vi.fn(),
  toSvg: vi.fn(),
}));

vi.mock("@mlightcad/libredwg-web", () => ({
  Dwg_File_Type: { DWG: "dwg" },
  LibreDwg: {
    create: (wasmUrl?: string) => mocks.create(wasmUrl),
  },
}));

// dxf-viewer 探活成功：走内嵌 DxfViewer（DXF 分支）；SVG 兜底分支由 fallback 用例覆盖。
vi.mock("dxf-viewer", () => ({}));

const DxfStub = {
  name: "DxfViewer",
  props: ["source", "showProgressBar"],
  emits: ["error", "ready", "progress"],
  template: '<div class="dxf-stub" />',
};

const ImageStub = {
  name: "ImageViewer",
  props: ["source"],
  emits: ["error", "ready"],
  template: '<div class="image-stub" />',
};

const makeInstance = () => ({
  dwg_write_dxf: mocks.writeDxf,
  dwg_read_data: mocks.readData,
  convert: mocks.convert,
  dwg_free: mocks.free,
  dwg_to_svg: mocks.toSvg,
});

// 桩一个返回 DWG 字节流的伪 Response，供 readResponseBytesWithProgress 分块读取。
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

const mountDwg = async (
  props: Record<string, unknown> = {},
  options: { stubs?: Stubs } = {},
) => {
  const wrapper = mount(DwgViewer, {
    props: { source: DWG_URL, ...props },
    global: {
      stubs: {
        DxfViewer: DxfStub,
        ImageViewer: ImageStub,
        ...(options.stubs ?? {}),
      },
    },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

beforeEach(() => {
  Object.values(mocks).forEach((spy) => spy.mockClear());
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock");
  mocks.create.mockResolvedValue(makeInstance());
  mocks.writeDxf.mockReturnValue(new Uint8Array([1, 2, 3]));
  mocks.readData.mockReturnValue(1);
  mocks.convert.mockReturnValue({});
  mocks.toSvg.mockReturnValue("<svg />");
  stubFetch(DWG_BYTES);
});

describe("DwgViewer", () => {
  describe("初始化与转换", () => {
    it("挂载后创建 LibreDwg 实例并走 DXF 转换分支", async () => {
      const wrapper = await mountDwg();

      expect(mocks.create).toHaveBeenCalledTimes(1);
      expect(mocks.writeDxf).toHaveBeenCalledTimes(1);
      const dxf = wrapper.findComponent(DxfStub);
      expect(dxf.exists()).toBe(true);
      expect(wrapper.findComponent(ImageStub).exists()).toBe(false);

      dxf.vm.$emit("ready");
      await nextTick();

      expect(wrapper.emitted("ready")).toHaveLength(1);
    });

    it("转换地址与 UTF-8 编码传给内嵌 DxfViewer", async () => {
      const wrapper = await mountDwg();

      const dxf = wrapper.findComponent(DxfStub);
      const source = dxf.props("source") as {
        url: string;
        fileEncoding: string;
      };

      expect(source.url).toBe("blob:mock");
      expect(source.fileEncoding).toBe("utf-8");
    });

    it("dxfViewerOptions 剔除受控 source 并强制关闭子进度条", async () => {
      const wrapper = await mountDwg({
        dxfViewerOptions: { showLayerList: false, source: "ignored" },
      });

      const dxf = wrapper.findComponent(DxfStub);

      expect(dxf.props("showProgressBar")).toBe(false);
      expect(dxf.props("source")).not.toHaveProperty("showLayerList");
    });

    it("libreDwgWasmUrl 透传给 LibreDwg.create", async () => {
      await mountDwg({ libreDwgWasmUrl: "/wasm/libredwg.wasm" });

      expect(mocks.create).toHaveBeenCalledWith("/wasm/libredwg.wasm");
    });

    it("Blob 来源经 arrayBuffer 读取后转换", async () => {
      const file = new File([DWG_BYTES], "sample.dwg", {
        type: "image/vnd.dwg",
      });
      await mountDwg({ source: file });

      expect(mocks.writeDxf).toHaveBeenCalledTimes(1);
      expect(mocks.writeDxf.mock.calls[0][0]).toBeInstanceOf(ArrayBuffer);
    });
  });

  describe("进度与事件", () => {
    it("转换完成后上报 convert 阶段 100% 进度", async () => {
      const wrapper = await mountDwg();

      const progress = wrapper.emitted("progress")?.at(-1) as [
        string,
        number,
      ];

      expect(progress[0]).toBe("convert");
      expect(progress[1]).toBe(100);
    });

    it("转换阶段按 0 到 100 上报 convert 进度", async () => {
      const wrapper = await mountDwg();

      const convertProgress = (wrapper.emitted("progress") ?? []).filter(
        (event) => event[0] === "convert",
      );
      expect(convertProgress).toEqual([
        ["convert", 0],
        ["convert", 100],
      ]);
    });

    it("下载阶段按已读字节上报 fetch 进度", async () => {
      const wrapper = await mountDwg();

      const fetchProgress = (wrapper.emitted("progress") ?? []).filter(
        (event) => event[0] === "fetch",
      );
      expect(fetchProgress.length).toBeGreaterThan(0);
      expect(fetchProgress.at(-1)?.[1]).toBe(100);
    });

    it("切换来源后重新转换并复用同一转换实例", async () => {
      const wrapper = await mountDwg();

      await wrapper.setProps({ source: "https://example.com/other.dwg" });
      await flushPromises();
      await nextTick();

      expect(mocks.create).toHaveBeenCalledTimes(1);
      expect(mocks.writeDxf).toHaveBeenCalledTimes(2);
    });
  });

  describe("错误态", () => {
    it("DXF 转换返回空时发出 error 且不发 ready", async () => {
      mocks.writeDxf.mockReturnValue(null);

      const wrapper = await mountDwg();

      expect(wrapper.emitted("ready")).toBeUndefined();
      const errors = wrapper.emitted("error");
      expect(errors).toHaveLength(1);
      expect((errors?.[0]?.[0] as Error).message).toBe("DWG 转换为 DXF 失败");
    });

    it("远程地址响应非 2xx 时发出 error", async () => {
      stubFetch(DWG_BYTES, 500);

      const wrapper = await mountDwg();

      expect(wrapper.emitted("ready")).toBeUndefined();
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    it("响应体不可读时发出 error", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({
          ok: true,
          status: 200,
          headers: { get: () => String(DWG_BYTES.length) },
          body: null,
          text: async () => "",
        })),
      );

      const wrapper = await mountDwg();

      expect(wrapper.emitted("ready")).toBeUndefined();
      expect(wrapper.emitted("error")).toHaveLength(1);
    });

    it("创建预览地址失败时发出 error 且不发 ready", async () => {
      vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
        throw new Error("url create boom");
      });

      const wrapper = await mountDwg();

      expect(wrapper.emitted("ready")).toBeUndefined();
      const errors = wrapper.emitted("error");
      expect(errors).toHaveLength(1);
      expect((errors?.[0]?.[0] as Error).message).toBe("创建图纸预览地址失败");
    });

    it("子预览器抛出非 Error 值时包装为 Error 后发出 error", async () => {
      const wrapper = await mountDwg();
      const dxf = wrapper.findComponent(DxfStub);

      dxf.vm.$emit("error", "some failure");
      await nextTick();

      const errors = wrapper.emitted("error");
      expect(errors).toHaveLength(1);
      expect(errors?.[0]?.[0]).toBeInstanceOf(Error);
      expect((errors?.[0]?.[0] as Error).message).toBe("some failure");
    });

    it("空地址发出 empty-source 且不调用转换方法", async () => {
      const wrapper = await mountDwg({ source: "" });

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
      expect(wrapper.emitted("ready")).toBeUndefined();
      expect(mocks.writeDxf).not.toHaveBeenCalled();
      expect(mocks.readData).not.toHaveBeenCalled();
    });
  });
});
