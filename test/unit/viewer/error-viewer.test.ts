import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";

const FILENAME = "季度经营分析-对外版.pptx";
const MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const SRC = "https://disk.sample.cat/files/quarterly-report.pptx";

const mountError = (props: Record<string, unknown> = {}) =>
  mount(ErrorViewer, { props });

/** 取「文件链接」那一行 */
const findLinkItem = (props: Record<string, unknown> = {}) =>
  mountError({ ...props, src: props.src ?? SRC })
    .findAll(".description-item")
    .find((item) => item.find(".title").text() === "文件链接：");

describe("ErrorViewer", () => {
  describe("标题", () => {
    it("默认标题为「文件预览失败」", () => {
      expect(mountError().find(".n-result-header__title").text()).toBe(
        "文件预览失败",
      );
    });

    it("reason 覆盖默认标题", () => {
      expect(
        mountError({ reason: "该文件格式暂不支持预览" })
          .find(".n-result-header__title")
          .text(),
      ).toBe("该文件格式暂不支持预览");
    });

    it("reason 为空字符串时不渲染标题区", () => {
      expect(
        mountError({ reason: "" }).find(".n-result-header__title").exists(),
      ).toBe(false);
    });
  });

  describe("描述项", () => {
    it("未传任何信息时不渲染描述项", () => {
      expect(mountError().findAll(".description-item")).toHaveLength(0);
    });

    it("渲染文件名", () => {
      const item = mountError({ filename: FILENAME }).findAll(
        ".description-item",
      );

      expect(item).toHaveLength(1);
      expect(item[0].find(".title").text()).toBe("文件名称：");
      expect(item[0].text()).toContain(FILENAME);
    });

    it("渲染 MIME 类型", () => {
      const item = mountError({ mimeType: MIME_TYPE }).findAll(
        ".description-item",
      );

      expect(item).toHaveLength(1);
      expect(item[0].find(".title").text()).toBe("MIME类型：");
      expect(item[0].text()).toContain(MIME_TYPE);
    });

    it("三项齐全时按「名称、类型、链接」顺序渲染", () => {
      const titles = mountError({
        filename: FILENAME,
        mimeType: MIME_TYPE,
        src: SRC,
      })
        .findAll(".description-item .title")
        .map((title) => title.text());

      expect(titles).toEqual(["文件名称：", "MIME类型：", "文件链接："]);
    });
  });

  describe("文件链接", () => {
    it("https 链接渲染为可点击的外链", () => {
      const anchor = findLinkItem()?.find("a");

      expect(anchor?.exists()).toBe(true);
      expect(anchor?.attributes("href")).toBe(SRC);
      expect(anchor?.attributes("target")).toBe("_blank");
      expect(anchor?.attributes("rel")).toBe("noopener noreferrer");
      expect(anchor?.text()).toBe(SRC);
    });

    it("http 链接同样可点击", () => {
      const anchor = findLinkItem({ src: "http://10.0.0.8:8080/a.mp3" })?.find(
        "a",
      );

      expect(anchor?.attributes("href")).toBe("http://10.0.0.8:8080/a.mp3");
    });

    it("blob 链接可点击", () => {
      const blobUrl = "blob:https://disk.sample.cat/9b7c1f3e-uuid";
      const anchor = findLinkItem({ src: blobUrl })?.find("a");

      expect(anchor?.attributes("href")).toBe(blobUrl);
    });

    it.each([
      "javascript:alert('xss')",
      "data:text/html,<script>alert(1)</script>",
      "ftp://disk.sample.cat/a.mp3",
    ])("%s 退化为纯文本", (unsafe) => {
      const item = findLinkItem({ src: unsafe });

      expect(item?.find("a").exists()).toBe(false);
      expect(item?.find("span").text()).toBe(unsafe);
    });

    it("超长链接保留完整 href", () => {
      const longSrc = `https://disk.sample.cat/files/${"a".repeat(120)}.pptx`;

      expect(findLinkItem({ src: longSrc })?.find("a").attributes("href")).toBe(
        longSrc,
      );
    });
  });

  describe("状态", () => {
    const iconHtml = (props: Record<string, unknown> = {}) =>
      mountError(props).find(".n-result-icon").html();

    it("默认使用 error 状态", () => {
      expect(mountError().find(".n-result").attributes("style")).toContain(
        "--n-icon-color",
      );
    });

    it("status 透传给 NResult，渲染对应状态图标", () => {
      expect(iconHtml({ status: "404" })).not.toBe(iconHtml());
      expect(iconHtml({ status: "500" })).not.toBe(iconHtml());
      expect(iconHtml({ status: "404" })).not.toBe(iconHtml({ status: "500" }));
    });

    it("渲染状态图标", () => {
      expect(mountError().find(".n-result-icon svg").exists()).toBe(true);
    });
  });
});
