import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NCheckbox, NLayoutSider, NProgress } from "naive-ui";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import { UTF_8_CHARSET } from "@pangju666/utils/dom";
import type { DxfViewerSource } from "@/types/common.ts";
import TestDxfFile2D from "../../assets/dxf/2d.dxf?url";
import TestDxfFile3D from "../../assets/dxf/3d.dxf?url";
import { dxfFixtures } from "../../fixtures/dxf.ts";

const DXF_SRC = TestDxfFile2D;

// 远程矢量图样本（fixtures 前两条），source 均为 URL 字符串，显式收窄为 string
const remoteSamples = dxfFixtures
  .slice(0, 2)
  .map((item) => ({ ...item, source: item.source as string }));

// vitest 会把 import.meta.url 改写成站点内路径，这里直接按工作目录定位样本
const fixturePath = (name: string): string =>
  resolve(process.cwd(), "test/assets/dxf", name);

type MockInstance = {
  container: HTMLElement;
  options: Record<string, unknown>;
  subscribers: Record<string, () => void>;
};

const mocks = vi.hoisted(() => {
  const spies = {
    load: vi.fn(),
    destroy: vi.fn(),
    showLayer: vi.fn(),
    subscribe: vi.fn(),
    clear: vi.fn(),
  };

  return {
    spies,
    instances: [] as MockInstance[],
    loadImpl: undefined as undefined | ((opts: unknown) => Promise<unknown>),
    layers: [] as Array<{
      name: string;
      displayName: string;
      visible: boolean;
    }>,
    colorArgs: [] as string[],
  };
});

vi.mock("three", () => ({
  Color: class Color {
    constructor(hex: string) {
      mocks.colorArgs.push(hex);
    }
  },
}));

vi.mock("dxf-viewer", () => {
  class DxfViewerMock {
    container: HTMLElement;
    options: Record<string, unknown>;
    subscribers: Record<string, () => void> = {};

    constructor(container: HTMLElement, options: Record<string, unknown>) {
      this.container = container;
      this.options = options;
      mocks.instances.push(this);
    }

    Subscribe(name: string, callback: () => void) {
      mocks.spies.subscribe(name);
      this.subscribers[name] = callback;
    }

    Load(options: unknown) {
      mocks.spies.load(options);
      return mocks.loadImpl ? mocks.loadImpl(options) : Promise.resolve();
    }

    Destroy() {
      mocks.spies.destroy();
    }

    ShowLayer(name: string, visible: boolean) {
      mocks.spies.showLayer(name, visible);
    }

    Clear() {
      mocks.spies.clear();
    }

    GetLayers() {
      return mocks.layers;
    }
  }

  return { DxfViewer: DxfViewerMock };
});

type MountProps = Partial<{
  source: DxfViewerSource | string;
  showProgressBar: boolean;
  showLayerList: boolean;
  showAllLayers: boolean;
  layerListWidth: number | string;
  progressBarHeight: number;
  viewerOptions: Record<string, unknown>;
}>;

