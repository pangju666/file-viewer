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
});

describe("SphereImageViewer", () => {
  describe("渲染与构造", () => {
    it("模块可用时渲染全景容器并构造查看器实例", async () => {
      const wrapper = await mountSphere();

      expect(wrapper.find(".pangju-wh-100").exists()).toBe(true);
      expect(lastInstance()).toBeDefined();
    });

    it("构造查看器时传入容器元素与全景地址", async () => {
      const wrapper = await mountSphere();
      const instance = lastInstance();

      expect(instance.opts.container).toBe(
        wrapper.find(".pangju-wh-100").element,
      );
      expect(instance.opts.panorama).toBe(SPHERE_URL);
    });

    it("未传 adapter 与 panorama 时使用地址作为全景图，adapter 为 undefined", async () => {
      await mountSphere();

      const instance = lastInstance();

      expect(instance.opts.adapter).toBeUndefined();
      expect(instance.opts.panorama).toBe(SPHERE_URL);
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

      expect(lastInstance().opts.panorama).toBe(panorama);
    });

    it("传入 title 时作为 caption 透传", async () => {
      await mountSphere({
        source: { panorama: SPHERE_URL, title: "全景封面" },
      });

      expect(lastInstance().opts.caption).toBe("全景封面");
    });

    it("未传 title 时 caption 为 undefined", async () => {
      await mountSphere();

      expect(lastInstance().opts.caption).toBeUndefined();
    });

    it("showTitle 为 false 时不展示标题", async () => {
      await mountSphere({
        showTitle: false,
        source: { panorama: SPHERE_URL, title: "全景封面" },
      });

      expect(lastInstance().opts.caption).toBeUndefined();
    });
  });

  describe("事件", () => {
    it("派发 ready 事件后发出 ready", async () => {
      const wrapper = await mountSphere();

      lastInstance().listeners["ready"][0]();

      expect(wrapper.emitted("ready")).toHaveLength(1);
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
  });

  describe("source 变化", () => {
    it("切换全景地址时销毁旧实例并重新构造查看器", async () => {
      const wrapper = await mountSphere();
      const instancesBefore = sphereMocks.instances.length;

      await wrapper.setProps({ source: OTHER_SPHERE_URL });
      await flushPromises();
      await nextTick();

      expect(sphereMocks.destroy).toHaveBeenCalled();
      expect(sphereMocks.instances.length).toBe(instancesBefore + 1);
      expect(lastInstance().opts.panorama).toBe(OTHER_SPHERE_URL);
    });

    it("切换到空字符串源时销毁旧实例并发出 empty-source", async () => {
      const wrapper = await mountSphere();

      await wrapper.setProps({ source: "" });
      await flushPromises();
      await nextTick();

      expect(sphereMocks.destroy).toHaveBeenCalled();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("对象源 panorama 为空时发出 empty-source 且销毁旧实例", async () => {
      const wrapper = await mountSphere();

      await wrapper.setProps({ source: { panorama: undefined } });
      await flushPromises();
      await nextTick();

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(sphereMocks.destroy).toHaveBeenCalled();
    });
  });
});
