import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdapterConstructor } from "@photo-sphere-viewer/core";
import SphereImageViewer from "@/components/viewer/SphereImageViewer.vue";

const SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg";
const OTHER_SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere-2.jpg";

const sphereMocks = vi.hoisted(() => ({
  instances: [] as Array<{
    opts: Record<string, unknown>;
    listeners: Record<string, Array<(...args: unknown[]) => void>>;
  }>,
  destroy: vi.fn(),
  setPanoramas: [] as Array<unknown>,
  setOptionsList: [] as Array<Record<string, unknown>>,
  rejectError: undefined as unknown,
}));

vi.mock("@photo-sphere-viewer/core", () => ({
  Viewer: class MockSphereViewer {
    opts: Record<string, unknown>;
    listeners: Record<string, Array<(...args: unknown[]) => void>> = {};

    destroy = sphereMocks.destroy;
    addEventListener = vi.fn(
      (event: string, cb: (...args: unknown[]) => void) => {
        (this.listeners[event] ??= []).push(cb);
      },
    );

    constructor(opts: Record<string, unknown>) {
      this.opts = opts;
      sphereMocks.instances.push(this);
    }

    setPanorama(panorama: unknown) {
      sphereMocks.setPanoramas.push(panorama);
      if (sphereMocks.rejectError) {
        return Promise.reject(sphereMocks.rejectError);
      }
      return Promise.resolve(true);
    }

    setOptions(options: Record<string, unknown>) {
      sphereMocks.setOptionsList.push(options);
    }
  },
}));
vi.mock("@photo-sphere-viewer/core/index.css", () => ({}));

const mountSphere = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(SphereImageViewer, {
    props: { source: SPHERE_URL, ...props },
  });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const lastInstance = () =>
  sphereMocks.instances[sphereMocks.instances.length - 1];

beforeEach(() => {
  sphereMocks.instances.length = 0;
  sphereMocks.destroy.mockClear();
  sphereMocks.setPanoramas.length = 0;
  sphereMocks.setOptionsList.length = 0;
  sphereMocks.rejectError = undefined;
});

