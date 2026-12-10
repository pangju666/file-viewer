import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import UnknownViewer from "@/components/viewer/UnknownViewer.vue";

const FILENAME = "季度经营分析-对外版.7z";
const MIME_TYPE = "application/x-7z-compressed";
const SRC = "blob:https://disk.sample.cat/0b9d2f1c-uuid";

type Wrapper = ReturnType<typeof mountUnknown>;

const mountUnknown = (props: Record<string, unknown> = {}) =>
  mount(UnknownViewer, { props });

/** 组件在 onMounted 里 nextTick 后发首次 ready，断言前先冲干净微任务 */
const mountReady = async (props: Record<string, unknown> = {}) => {
  const wrapper = mountUnknown(props);

  await flushPromises();

  return wrapper;
};

const readyCount = (wrapper: Wrapper): number =>
  wrapper.emitted("ready")?.length ?? 0;

describe("UnknownViewer", () => {
  describe("渲染", () => {
    it("默认标题为「不支持预览该文件」", () => {
      expect(mountUnknown().find(".n-result-header__title").text()).toBe(
        "不支持预览该文件",
      );
    });

    it("title 覆盖默认标题", () => {
      expect(
        mountUnknown({ title: "该文件已加密，暂不支持预览" })
          .find(".n-result-header__title")
          .text(),
      ).toBe("该文件已加密，暂不支持预览");
    });

    it("默认使用 warning 状态", () => {
      expect(mountUnknown().find(".n-result").attributes("style")).toContain(
        "--n-icon-color",
      );
      expect(mountUnknown().find(".n-result").attributes("style")).not.toBe(
        mountUnknown({ status: "error" }).find(".n-result").attributes("style"),
      );
    });

    it("未传文件信息时不渲染描述项", () => {
      expect(mountUnknown().findAll(".description-item")).toHaveLength(0);
    });

    it("filename、mimeType、src 透传给描述项", () => {
      const titles = mountUnknown({
        filename: FILENAME,
        mimeType: MIME_TYPE,
        src: SRC,
      })
        .findAll(".description-item .title")
        .map((title) => title.text());

      expect(titles).toEqual(["文件名称：", "MIME类型：", "文件链接："]);
    });

    it("链接沿用 ErrorViewer 的协议白名单", () => {
      const anchor = mountUnknown({ src: SRC }).find(".description-item a");

      expect(anchor.attributes("href")).toBe(SRC);
      expect(anchor.attributes("rel")).toBe("noopener noreferrer");
      expect(
        mountUnknown({ src: "javascript:alert('xss')" })
          .find(".description-item a")
          .exists(),
      ).toBe(false);
    });
  });

  describe("ready 事件", () => {
    it("挂载后触发一次 ready", async () => {
      expect(readyCount(await mountReady())).toBe(1);
    });

    it("filename、mimeType、src 各自变化时各触发一次", async () => {
      const wrapper = await mountReady();

      await wrapper.setProps({ filename: FILENAME });
      expect(readyCount(wrapper)).toBe(2);

      await wrapper.setProps({ mimeType: MIME_TYPE });
      expect(readyCount(wrapper)).toBe(3);

      await wrapper.setProps({ src: SRC });
      expect(readyCount(wrapper)).toBe(4);
    });

    it("同值重复设置不触发", async () => {
      const wrapper = await mountReady();

      await wrapper.setProps({ filename: FILENAME });
      await wrapper.setProps({ filename: FILENAME });

      expect(readyCount(wrapper)).toBe(2);
    });

    it("title 与 status 变化不触发 ready", async () => {
      const wrapper = await mountReady();

      await wrapper.setProps({ title: "换个标题" });
      await wrapper.setProps({ status: "info" });

      expect(readyCount(wrapper)).toBe(1);
    });
  });
});
