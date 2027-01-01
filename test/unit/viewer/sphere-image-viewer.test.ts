import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdapterConstructor } from "@photo-sphere-viewer/core";
import SphereImageViewer from "@/components/viewer/SphereImageViewer.vue";

const SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg";
const OTHER_SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere-2.jpg";

/** 构造带适配器 `id` 的 mock 适配器，供空源分流与 props.adapter 透传断言 */
const makeAdapter = (id: string) =>
  ({ id }) as unknown as AdapterConstructor;

const sphereMocks = vi.hoisted(() => ({
  instances: [] as Array<{
    opts: Record<string, unknown>;
    listeners: Record<string, Array<(...args: unknown[]) => void>>;
  }>,
  destroy: vi.fn(),
  setPanoramas: [] as Array<unknown>,
  setOptionsList: [] as Array<Record<string, unknown>>,
  rejectError: undefined as unknown,
  pendingPromise: undefined as Promise<boolean> | undefined,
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
      if (sphereMocks.pendingPromise) {
        return sphereMocks.pendingPromise;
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
  sphereMocks.pendingPromise = undefined;
});

describe("SphereImageViewer", () => {
  describe("渲染与构造", () => {
    it("模块可用时渲染全景容器并构造查看器实例", async () => {
      const wrapper = await mountSphere();

      expect(wrapper.find(".pangju-wh-100").exists()).toBe(true);
      expect(lastInstance()).toBeDefined();
    });

    it("构造查看器时传入容器元素，全景地址落在构造选项 opts.panorama", async () => {
      const wrapper = await mountSphere();
      const instance = lastInstance();

      expect(instance.opts.container).toBe(
        wrapper.find(".pangju-wh-100").element,
      );
      expect(instance.opts.panorama).toBe(SPHERE_URL);
    });

    it("未传 adapter 时 opts.adapter 为 undefined，地址作为全景图", async () => {
      await mountSphere();

      const instance = lastInstance();

      expect(instance.opts.adapter).toBeUndefined();
      expect(instance.opts.panorama).toBe(SPHERE_URL);
    });

    it("传入 adapter（组件属性）时透传到构造选项", async () => {
      const adapter = makeAdapter("equirectangular");
      await mountSphere({
        adapter,
        source: { panorama: SPHERE_URL },
      });

      expect(lastInstance().opts.adapter).toBe(adapter);
    });

    it("caption/description/downloadName/downloadUrl 进入构造选项", async () => {
      await mountSphere({
        source: {
          panorama: SPHERE_URL,
          caption: "全景封面",
          description: "全景描述",
          downloadName: "全景图.jpg",
          downloadUrl: "https://example.invalid/download.jpg",
        },
      });

      const opts = lastInstance().opts;
      expect(opts.caption).toBe("全景封面");
      expect(opts.description).toBe("全景描述");
      expect(opts.downloadName).toBe("全景图.jpg");
      expect(opts.downloadUrl).toBe(
        "https://example.invalid/download.jpg",
      );
    });

    it("downloadUrl 缺省时兜底使用字符串 panorama 作为下载地址", async () => {
      await mountSphere({
        source: { panorama: SPHERE_URL, description: "全景描述" },
      });

      expect(lastInstance().opts.downloadUrl).toBe(SPHERE_URL);
    });

    it("viewerOptions 配置透传到构造选项", async () => {
      await mountSphere({
        viewerOptions: { loadingImg: "loader.gif" },
      } as Record<string, unknown>);

      expect(lastInstance().opts.loadingImg).toBe("loader.gif");
    });

    it("未传 caption 时构造选项 caption 为 undefined", async () => {
      await mountSphere();

      expect(lastInstance().opts.caption).toBeUndefined();
    });

    it("对象源缺省 panorama 时首代不构造实例并发出 empty-source", async () => {
      const wrapper = await mountSphere({ source: {} });

      expect(sphereMocks.instances).toHaveLength(0);
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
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

    it("切源时 setPanorama 拒绝经骨架 onError 派发 error", async () => {
      const fail = new Error("panorama load rejected");
      const wrapper = await mountSphere();

      sphereMocks.rejectError = fail;
      await wrapper.setProps({ source: OTHER_SPHERE_URL });
      await flushPromises();
      await nextTick();

      expect(wrapper.emitted("error")?.[0]?.[0]).toBe(fail);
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

    it("adapter 变化时销毁旧实例并重新构造查看器", async () => {
      const adapterA = makeAdapter("equirectangular");
      const adapterB = makeAdapter("cubemap");
      const wrapper = await mountSphere({
        adapter: adapterA,
        source: { panorama: SPHERE_URL },
      });
      const instancesBefore = sphereMocks.instances.length;

      await wrapper.setProps({ adapter: adapterB });
      await flushPromises();
      await nextTick();

      expect(sphereMocks.destroy).toHaveBeenCalled();
      expect(sphereMocks.instances.length).toBe(instancesBefore + 1);
      expect(lastInstance().opts.adapter).toBe(adapterB);
      expect(lastInstance().opts.panorama).toBe(SPHERE_URL);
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

    it("对象源 panorama 为空白串时发出 empty-source 并清空全景", async () => {
      const wrapper = await mountSphere();

      await wrapper.setProps({ source: { panorama: "   " } });
      await flushPromises();
      await nextTick();

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(sphereMocks.setPanoramas).toContain("");
    });

    it("切源后旧代晚到的 setPanorama 就绪回调不重复发出 ready", async () => {
      const thirdUrl =
        "https://photo-sphere-viewer-data.netlify.app/assets/sphere-3.jpg";

      let resolveOld: (value: boolean) => void;
      const oldPending = new Promise<boolean>((resolve) => {
        resolveOld = resolve;
      });

      const wrapper = await mountSphere();

      // 第一次切源：本代 setPanorama 挂起，尚未发出 ready
      sphereMocks.pendingPromise = oldPending;
      await wrapper.setProps({ source: OTHER_SPHERE_URL });
      await flushPromises();
      await nextTick();
      expect(wrapper.emitted("ready")).toBeUndefined();

      // 第二次切源：新一代 setPanorama 立即就绪并发出 ready
      sphereMocks.pendingPromise = undefined;
      await wrapper.setProps({ source: thirdUrl });
      await flushPromises();
      await nextTick();
      expect(wrapper.emitted("ready")).toHaveLength(1);

      // 旧代挂起的 setPanorama 此时才就绪，必须被代际守卫拦截，不重复发出 ready
      resolveOld!(true);
      await flushPromises();
      await nextTick();

      expect(wrapper.emitted("ready")).toHaveLength(1);
      expect(sphereMocks.setPanoramas).toContain(thirdUrl);
      expect(wrapper.emitted("error")).toBeUndefined();
    });
  });

  describe("适配器空源分流", () => {
    it("其他适配器下对象 panorama 为字面量对象时正常构造", async () => {
      const panorama = {
        left: "l",
        front: "f",
        right: "r",
        back: "b",
        top: "t",
        bottom: "d",
      };
      await mountSphere({
        adapter: makeAdapter("cubemap"),
        source: { panorama },
      });

      expect(lastInstance().opts.panorama).toBe(panorama);
    });

    it("其他适配器下 panorama 为空对象时发出 empty-source", async () => {
      const wrapper = await mountSphere({
        adapter: makeAdapter("cubemap"),
        source: { panorama: {} },
      });

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(sphereMocks.instances).toHaveLength(0);
    });

    it("equirectangular 适配器下字符串 panorama 正常构造", async () => {
      await mountSphere({
        adapter: makeAdapter("equirectangular"),
        source: { panorama: SPHERE_URL },
      });

      expect(lastInstance().opts.panorama).toBe(SPHERE_URL);
    });
  });

  describe("viewerOptions 响应式", () => {
    it("变更 viewerOptions 后销毁重建查看器并应用新选项", async () => {
      const wrapper = await mountSphere();
      sphereMocks.destroy.mockClear();
      const instancesBefore = sphereMocks.instances.length;

      await wrapper.setProps({
        viewerOptions: { loadingImg: "loader.gif" },
      } as Record<string, unknown>);
      await flushPromises();
      await nextTick();

      expect(sphereMocks.destroy).toHaveBeenCalled();
      expect(sphereMocks.instances.length).toBe(instancesBefore + 1);
      expect(lastInstance().opts.loadingImg).toBe("loader.gif");
    });

    it("viewerOptions 剔除受控的 caption/description/downloadName/downloadUrl", async () => {
      await mountSphere({
        viewerOptions: {
          caption: "覆盖标题",
          description: "覆盖描述",
          downloadName: "覆盖名",
          downloadUrl: "https://example.invalid/cover.jpg",
          loadingImg: "loader.gif",
        },
      } as Record<string, unknown>);

      const opts = lastInstance().opts;
      expect(opts.caption).toBeUndefined();
      expect(opts.description).toBeUndefined();
      expect(opts.downloadName).toBeUndefined();
      // 覆盖的 downloadUrl 被剔除，缺省按字符串 panorama 兜底为地址本身
      expect(opts.downloadUrl).toBe(SPHERE_URL);
      expect(opts.loadingImg).toBe("loader.gif");
    });
  });
});
