import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { NImagePreview } from "naive-ui";
// 预热 viewerjs 模块：组件内 onMounted 动态 import 命中缓存后即可注册实例
import "viewerjs";
import "viewerjs/dist/viewer.css";
import ImageViewer from "@/components/viewer/ImageViewer.vue";

// 与 story/ImageViewer.story.vue 里的图片样本保持一致
const IMAGE = "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg";
const OTHER_IMAGE = "https://07akioni.oss-cn-beijing.aliyuncs.com/other.jpeg";

const mocks = vi.hoisted(() => ({
  instances: [] as Array<{
    el: HTMLElement;
    opts: Record<string, unknown>;
  }>,
  destroy: vi.fn(),
}));

// 组件在 onMounted 内动态 import("viewerjs")，这里用 mock 构造器拦截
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
  const wrapper = mount(ImageViewer, { props: { src: IMAGE, ...props } });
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
  });

  describe("ready", () => {
    it("viewed 回调触发一次 ready", async () => {
      const wrapper = await mountImage();
      const { opts } = lastInstance();

      (opts.viewed as (event: CustomEvent) => void)(new CustomEvent("viewed"));

      expect(readyCount(wrapper)).toBe(1);
    });
  });

  describe("error", () => {
    it("src 为空时发出 error", async () => {
      const wrapper = await mountImage({ src: "" });
      const [error] = firstError(wrapper);

      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe("文件地址为空");
    });

    it("img 加载失败时透传 undefined 错误", async () => {
      const wrapper = await mountImage();

      await wrapper.find("img").trigger("error");

      expect(wrapper.emitted("error")).toHaveLength(1);
      expect(firstError(wrapper)[0]).toBeUndefined();
    });
  });

  describe("src 变化", () => {
    it("切换地址时销毁旧实例并重新构造查看器", async () => {
      const wrapper = await mountImage();
      const instancesBefore = mocks.instances.length;

      await wrapper.setProps({ src: OTHER_IMAGE });
      await flushPromises();
      await nextTick();

      expect(mocks.destroy).toHaveBeenCalled();
      expect(mocks.instances.length).toBe(instancesBefore + 1);
      expect(lastInstance().opts).toBeDefined();
    });
  });
});
