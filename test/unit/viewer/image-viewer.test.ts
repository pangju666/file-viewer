import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { NImagePreview } from "naive-ui";
// 预热 viewerjs 模块：组件内 onMounted 动态 import 命中缓存后即可注册实例
import "viewerjs";
import "viewerjs/dist/viewer.css";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import { imageFixtures } from "../../fixtures/image.ts";

// fixtures 的 source 为 URL 字符串，组件 source 类型为 string，这里显式收窄
const IMAGE = imageFixtures[0].source as string;
const OTHER_IMAGE = imageFixtures[1].source as string;

const mocks = vi.hoisted(() => ({
  instances: [] as Array<{
    el: HTMLElement;
    opts: Record<string, unknown>;
  }>,
  destroy: vi.fn(),
}));

// 组件在 onMounted 内动态 import("viewerjs")，这里用 mock 构造器拦截
vi.mock("@photo-sphere-viewer/core", () => ({
  Viewer: class MockSphereViewer {},
}));
vi.mock("@photo-sphere-viewer/core/index.css", () => ({}));
vi.mock("viewerjs/dist/viewer.css", () => ({}));
vi.mock("viewerjs", () => ({
  default: class MockViewer {
    el: HTMLElement;
    opts: Record<string, unknown>;

    constructor(el: HTMLElement, opts: Record<string, unknown>) {
      this.el = el;
      this.opts = opts;
      mocks.instances.push(this);
    }

    destroy() {
      mocks.destroy();
    }
  },
}));

type Wrapper = ReturnType<typeof mount>;

// 组件在 onMounted 内动态 import，挂载后需冲干净微任务再断言
const mountImage = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ImageViewer, { props: { source: IMAGE, ...props } });
  await flushPromises();
  await nextTick();
  return wrapper;
};

const lastInstance = () => mocks.instances[mocks.instances.length - 1];

const readyCount = (wrapper: Wrapper): number =>
  wrapper.emitted("ready")?.length ?? 0;

const firstError = (wrapper: Wrapper): unknown[] => {
  const events = wrapper.emitted("error") as unknown[][] | undefined;
  return events?.[0] ?? [];
};

describe("ImageViewer", () => {
  describe("渲染", () => {
    it("viewerjs 可用时渲染隐藏 img，不出现兜底预览", async () => {
      const wrapper = await mountImage();

      expect(wrapper.find("img").exists()).toBe(true);
      expect(wrapper.findComponent(NImagePreview).exists()).toBe(false);
    });

    it("src 透传到 img", async () => {
      const wrapper = await mountImage();

      expect(wrapper.find("img").attributes("src")).toBe(IMAGE);
    });

    it("构造查看器时传入 img 元素并使用默认内联选项", async () => {
      const wrapper = await mountImage();
      const instance = lastInstance();

      expect(instance.el).toBe(wrapper.find("img").element);
      expect(instance.opts.inline).toBe(true);
      expect(instance.opts.navbar).toBe(false);
      expect(instance.opts.button).toBe(false);
    });

    it("默认 toolbar 透传给查看器", async () => {
      await mountImage();
      const instance = lastInstance();

      expect(instance.opts.toolbar).toMatchObject({
        flipHorizontal: true,
        oneToOne: true,
        reset: true,
        zoomIn: true,
      });
    });

    it("对象源显式 sphere=false 时按普通图片渲染到 img", async () => {
      const wrapper = await mountImage({
        source: { url: IMAGE, sphere: false },
      });

      expect(wrapper.find("img").exists()).toBe(true);
      expect(wrapper.find(".pangju-wh-100").exists()).toBe(false);
    });

    it("对象源未传 sphere 时按普通图片渲染到 img", async () => {
      const wrapper = await mountImage({
        source: { url: IMAGE, title: "封面" },
      });

      expect(wrapper.find("img").exists()).toBe(true);
      expect(wrapper.find(".pangju-wh-100").exists()).toBe(false);
    });

    it("关闭 enableSphere 时按普通图片渲染到 img", async () => {
      const wrapper = await mountImage({
        source: { url: IMAGE },
        enableSphere: false,
      });

      expect(wrapper.find("img").exists()).toBe(true);
      expect(wrapper.find(".pangju-wh-100").exists()).toBe(false);
    });
  });

  describe("标题", () => {
    it("未传 title 时标题函数仅输出尺寸", async () => {
      const wrapper = await mountImage();
      const { opts } = lastInstance();
      const titleFn = opts.title as (
        image: HTMLImageElement,
        imageData: { naturalWidth: number; naturalHeight: number },
      ) => string;

      expect(
        titleFn(wrapper.find("img").element, {
          naturalWidth: 12,
          naturalHeight: 34,
        }),
      ).toBe("(12 × 34)");
    });

    it("传入 title 时标题函数拼接标题与尺寸", async () => {
      const wrapper = await mountImage({ source: { url: IMAGE, title: "封面" } });
      const { opts } = lastInstance();
      const titleFn = opts.title as (
        image: HTMLImageElement,
        imageData: { naturalWidth: number; naturalHeight: number },
      ) => string;

      expect(
        titleFn(wrapper.find("img").element, {
          naturalWidth: 12,
          naturalHeight: 34,
        }),
      ).toBe("(封面 12 × 34)");
    });

    it("viewerOptions.title 覆盖默认标题函数", async () => {
      await mountImage({ viewerOptions: { title: "自定义标题" } });

      expect(lastInstance().opts.title).toBe("自定义标题");
    });
  });

  describe("ready", () => {
    it("viewed 回调触发一次 ready", async () => {
      const wrapper = await mountImage();
      const { opts } = lastInstance();

      (opts.viewed as (event: CustomEvent) => void)(new CustomEvent("viewed"));

      expect(readyCount(wrapper)).toBe(1);
    });

    it("viewerOptions.viewed 被转发调用，且仍触发 ready", async () => {
      const viewed = vi.fn();
      const wrapper = await mountImage({ viewerOptions: { viewed } });
      const { opts } = lastInstance();

      (opts.viewed as (event: CustomEvent) => void)(new CustomEvent("viewed"));

      expect(viewed).toHaveBeenCalledTimes(1);
      expect(readyCount(wrapper)).toBe(1);
    });
  });

  describe("error", () => {
    it("source 为空时发出 empty-source", async () => {
      const wrapper = await mountImage({ source: "" });

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("img 加载失败时透传 undefined 错误", async () => {
      const wrapper = await mountImage();

      await wrapper.find("img").trigger("error");

      expect(wrapper.emitted("error")).toHaveLength(1);
      expect(firstError(wrapper)[0]).toBeUndefined();
    });
  });

  describe("source 变化", () => {
    it("切换地址时销毁旧实例并重新构造查看器", async () => {
      const wrapper = await mountImage();
      const instancesBefore = mocks.instances.length;

      await wrapper.setProps({ source: OTHER_IMAGE });
      await flushPromises();
      await nextTick();

      expect(mocks.destroy).toHaveBeenCalled();
      expect(mocks.instances.length).toBe(instancesBefore + 1);
      expect(lastInstance().opts).toBeDefined();
    });

    it("切换到空地址时销毁旧实例并发出 empty-source", async () => {
      const wrapper = await mountImage();

      await wrapper.setProps({ source: "" });
      await flushPromises();
      await nextTick();

      expect(mocks.destroy).toHaveBeenCalled();

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });
  });
});
