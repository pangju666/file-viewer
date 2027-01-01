import { flushPromises, mount, type ComponentMountingOptions, type Stubs } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DwgViewer from "@/components/viewer/DwgViewer.vue";
import type { DwgViewerSource } from "@/types/common.ts";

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
    create: () => mocks.create(),
  },
}));

// dxf-viewer 探活成功：走内嵌 DxfViewer（DXF 分支）；SVG 兜底分支由 fallback 用例覆盖。
vi.mock("dxf-viewer", () => ({}));
vi.mock("viewerjs", () => ({ default: class {} }));
vi.mock("viewerjs/dist/viewer.css", () => ({}));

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
  options: {
    stubs?: Stubs;
    slots?: ComponentMountingOptions<typeof DwgViewer>["slots"];
  } = {},
) => {
  const wrapper = mount(DwgViewer, {
    props: { source: DWG_URL, ...props },
    slots: options.slots,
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

    it("Blob 来源经 arrayBuffer 读取后转换", async () => {
      const file = new File([DWG_BYTES], "sample.dwg", {
        type: "image/vnd.dwg",
      });
      await mountDwg({ source: file });

      expect(mocks.writeDxf).toHaveBeenCalledTimes(1);
      expect(mocks.writeDxf.mock.calls[0][0]).toBeInstanceOf(ArrayBuffer);
    });

    it("对象来源的 DXF 附属配置透传给内嵌 DxfViewer", async () => {
      const workerFactory = () => null as unknown as Worker;
      const source: DwgViewerSource = {
        source: DWG_URL,
        fileEncoding: "gbk",
        fonts: ["https://example.com/font.ttf"],
        workerFactory,
      };

      const wrapper = await mountDwg({ source });

      const dxf = wrapper.findComponent(DxfStub);
      const dxfSource = dxf.props("source") as {
        url: string;
        fileEncoding: string;
        fonts: string[];
        workerFactory: () => Worker;
      };
      expect(dxfSource.url).toBe("blob:mock");
      expect(dxfSource.fileEncoding).toBe("gbk");
      expect(dxfSource.fonts).toEqual(["https://example.com/font.ttf"]);
      expect(dxfSource.workerFactory).toBe(workerFactory);
    });
  });

  describe("进度与事件", () => {
    it("下载阶段按进度百分比上报 fetch 进度", async () => {
      const wrapper = await mountDwg();

      const fetchProgress = (wrapper.emitted("progress") ?? []).filter(
        (event) => event[0] === "fetch",
      );
      expect(fetchProgress.length).toBeGreaterThan(0);
      const last = fetchProgress.at(-1)!;
      expect(last[1]).toBe(100);
    });

    it("切换来源后重新转换并复用同一转换实例", async () => {
      const wrapper = await mountDwg();

      await wrapper.setProps({ source: "https://example.com/other.dwg" });
      await flushPromises();
      await nextTick();

      expect(mocks.create).toHaveBeenCalledTimes(1);
      expect(mocks.writeDxf).toHaveBeenCalledTimes(2);
    });

    it("切源后旧代加载器晚到的字节不触发旧代转换", async () => {
      const oldBuf = DWG_BYTES.buffer;
      const newBuf = new Uint8Array([0x07, 0x08, 0x09]).buffer;
      let resolveOld: (value: ArrayBuffer) => void;
      const oldPending = new Promise<ArrayBuffer>((resolve) => {
        resolveOld = resolve;
      });
      let callCount = 0;
      const contentLoader = vi.fn(async () => {
        callCount += 1;
        return callCount === 1 ? oldPending : newBuf;
      });

      const wrapper = await mountDwg({ contentLoader });
      await flushPromises();

      // 首代加载器挂起中，切到新来源，新代字节完成一次转换
      await wrapper.setProps({ source: "https://example.com/other.dwg" });
      await flushPromises();
      await nextTick();
      expect(mocks.writeDxf).toHaveBeenCalledTimes(1);

      // 旧代字节此时才放行，必须被代际守卫丢弃，不再触发旧代转换
      resolveOld!(oldBuf);
      await flushPromises();
      await nextTick();

      expect(mocks.writeDxf).toHaveBeenCalledTimes(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });
  });

  describe("插槽", () => {
    it("dxf 插槽替换默认内嵌 DXF 预览器并透传图纸地址", async () => {
      const wrapper = await mountDwg(
        { showLoading: false },
        {
          slots: {
            dxf: `<template #dxf="{ url }"><div class="custom-dxf">{{ url }}</div></template>`,
          },
        },
      );

      expect(wrapper.find(".custom-dxf").exists()).toBe(true);
      expect(wrapper.findComponent(DxfStub).exists()).toBe(false);
      expect(wrapper.find(".custom-dxf").text()).toBe("blob:mock");
    });

    it("image 插槽替换默认内嵌图片预览器并透传图纸地址", async () => {
      const wrapper = await mountDwg(
        { mode: "image", showLoading: false },
        {
          slots: {
            image: `<template #image="{ url }"><div class="custom-image">{{ url }}</div></template>`,
          },
        },
      );

      expect(wrapper.find(".custom-image").exists()).toBe(true);
      expect(wrapper.findComponent(ImageStub).exists()).toBe(false);
      expect(wrapper.find(".custom-image").text()).toBe("blob:mock");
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

    it("子预览器的 Error 错误原样透传", async () => {
      const wrapper = await mountDwg();
      const dxf = wrapper.findComponent(DxfStub);

      const cause = new Error("some failure");
      dxf.vm.$emit("error", cause);
      await nextTick();

      const errors = wrapper.emitted("error");
      expect(errors).toHaveLength(1);
      expect(errors?.[0]?.[0]).toBe(cause);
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