describe("SphereImageViewer", () => {
  describe("渲染与构造", () => {
    it("模块可用时渲染全景容器并构造查看器实例", async () => {
      const wrapper = await mountSphere();

      expect(wrapper.find(".pangju-wh-100").exists()).toBe(true);
      expect(lastInstance()).toBeDefined();
    });

    it("构造查看器时传入容器元素，全景地址经 setPanorama 设置", async () => {
      const wrapper = await mountSphere();
      const instance = lastInstance();

      expect(instance.opts.container).toBe(
        wrapper.find(".pangju-wh-100").element,
      );
      expect(sphereMocks.setPanoramas).toContain(SPHERE_URL);
    });

    it("未传 adapter 时 adapter 为 undefined，地址作为全景图", async () => {
      await mountSphere();

      const instance = lastInstance();

      expect(instance.opts.adapter).toBeUndefined();
      expect(sphereMocks.setPanoramas).toContain(SPHERE_URL);
    });

    it("传入 adapter 时透传给查看器", async () => {
      const adapter = vi.fn() as unknown as AdapterConstructor;
      await mountSphere({
        source: { panorama: SPHERE_URL, adapter },
      });

      expect(lastInstance().opts.adapter).toBe(adapter);
    });

    it("传入对象 panorama 时覆盖默认全景地址", async () => {
      const panorama = { cubes: { left: "l", right: "r" } };
      await mountSphere({
        source: { panorama },
      });

      expect(sphereMocks.setPanoramas).toContain(panorama);
    });

    it("传入 caption 时通过 setOptions 应用到查看器", async () => {
      await mountSphere({
        source: { panorama: SPHERE_URL, caption: "全景封面" },
      });

      const lastOpts =
        sphereMocks.setOptionsList[sphereMocks.setOptionsList.length - 1];
      expect(lastOpts?.caption).toBe("全景封面");
    });

    it("未传 caption 时 caption 为 undefined", async () => {
      await mountSphere();

      expect(lastInstance().opts.caption).toBeUndefined();
    });

    it("description/downloadName/downloadUrl 透传到 setOptions", async () => {
      await mountSphere({
        showDescription: true,
        source: {
          panorama: SPHERE_URL,
          description: "全景描述",
          downloadName: "全景图.jpg",
          downloadUrl: "https://example.invalid/download.jpg",
        },
      });

      const lastOpts =
        sphereMocks.setOptionsList[sphereMocks.setOptionsList.length - 1];
      expect(lastOpts?.description).toBe("全景描述");
      expect(lastOpts?.downloadName).toBe("全景图.jpg");
      expect(lastOpts?.downloadUrl).toBe(
        "https://example.invalid/download.jpg",
      );
    });

    it("未传 downloadUrl 时兜底使用 panorama 作为下载地址", async () => {
      await mountSphere({
        source: { panorama: SPHERE_URL, description: "全景描述" },
      });

      const lastOpts =
        sphereMocks.setOptionsList[sphereMocks.setOptionsList.length - 1];
      expect(lastOpts?.downloadUrl).toBe(SPHERE_URL);
    });

    it("showDescription 为 false 时不下发 description", async () => {
      await mountSphere({
        showDescription: false,
        source: { panorama: SPHERE_URL, description: "全景描述" },
      });

      const lastOpts =
        sphereMocks.setOptionsList[sphereMocks.setOptionsList.length - 1];
      expect(lastOpts?.description).toBeUndefined();
    });

    it("按开关与来源字段拼装 navbar 工具按钮", async () => {
      await mountSphere({
        showDescription: true,
        source: {
          panorama: SPHERE_URL,
          caption: "全景封面",
          description: "全景描述",
          downloadUrl: "https://example.invalid/download.jpg",
        },
      });

      const lastOpts =
        sphereMocks.setOptionsList[sphereMocks.setOptionsList.length - 1];
      const navbar = lastOpts?.navbar as string[];
      expect(navbar).toContain("zoom");
      expect(navbar).toContain("move");
      expect(navbar).toContain("download");
      expect(navbar).toContain("description");
      expect(navbar).toContain("caption");
      expect(navbar).toContain("fullscreen");
    });

    it("showDownload 为 false 时 navbar 不含 download", async () => {
      await mountSphere({
        showDownload: false,
        source: {
          panorama: SPHERE_URL,
          downloadUrl: "https://example.invalid/download.jpg",
        },
      });

      const lastOpts =
        sphereMocks.setOptionsList[sphereMocks.setOptionsList.length - 1];
      const navbar = lastOpts?.navbar as string[];
      expect(navbar).not.toContain("download");
    });

    it("未传 caption 时 navbar 不含 caption 按钮", async () => {
      await mountSphere({
        source: { panorama: SPHERE_URL, description: "全景描述" },
      });

      const lastOpts =
        sphereMocks.setOptionsList[sphereMocks.setOptionsList.length - 1];
      const navbar = lastOpts?.navbar as string[];
      expect(navbar).not.toContain("caption");
    });
  });

  describe("事件", () => {
    it("派发 ready 事件后再发出一次 ready", async () => {
      const wrapper = await mountSphere();
      const before = wrapper.emitted("ready")?.length ?? 0;

      lastInstance().listeners["ready"][0]();

      expect(wrapper.emitted("ready")?.length ?? 0).toBe(before + 1);
    });

    it("派发 panorama-error 事件后发出 error 并透传内层错误", async () => {
      const wrapper = await mountSphere();
      const fail = new Error("panorama load failed");

      lastInstance().listeners["panorama-error"][0]({ error: fail });

      const errors = wrapper.emitted("error");

      expect(errors).toHaveLength(1);
      expect(errors?.[0]?.[0] as Error).toBe(fail);
    });

    it("panorama-error 未携带错误对象时不派发 error", async () => {
      const wrapper = await mountSphere();

      lastInstance().listeners["panorama-error"][0]({});

      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("panorama-error 携带非 Error 实例时不派发 error", async () => {
      const wrapper = await mountSphere();

      lastInstance().listeners["panorama-error"][0]({
        error: { name: "Error", message: "plain object" },
      });

      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("setPanorama 拒绝时经骨架 onError 派发 error", async () => {
      const fail = new Error("panorama load rejected");
      sphereMocks.rejectError = fail;

      const wrapper = await mountSphere();
      await flushPromises();
      await nextTick();

      expect(wrapper.emitted("error")?.[0]?.[0]).toBe(fail);
    });

    it("派发 load-progress 事件后发出 progress（0~100 百分比）", async () => {
      const wrapper = await mountSphere();

      lastInstance().listeners["load-progress"][0]({ progress: 60 });

      expect(wrapper.emitted("progress")?.[0]?.[0]).toBe(60);
    });

    it("load-progress 未携带进度时不派发 progress", async () => {
      const wrapper = await mountSphere();

      lastInstance().listeners["load-progress"][0]({ progress: undefined });

      expect(wrapper.emitted("progress")).toBeUndefined();
    });
  });

  describe("source 变化", () => {
    it("切换全景地址（相同适配器）时复用实例并更新全景图", async () => {
      const wrapper = await mountSphere();
      const instancesBefore = sphereMocks.instances.length;

      await wrapper.setProps({ source: OTHER_SPHERE_URL });
      await flushPromises();
      await nextTick();

      // 适配器未变化：复用同一实例，不销毁、不重新构造，仅更新全景图
      expect(sphereMocks.destroy).not.toHaveBeenCalled();
      expect(sphereMocks.instances.length).toBe(instancesBefore);
      expect(sphereMocks.setPanoramas).toContain(OTHER_SPHERE_URL);
    });

    it("适配器变化时销毁旧实例并重新构造查看器", async () => {
      const adapterA = vi.fn() as unknown as AdapterConstructor;
      const adapterB = vi.fn() as unknown as AdapterConstructor;
      const wrapper = await mountSphere({
        source: { panorama: SPHERE_URL, adapter: adapterA },
      });
      const instancesBefore = sphereMocks.instances.length;

      await wrapper.setProps({
        source: { panorama: OTHER_SPHERE_URL, adapter: adapterB },
      });
      await flushPromises();
      await nextTick();

      expect(sphereMocks.destroy).toHaveBeenCalled();
      expect(sphereMocks.instances.length).toBe(instancesBefore + 1);
      expect(lastInstance().opts.adapter).toBe(adapterB);
      expect(lastInstance().opts.panorama).toBe(OTHER_SPHERE_URL);
    });

    it("切换到空字符串源时清空全景并发出 empty-source", async () => {
      const wrapper = await mountSphere();

      await wrapper.setProps({ source: "" });
      await flushPromises();
      await nextTick();

      expect(sphereMocks.destroy).not.toHaveBeenCalled();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
      expect(sphereMocks.setPanoramas).toContain("");
    });

    it("对象源 panorama 为空对象时发出 empty-source 并清空全景", async () => {
      const wrapper = await mountSphere();

      await wrapper.setProps({ source: { panorama: {} } });
      await flushPromises();
      await nextTick();

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(sphereMocks.destroy).not.toHaveBeenCalled();
      expect(sphereMocks.setPanoramas).toContain("");
    });

    it("对象源缺省 panorama 时发出 empty-source 并清空全景", async () => {
      const wrapper = await mountSphere({ source: {} });

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(sphereMocks.setPanoramas).toContain("");
    });

    it("对象源 panorama 为空白串时发出 empty-source 并清空全景", async () => {
      const wrapper = await mountSphere();

      await wrapper.setProps({ source: { panorama: "   " } });
      await flushPromises();
      await nextTick();

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(sphereMocks.setPanoramas).toContain("");
    });
  });

  describe("viewerOptions 响应式", () => {
    it("变更 viewerOptions 后通过 setOptions 应用到已渲染查看器", async () => {
      const wrapper = await mountSphere();
      sphereMocks.setOptionsList.length = 0;

      await wrapper.setProps({
        viewerOptions: { loadingImg: "loader.gif" },
      } as Record<string, unknown>);
      await flushPromises();
      await nextTick();

      expect(sphereMocks.setOptionsList.length).toBeGreaterThan(0);
      expect(
        sphereMocks.setOptionsList[sphereMocks.setOptionsList.length - 1]
          ?.loadingImg,
      ).toBe("loader.gif");
    });

    it("viewerOptions 剔除受控的 caption/description/downloadName/downloadUrl", async () => {
      const wrapper = await mountSphere();
      sphereMocks.setOptionsList.length = 0;

      await wrapper.setProps({
        viewerOptions: {
          caption: "覆盖标题",
          description: "覆盖描述",
          downloadName: "覆盖名",
          downloadUrl: "https://example.invalid/cover.jpg",
          loadingImg: "loader.gif",
        },
      } as Record<string, unknown>);
      await flushPromises();
      await nextTick();

      const lastOpts =
        sphereMocks.setOptionsList[sphereMocks.setOptionsList.length - 1];
      expect(lastOpts?.caption).toBeUndefined();
      expect(lastOpts?.description).toBeUndefined();
      expect(lastOpts?.downloadName).toBeUndefined();
      expect(lastOpts?.downloadUrl).toBeUndefined();
      expect(lastOpts?.loadingImg).toBe("loader.gif");
    });
  });
});
