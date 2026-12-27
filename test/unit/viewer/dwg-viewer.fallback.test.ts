import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import DwgViewer from "@/components/viewer/DwgViewer.vue";

const DWG_URL = "https://example.com/sample.dwg";
const DWG_BYTES = new Uint8Array([0x41, 0x42, 0x43]);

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

// dxf-viewer 桩为空模块；用例以 `mode: "image"` 显式走 SVG（图片预览）兜底路径，
// 不依赖拒绝型动态 import，避免在 jsdom 下触达真实 viewerjs / dxf-viewer 依赖。
vi.mock("dxf-viewer", () => ({}));
vi.mock("viewerjs", () => ({ default: class {} }));
vi.mock("viewerjs/dist/viewer.css", () => ({}));

const DxfStub = {
  name: "DxfViewer",
  props: ["source"],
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

const mountDwg = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(DwgViewer, {
    props: { source: DWG_URL, mode: "image", ...props },
    global: { stubs: { DxfViewer: DxfStub, ImageViewer: ImageStub } },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

beforeEach(() => {
  Object.values(mocks).forEach((spy) => spy.mockClear());
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock");
  mocks.create.mockResolvedValue(makeInstance());
  mocks.readData.mockReturnValue(1);
  mocks.convert.mockReturnValue({});
  mocks.free.mockReturnValue(undefined);
  mocks.toSvg.mockReturnValue("<svg />");
  stubFetch(DWG_BYTES);
});

describe("DwgViewer 兜底分支", () => {
  it("dxf-viewer 不可用时走 SVG 路径并挂载图片预览", async () => {
    const wrapper = await mountDwg();

    expect(mocks.readData).toHaveBeenCalledTimes(1);
    expect(mocks.convert).toHaveBeenCalledTimes(1);
    expect(mocks.free).toHaveBeenCalledTimes(1);
    expect(mocks.toSvg).toHaveBeenCalledTimes(1);
    // 未走 DXF 转换分支
    expect(mocks.writeDxf).not.toHaveBeenCalled();

    expect(wrapper.findComponent(DxfStub).exists()).toBe(false);
    const image = wrapper.findComponent(ImageStub);
    expect(image.exists()).toBe(true);
    expect((image.props("source") as { url: string }).url).toBe("blob:mock");

    image.vm.$emit("ready");
    await nextTick();

    expect(wrapper.emitted("ready")).toHaveLength(1);
  });

  it("SVG 生成失败时发出 error 且不发 ready", async () => {
    mocks.toSvg.mockReturnValue("");

    const wrapper = await mountDwg();

    expect(wrapper.emitted("ready")).toBeUndefined();
    const errors = wrapper.emitted("error");
    expect(errors).toHaveLength(1);
    expect((errors?.[0]?.[0] as Error).message).toBe("DWG 转换为 SVG 失败");
  });

  it("读取 DWG 数据为空时发出 error 且不发 ready", async () => {
    mocks.readData.mockReturnValue(undefined);

    const wrapper = await mountDwg();

    expect(wrapper.emitted("ready")).toBeUndefined();
    const errors = wrapper.emitted("error");
    expect(errors).toHaveLength(1);
    expect((errors?.[0]?.[0] as Error).message).toBe("DWG 图纸数据解析失败");
  });

  it("图片预览器无参 error 原样以无参事件派发", async () => {
    const wrapper = await mountDwg();
    const image = wrapper.findComponent(ImageStub);

    image.vm.$emit("error");
    await nextTick();

    const errors = wrapper.emitted("error");
    expect(errors).toHaveLength(1);
    expect(errors?.[0]?.[0]).toBeUndefined();
  });

  it("LibreDwg 实例创建失败发出 module-load-failed 且不渲染预览", async () => {
    mocks.create.mockRejectedValue(new Error("wasm init fail"));

    const wrapper = await mountDwg();

    const failed = wrapper.emitted("module-load-failed");
    expect(failed).toHaveLength(1);
    expect(failed?.[0]?.[0]).toBe("@mlightcad/libredwg-web");
    expect(failed?.[0]?.[1]).toBeInstanceOf(Error);
    expect(wrapper.emitted("error")).toBeUndefined();
    expect(wrapper.findComponent(ImageStub).exists()).toBe(false);
  });
});