// 组件在 onMounted 内动态 import("dxf-viewer")，挂载后需冲干净微任务再创建实例
const mountDxf = async (props: MountProps = {}) => {
  const wrapper = mount(DxfViewer, { props: { source: DXF_SRC, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const currentInstance = () => mocks.instances[mocks.instances.length - 1];

const triggerLoaded = async () => {
  currentInstance()?.subscribers.loaded?.();
  await nextTick();
};

const prepareLayers = async () => {
  mocks.layers = [
    { name: "0", displayName: "图层0", visible: true },
    { name: "A", displayName: "图层A", visible: true },
  ];
  const wrapper = await mountDxf();
  await triggerLoaded();
  return wrapper;
};

beforeEach(() => {
  mocks.instances.length = 0;
  mocks.layers = [];
  mocks.loadImpl = undefined;
  mocks.colorArgs.length = 0;
  Object.values(mocks.spies).forEach((spy) => spy.mockClear());
});

describe("DxfViewer", () => {
  describe("初始化", () => {
    it("挂载时创建查看器实例并挂到容器上", async () => {
      const wrapper = await mountDxf();

      expect(mocks.instances).toHaveLength(1);
      expect(wrapper.element.contains(currentInstance().container)).toBe(true);
    });

    it("使用默认的查看器配置", async () => {
      await mountDxf();

      const options = currentInstance().options;

      expect(options.fileEncoding).toBe(UTF_8_CHARSET);
      expect(options.autoResize).toBe(true);
      expect(options.colorCorrection).toBe(true);
      expect(options.sceneOptions).toEqual({ wireframeMesh: true });
      expect(mocks.colorArgs).toContain("#fff");
    });

    it("对象地址的 fileEncoding 落到查看器配置", async () => {
      await mountDxf({
        source: { url: DXF_SRC, fileEncoding: "gbk" },
      });

      expect(currentInstance().options.fileEncoding).toBe("gbk");
    });

    it("viewerOptions 自定义配置覆盖默认项", async () => {
      await mountDxf({
        viewerOptions: { autoResize: false, colorCorrection: false },
      });

      const options = currentInstance().options;

      expect(options.autoResize).toBe(false);
      expect(options.colorCorrection).toBe(false);
    });

    it("有 src 时自动发起加载", async () => {
      await mountDxf();

      expect(mocks.spies.load).toHaveBeenCalledTimes(1);

      const params = mocks.spies.load.mock.calls[0][0] as {
        url: string;
        fonts: string[] | null;
        progressCbk: unknown;
        workerFactory: (() => Worker) | null;
      };

      expect(params.url).toBe(DXF_SRC);
      expect(params.fonts).toBeNull();
      expect(typeof params.progressCbk).toBe("function");
      expect(params.workerFactory).toBeNull();
    });

    it("本地图纸样本为合法 DXF", () => {
      const names = ["2d.dxf", "3d.dxf"];

      for (const name of names) {
        // 样本带前导空格与 CRLF，去掉回车并忽略行首空白后再校验结构
        const text = readFileSync(fixturePath(name), "utf8").replace(/\r/g, "");

        expect(text.trimStart().startsWith("0\nSECTION")).toBe(true);
        expect(text.trimEnd().endsWith("EOF")).toBe(true);
        expect(text).toContain("LAYER");
      }
    });

    it("fonts 原样透传给查看器", async () => {
      const fonts = [
        "/test/foxtires/HanaMinA.ttf",
        "/test/foxtires/Roboto-LightItalic.ttf",
      ];

      await mountDxf({ source: { url: DXF_SRC, fonts } });

      const params = mocks.spies.load.mock.calls[0][0] as { fonts: string[] };

      expect(params.fonts).toEqual(fonts);
    });

    it("workerFactory 原样透传给查看器", async () => {
      const workerFactory = vi.fn(() => null as unknown as Worker);

      await mountDxf({ source: { url: DXF_SRC, workerFactory } });

      const params = mocks.spies.load.mock.calls[0][0] as {
        workerFactory: () => Worker;
      };

      expect(params.workerFactory).toBe(workerFactory);
    });

    it("对象来源缺省 fonts/workerFactory 时兜底为 null", async () => {
      await mountDxf({ source: { url: DXF_SRC } });

      const params = mocks.spies.load.mock.calls[0][0] as {
        fonts: string[] | null;
        workerFactory: (() => Worker) | null;
      };

      expect(params.fonts).toBeNull();
      expect(params.workerFactory).toBeNull();
    });

    it("source 为空时不发起加载并发出 empty-source", async () => {
      const wrapper = await mountDxf({ source: "" });

      expect(mocks.spies.load).not.toHaveBeenCalled();

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("src 置空时清空画布并发出 empty-source", async () => {
      const wrapper = await prepareLayers();

      await wrapper.setProps({ source: "" });
      await flushPromises();

      expect(mocks.spies.clear).toHaveBeenCalledTimes(1);
      expect(wrapper.findAll(".layer-list-item")).toHaveLength(0);
      expect(mocks.spies.showLayer).not.toHaveBeenCalled();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
    });

    it("src 变化后重新加载并清空图层", async () => {
      const wrapper = await prepareLayers();

      expect(wrapper.findAll(".layer-list-item")).toHaveLength(2);

      await wrapper.setProps({ source: TestDxfFile3D });
      await flushPromises();

      expect(mocks.spies.load).toHaveBeenCalledTimes(2);
      expect(wrapper.emitted("progress")).toBeUndefined();
      expect(wrapper.find(".layer-list-title").exists()).toBe(true);
    });

    it("fileEncoding 变化时重建查看器实例并重新加载", async () => {
      const wrapper = await mountDxf({
        source: { url: DXF_SRC, fileEncoding: "utf-8" },
      });

      await wrapper.setProps({
        source: { url: TestDxfFile3D, fileEncoding: "gbk" },
      });
      await flushPromises();

      // 编码变更会先销毁旧实例，再重建新实例并加载
      expect(mocks.spies.destroy).toHaveBeenCalledTimes(1);
      expect(mocks.instances).toHaveLength(2);

      const secondLoad = mocks.spies.load.mock.calls[1][0] as { url: string };

      expect(secondLoad.url).toBe(TestDxfFile3D);
      expect(currentInstance().options.fileEncoding).toBe("gbk");
    });

    it("viewerOptions 变更后销毁重建查看器并应用新选项、重新加载", async () => {
      const wrapper = await mountDxf({
        viewerOptions: { autoResize: true, colorCorrection: true },
      });

      expect(mocks.instances).toHaveLength(1);
      expect(mocks.spies.load).toHaveBeenCalledTimes(1);

      await wrapper.setProps({
        viewerOptions: { autoResize: false, colorCorrection: false },
      });
      await flushPromises();

      // 选项变更会先销毁旧实例，再重建新实例并按新选项重新加载
      expect(mocks.spies.destroy).toHaveBeenCalledTimes(1);
      expect(mocks.instances).toHaveLength(2);
      expect(currentInstance().options.autoResize).toBe(false);
      expect(currentInstance().options.colorCorrection).toBe(false);
      expect(mocks.spies.load).toHaveBeenCalledTimes(2);
    });
  });

  describe("事件", () => {
    it("loaded 后发出 ready 并按图纸状态初始化勾选", async () => {
      mocks.layers = [
        { name: "0", displayName: "图层0", visible: false },
        { name: "A", displayName: "图层A", visible: true },
      ];

      const wrapper = await mountDxf();
      await triggerLoaded();

      expect(wrapper.emitted("ready")).toHaveLength(1);
      expect(wrapper.findAll(".layer-list-item")).toHaveLength(2);

      const checkboxes = wrapper.findAllComponents(NCheckbox);

      expect(checkboxes.map((item) => item.props("checked"))).toEqual([
        false,
        false,
        true,
      ]);
      // 部分图层可见时，“全部图层”处于半选状态
      expect(checkboxes[0].props("indeterminate")).toBe(true);
      // 勾选状态读自图层快照，加载阶段不改动库内部可见性
      expect(mocks.spies.showLayer).not.toHaveBeenCalled();
      expect(mocks.layers.map((layer) => layer.visible)).toEqual([false, true]);
    });

    it("showAllLayers 为 true 时强制显示不可见图层并勾选全部", async () => {
      mocks.layers = [
        { name: "0", displayName: "图层0", visible: false },
        { name: "A", displayName: "图层A", visible: true },
      ];

      const wrapper = await mountDxf({ showAllLayers: true });
      await triggerLoaded();

      // 仅把图纸里原本隐藏的图层打开，已可见图层不重复调用
      expect(mocks.spies.showLayer).toHaveBeenCalledWith("0", true);
      expect(mocks.spies.showLayer).not.toHaveBeenCalledWith("A", true);

      const checkboxes = wrapper.findAllComponents(NCheckbox);

      // 强制可见后，“全部图层”与被打开的图层项都同步为勾选
      expect(checkboxes.map((item) => item.props("checked"))).toEqual([
        true,
        true,
        true,
      ]);
      expect(checkboxes[0].props("indeterminate")).toBe(false);
    });

    it("showAllLayers 为 true 且图层本就可见时不重复打开", async () => {
      mocks.layers = [
        { name: "0", displayName: "图层0", visible: true },
        { name: "A", displayName: "图层A", visible: true },
      ];

      const wrapper = await mountDxf({ showAllLayers: true });
      await triggerLoaded();

      expect(mocks.spies.showLayer).not.toHaveBeenCalled();
      expect(wrapper.findAllComponents(NCheckbox)[0].props("checked")).toBe(
        true,
      );
    });

    it("加载失败时发出 error 并重置状态", async () => {
      mocks.loadImpl = () => Promise.reject(new Error("parse failed"));

      const wrapper = await mountDxf();
      await flushPromises();
      await flushPromises();

      const errors = wrapper.emitted("error");

      expect(errors).toHaveLength(1);
      expect((errors?.[0]?.[0] as Error).message).toBe("parse failed");
      // “全部图层”项用 v-show 控制，失败后应被隐藏而非从 DOM 移除
      const layerContainer = wrapper.find(".show-all-layer");
      expect(layerContainer.exists()).toBe(true);
      expect(layerContainer.attributes("style") ?? "").toContain(
        "display: none",
      );
      expect(wrapper.findAllComponents(NCheckbox)).toHaveLength(1);
    });

    it("加载失败抛出非 Error 时包装为 Error 派发", async () => {
      mocks.loadImpl = () => Promise.reject("parse failed");

      const wrapper = await mountDxf();
      await flushPromises();
      await flushPromises();

      const errors = wrapper.emitted("error");

      expect(errors).toHaveLength(1);
      const error = errors?.[0]?.[0] as Error;
      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe("parse failed");
    });

    it("progressCbk 透传进度并同步百分比", async () => {
      const wrapper = await mountDxf();

      const params = mocks.spies.load.mock.calls[0][0] as {
        progressCbk: (
          phase: string,
          processedSize: number,
          totalSize: number,
        ) => void;
      };

      params.progressCbk("fetch", 50, 100);
      await nextTick();

      expect(wrapper.emitted("progress")?.[0]).toEqual(["fetch", 50, 100]);
      expect(wrapper.findComponent(NProgress).props("percentage")).toBe(50);
      expect(wrapper.text()).toContain("正在加载文件...");
    });

    it("按阶段切换状态文案", async () => {
      const wrapper = await mountDxf();

      const params = mocks.spies.load.mock.calls[0][0] as {
        progressCbk: (
          phase: string,
          processedSize: number,
          totalSize: number,
        ) => void;
      };

      const expectations: Array<[string, string]> = [
        ["font", "正在加载字体..."],
        ["parse", "正在解析文件..."],
        ["prepare", "正在渲染数据..."],
      ];

      for (const [phase, text] of expectations) {
        params.progressCbk(phase, 10, 100);
        await nextTick();

        expect(wrapper.text()).toContain(text);
      }
    });

    it("缺少总量时保留上一次百分比且不出现 NaN", async () => {
      const wrapper = await mountDxf();

      const params = mocks.spies.load.mock.calls[0][0] as {
        progressCbk: (
          phase: string,
          processedSize: number,
          totalSize: number | null,
        ) => void;
      };

      params.progressCbk("fetch", 50, 100);
      await nextTick();

      // parse 阶段库固定传 totalSize = null
      params.progressCbk("parse", 0, null);
      await nextTick();

      expect(wrapper.findComponent(NProgress).props("percentage")).toBe(50);
      expect(wrapper.text()).not.toContain("NaN");
    });

    it("totalSize 为 0 时保留上次百分比且不出现 NaN", async () => {
      const wrapper = await mountDxf();

      const params = mocks.spies.load.mock.calls[0][0] as {
        progressCbk: (
          phase: string,
          processedSize: number,
          totalSize: number,
        ) => void;
      };

      params.progressCbk("fetch", 50, 100);
      await nextTick();

      params.progressCbk("fetch", 20, 0);
      await nextTick();

      expect(wrapper.findComponent(NProgress).props("percentage")).toBe(50);
      expect(wrapper.text()).not.toContain("NaN");
    });
  });

  describe("展示控制", () => {
    it("默认渲染进度条与图层侧栏", async () => {
      const wrapper = await mountDxf();

      expect(wrapper.find(".pangju-progress-bar").exists()).toBe(true);
      expect(wrapper.find(".layer-list-title").exists()).toBe(true);
    });

    it("loaded 后隐藏进度条", async () => {
      const wrapper = await mountDxf();
      await triggerLoaded();

      const style =
        wrapper.find(".pangju-progress-bar").attributes("style") ?? "";

      expect(style).toContain("display: none");
    });

    it("showProgressBar 为 false 时不渲染进度条容器", async () => {
      const wrapper = await mountDxf({ showProgressBar: false });

      expect(wrapper.find(".pangju-progress-bar").exists()).toBe(false);
    });

    it("showLayerList 为 false 时不渲染侧栏", async () => {
      const wrapper = await mountDxf({ showLayerList: false });

      expect(wrapper.find(".layer-list-title").exists()).toBe(false);
      expect(wrapper.findComponent(NLayoutSider).exists()).toBe(false);
    });

    it("layerListWidth 传给侧栏宽度", async () => {
      const wrapper = await mountDxf({ layerListWidth: 400 });

      expect(wrapper.findComponent(NLayoutSider).props("width")).toBe(400);
    });

    it("layerListWidth 支持字符串长度", async () => {
      const wrapper = await mountDxf({ layerListWidth: "400px" });

      expect(wrapper.findComponent(NLayoutSider).props("width")).toBe("400px");
    });

    it("progressBarHeight 传给进度条高度", async () => {
      const wrapper = await mountDxf({ progressBarHeight: 6 });

      expect(wrapper.findComponent(NProgress).props("height")).toBe(6);
    });

    it("layers 插槽替换默认图层列表", async () => {
      const wrapper = mount(DxfViewer, {
        props: { source: DXF_SRC },
        slots: {
          layers: '<div class="custom-layers">自定义图层面板</div>',
        },
      });
      await flushPromises();
      await nextTick();

      expect(wrapper.find(".custom-layers").exists()).toBe(true);
      expect(wrapper.find(".layer-list-title").exists()).toBe(false);
      expect(wrapper.findAll(".layer-list-item")).toHaveLength(0);
    });
  });

  describe("图层交互", () => {
    it("切换单个图层时调用 ShowLayer 并同步勾选状态", async () => {
      const wrapper = await prepareLayers();
      const checkbox = wrapper.findAllComponents(NCheckbox)[1];

      checkbox.vm.$emit("update:checked", false);
      await nextTick();

      expect(mocks.spies.showLayer).toHaveBeenCalledWith("0", false);

      const checkboxes = wrapper.findAllComponents(NCheckbox);

      expect(checkboxes[1].props("checked")).toBe(false);
      // 有图层被关闭时“全部图层”不应保持勾选，且进入半选状态
      expect(checkboxes[0].props("checked")).toBe(false);
      expect(checkboxes[0].props("indeterminate")).toBe(true);
    });

    it("重新打开被关闭的图层后，全部图层恢复勾选", async () => {
      const wrapper = await prepareLayers();
      const checkboxes = wrapper.findAllComponents(NCheckbox);

      checkboxes[1].vm.$emit("update:checked", false);
      await nextTick();

      expect(checkboxes[0].props("checked")).toBe(false);

      checkboxes[1].vm.$emit("update:checked", true);
      await nextTick();

      expect(checkboxes[0].props("checked")).toBe(true);
      expect(checkboxes[0].props("indeterminate")).toBe(false);
    });

    it("全部图层开关批量切换所有图层", async () => {
      const wrapper = await prepareLayers();
      const checkbox = wrapper.findAllComponents(NCheckbox)[0];

      checkbox.vm.$emit("update:checked", false);
      await nextTick();

      expect(mocks.spies.showLayer).toHaveBeenCalledTimes(2);
      expect(mocks.spies.showLayer).toHaveBeenNthCalledWith(1, "0", false);
      expect(mocks.spies.showLayer).toHaveBeenNthCalledWith(2, "A", false);

      const checkboxes = wrapper.findAllComponents(NCheckbox);

      expect(checkboxes.map((item) => item.props("checked"))).toEqual([
        false,
        false,
        false,
      ]);
      expect(checkboxes[0].props("indeterminate")).toBe(false);
    });
  });

  describe("销毁", () => {
    it("卸载时销毁查看器实例", async () => {
      const wrapper = await mountDxf();

      wrapper.unmount();

      expect(mocks.spies.destroy).toHaveBeenCalledTimes(1);
    });
  });

  describe("远程图纸", () => {
    it.each(remoteSamples)("$name 地址透传给 Load", async ({ source }) => {
      await mountDxf({ source: source });

      expect(mocks.spies.load).toHaveBeenCalledTimes(1);

      const params = mocks.spies.load.mock.calls[0][0] as {
        url: string;
        fonts: string[] | null;
      };

      expect(params.url).toBe(source);
      expect(params.fonts).toBeNull();
    });

    it.each(remoteSamples)(
      "$name 在渲染完成前不触发 ready",
      async ({ source }) => {
        // 挂起 Load：模拟图纸仍在解析，未派发 loaded 事件前不发出 ready
        let resolveLoad: () => void;
        mocks.loadImpl = () =>
          new Promise<void>((resolve) => {
            resolveLoad = resolve;
          });

        const wrapper = await mountDxf({ source: source });
        await flushPromises();

        expect(wrapper.emitted("ready")).toBeUndefined();

        // Load Promise 完成不等于渲染完成，此时仍不应发出 ready
        resolveLoad!();
        await flushPromises();

        expect(wrapper.emitted("ready")).toBeUndefined();

        // 派发 loaded 事件（图纸渲染完成）后才发出 ready
        await triggerLoaded();

        expect(wrapper.emitted("ready")).toHaveLength(1);
      },
    );

    it("切换远程图纸时复用同一个查看器实例", async () => {
      const wrapper = await mountDxf({ source: remoteSamples[0].source });

      await wrapper.setProps({ source: remoteSamples[1].source });
      await flushPromises();

      expect(mocks.instances).toHaveLength(1);
      expect(mocks.spies.load).toHaveBeenCalledTimes(2);

      const second = mocks.spies.load.mock.calls[1][0] as { url: string };

      expect(second.url).toBe(remoteSamples[1].source);
    });

    it("远程图纸地址为空时发出 empty-source 且不加载", async () => {
      const wrapper = await mountDxf({ source: remoteSamples[0].source });

      await wrapper.setProps({ source: "" });
      await flushPromises();

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
      expect(mocks.spies.load).toHaveBeenCalledTimes(1);
    });
  });
});
