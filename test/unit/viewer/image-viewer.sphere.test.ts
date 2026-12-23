import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NImagePreview } from "naive-ui";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import type { AdapterConstructor } from "@photo-sphere-viewer/core";

// 全景样本：对象源且 `sphere: true` 时进入 @photo-sphere-viewer 分支
const SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg";
const OTHER_SPHERE_URL =
  "https://photo-sphere-viewer-data.netlify.app/assets/sphere-2.jpg";

const sphereMocks = vi.hoisted(() => ({
  instances: [] as Array<{
    opts: Record<string, unknown>;
    listeners: Record<string, Array<(...args: unknown[]) => void>>;
    destroy: ReturnType<typeof vi.fn>;
  }>,
  destroy: vi.fn(),
}));

// viewerjs 模块在本场景不参与渲染，提供成功占位避免真实包与样式被加载
vi.mock("viewerjs", () => ({ default: class {} }));
vi.mock("viewerjs/dist/viewer.css", () => ({}));

// 拦截全景查看器构造器，避免在 jsdom 下真实初始化 WebGL 场景
vi.mock("@photo-sphere-viewer/core", () => ({
  Viewer: class MockSphereViewer {
    opts: Record<string, unknown>;
    listeners: Record<string, Array<(...args: unknown[]) => void>> = {};
    destroy = vi.fn(sphereMocks.destroy);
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

type Wrapper = ReturnType<typeof mount>;

// 组件在 onMounted 内动态 import 全景模块，挂载后需冲干净微任务并等容器渲染再断言
const mountSphere = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ImageViewer, {
    props: { source: { url: SPHERE_URL, sphere: true }, ...props },
  });
  await flushPromises();
  await nextTick();
  await vi.waitFor(() =>
    expect(wrapper.find(".pangju-wh-100").exists()).toBe(true),
  );
  return wrapper;
};

const lastInstance = () =>
  sphereMocks.instances[sphereMocks.instances.length - 1];

beforeEach(() => {
  sphereMocks.instances.length = 0;
});

describe("ImageViewer 全景分支（@photo-sphere-viewer）", () => {
  describe("渲染", () => {
    it("模块可用时渲染全景容器，不渲染普通图片", async () => {
      const wrapper = await mountSphere();

      expect(wrapper.find("img").exists()).toBe(false);
      expect(wrapper.findComponent(NImagePreview).exists()).toBe(false);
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
  });

  describe("来源字段透传", () => {
    it("未传 adapter 与 spherePanorama 时使用地址作为全景图，adapter 为 undefined", async () => {
      await mountSphere();
      const instance = lastInstance();

      expect(instance.opts.adapter).toBeUndefined();
      expect(instance.opts.panorama).toBe(SPHERE_URL);
    });

    it("传入 sphereAdapter 时透传给查看器", async () => {
      const adapter = vi.fn() as unknown as AdapterConstructor;
      await mountSphere({
        source: { url: SPHERE_URL, sphere: true, sphereAdapter: adapter },
      });

      expect(lastInstance().opts.adapter).toBe(adapter);
    });

    it("传入 spherePanorama 时覆盖默认全景地址", async () => {
      const panorama = { cubes: { left: "l", right: "r" } };
      await mountSphere({
        source: { url: SPHERE_URL, sphere: true, spherePanorama: panorama },
      });

      expect(lastInstance().opts.panorama).toBe(panorama);
    });

    it("传入 title 时作为 caption 透传", async () => {
      await mountSphere({
        source: { url: SPHERE_URL, sphere: true, title: "全景封面" },
      });

      expect(lastInstance().opts.caption).toBe("全景封面");
    });

    it("未传 title 时 caption 为 undefined", async () => {
      await mountSphere();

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
      expect((errors?.[0]?.[0] as Error)).toBe(fail);
    });

    it("panorama-error 未携带错误对象时兜底包装为 Error", async () => {
      const wrapper = await mountSphere();

      lastInstance().listeners["panorama-error"][0]({});

      const errors = wrapper.emitted("error");

      expect(errors).toHaveLength(1);
      expect((errors?.[0]?.[0] as Error)).toBeInstanceOf(Error);
    });
  });

  describe("source 变化", () => {
    it("切换全景地址时销毁旧实例并重新构造查看器", async () => {
      const wrapper = await mountSphere();
      const instancesBefore = sphereMocks.instances.length;

      await wrapper.setProps({
        source: { url: OTHER_SPHERE_URL, sphere: true },
      });
      await flushPromises();
      await nextTick();

      expect(sphereMocks.destroy).toHaveBeenCalled();
      expect(sphereMocks.instances.length).toBe(instancesBefore + 1);
      expect(lastInstance().opts.panorama).toBe(OTHER_SPHERE_URL);
    });

    it("切换到空地址时销毁旧实例并发出 empty-source", async () => {
      const wrapper = await mountSphere();

      await wrapper.setProps({ source: { url: "", sphere: true } });
      await flushPromises();
      await nextTick();

      expect(sphereMocks.destroy).toHaveBeenCalled();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });
  });
});
