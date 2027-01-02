import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import { officeFixtures } from "../../fixtures/office.ts";
import {
  isOnlyOfficeServerEnabled,
  onlyOfficeServerUrl,
} from "../env.ts";
import { mountBrowser, waitFor } from "../mount.ts";

describe("OfficeViewer（浏览器挂载）", () => {
  it.each(officeFixtures)(
    "$name 拼装在线服务 iframe 并落位文件地址",
    async (sample) => {
      const wrapper = await mountBrowser(OfficeViewer, {
        props: {
          source: { url: sample.source, mimeType: sample.mimeType },
        },
      });
      await flushPromises();

      await waitFor(
        () => expect(wrapper.find("iframe").exists()).toBe(true),
        { timeout: 5000 },
      );
      const iframe = wrapper.find("iframe");
      const src = iframe.attributes("src") ?? "";
      expect(src).toContain("?src=");
      expect(src).toContain(encodeURIComponent(sample.source));
    },
  );

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(OfficeViewer, {
      props: { source: { url: "" } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});

describe("OfficeViewer（onlyOffice 错误分支）", () => {
  it("缺少服务地址时上报预览服务不可用，不渲染编辑器", async () => {
    const wrapper = await mountBrowser(OfficeViewer, {
      props: {
        source: { url: officeFixtures[0].source, mimeType: officeFixtures[0].mimeType },
        mode: "onlyOffice",
      },
    });
    await flushPromises();

    expect(wrapper.findComponent({ name: "DocumentEditor" }).exists()).toBe(false);
    expect(wrapper.find("iframe").exists()).toBe(false);
    expect(wrapper.emitted("error")).toEqual([
      ["未配置文档预览服务地址，无法加载文档"],
    ]);
  });

  it("未知类型时发出 unsupported-type，不渲染编辑器", async () => {
    const wrapper = await mountBrowser(OfficeViewer, {
      props: {
        source: { url: officeFixtures[0].source, mimeType: "application/octet-stream" },
        mode: "onlyOffice",
        onlyOfficeOptions: { onlyOfficeServerUrl },
      },
    });
    await flushPromises();

    expect(wrapper.findComponent({ name: "DocumentEditor" }).exists()).toBe(false);
    expect(wrapper.emitted("unsupported-type")).toHaveLength(1);
    expect(wrapper.emitted("error")).toBeUndefined();
  });
});

describe.skipIf(!isOnlyOfficeServerEnabled)(
  "OfficeViewer（onlyOffice 真实服务模式）",
  () => {
    it("挂载 DocumentEditor 并落位服务地址与文档配置", async () => {
      const sample = officeFixtures[1];

      const wrapper = await mountBrowser(OfficeViewer, {
        props: {
          source: { url: sample.source, mimeType: sample.mimeType },
          mode: "onlyOffice",
          onlyOfficeOptions: { onlyOfficeServerUrl },
        },
      });
      await flushPromises();

      await waitFor(
        () =>
          expect(
            wrapper.findComponent({ name: "DocumentEditor" }).exists(),
          ).toBe(true),
        { timeout: 6000 },
      );

      const editor = wrapper.findComponent({ name: "DocumentEditor" });
      expect(editor.props("documentServerUrl")).toBe(onlyOfficeServerUrl);
      const config = editor.props("config") as {
        documentType: string;
        document: { url: string; fileType?: string };
      };
      expect(config.document.url).toContain(sample.source);
      expect(config.documentType).toBe("word");
      expect(config.document.fileType).toBe("docx");
    });
  },
);
