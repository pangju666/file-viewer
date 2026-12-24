import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
// 预热子 viewer 依赖模块，使动态 import 命中缓存
import "viewerjs";
import "viewerjs/dist/viewer.css";
import "@videojs/html/i18n";
import "@videojs/html/audio/player";
import "@videojs/html/audio/skin";
import "@videojs/html/media/hls-audio";
import FilePreview from "@/components/FilePreview.vue";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import UnknownViewer from "@/components/viewer/UnknownViewer.vue";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import XmlViewer from "@/components/viewer/XmlViewer.vue";
import TextViewer from "@/components/viewer/TextViewer.vue";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import type { FileItem } from "@/types/common.ts";
import { imageFixtures } from "../fixtures/image.ts";
import { jsonFixtures } from "../fixtures/json.ts";
import { markdownFixtures } from "../fixtures/markdown.ts";
import { xmlFixtures } from "../fixtures/xml.ts";
import { textFixtures } from "../fixtures/text.ts";
import { pdfFixtures } from "../fixtures/pdf.ts";
import { officeFixtures } from "../fixtures/office.ts";
import { mountBrowser, waitFor } from "./mount.ts";

const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const MP3_DATA_URL = "data:audio/mpeg;base64,SUQzBAAAAA";
const MP4_DATA_URL = "data:video/mp4;base64,AAAA";

const mountPreview = (file: FileItem) =>
  mountBrowser(FilePreview, {
    props: {
      // 浏览器用例关闭全量外部依赖预热，避免未决动态 import 跨用例累积
      preloadModules: false,
      source: file,
    },
  });

describe("FilePreview（浏览器挂载）", () => {
  it("按 mimeType 把图片路由到 ImageViewer 并落位地址", async () => {
    const wrapper = await mountPreview({
      name: "示例图片.png",
      source: PNG_DATA_URL,
      mimeType: "image/png",
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(ImageViewer).exists()).toBe(true),
      { timeout: 5000 },
    );

    await waitFor(
      () =>
        expect(
          wrapper.findComponent(ImageViewer).find("img").attributes("src"),
        ).toBe(PNG_DATA_URL),
    );
  });

  it("图片路由下发出模块加载与预览开始事件，且不触发类型嗅探", async () => {
    const sample = imageFixtures[1];
    const wrapper = await mountPreview({
      name: sample.name,
      source: sample.source as string,
      mimeType: sample.mimeType,
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(ImageViewer).exists()).toBe(true),
      { timeout: 5000 },
    );

    expect(wrapper.emitted("module-loading-start")).toEqual([["图片"]]);
    expect(wrapper.emitted("module-loading-end")).toEqual([["图片"]]);
    expect(wrapper.emitted("preview-loading-start")).toHaveLength(1);
    expect(wrapper.emitted("file-type-detect-start")).toBeUndefined();
    expect(wrapper.emitted("file-type-detect-end")).toBeUndefined();
  });

  it("未知类型进入 UnknownViewer，ready 后透传 preview-loading-end", async () => {
    const wrapper = await mountPreview({
      name: "未知文件.bin",
      source: "data:application/octet-stream;base64,AAAA",
      mimeType: "application/x-unknown-custom",
    });
    await flushPromises();

    await waitFor(() =>
      expect(wrapper.findComponent(UnknownViewer).exists()).toBe(true),
    );

    expect(wrapper.emitted("preview-loading-start")).toHaveLength(1);
    await waitFor(() =>
      expect(wrapper.emitted("preview-loading-end")).toHaveLength(1),
    );
  });

  it("按 mimeType 把 PDF 路由到 PdfViewer 并拼装 pdf.js iframe", async () => {
    const sample = pdfFixtures[0];
    const wrapper = await mountPreview({
      name: sample.name,
      originalName: sample.originalName,
      source: sample.source,
      mimeType: sample.mimeType,
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(PdfViewer).exists()).toBe(true),
      { timeout: 5000 },
    );

    await waitFor(
      () => expect(wrapper.find("iframe").exists()).toBe(true),
      { timeout: 5000 },
    );
  });

  it("按 mimeType 把 Office 文档路由到 OfficeViewer", async () => {
    const sample = officeFixtures[0];
    const wrapper = await mountPreview({
      name: sample.name,
      originalName: sample.originalName,
      source: sample.source,
      mimeType: sample.mimeType,
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(OfficeViewer).exists()).toBe(true),
      { timeout: 5000 },
    );
  });

  it("按 mimeType 把 Markdown 路由到 MarkdownViewer", async () => {
    const sample = markdownFixtures[0];
    const wrapper = await mountPreview({
      name: sample.name,
      originalName: sample.originalName,
      source: sample.source as string,
      mimeType: sample.mimeType,
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(MarkdownViewer).exists()).toBe(true),
      { timeout: 5000 },
    );
  });

  it("按 mimeType 把 JSON 路由到 JsonViewer", async () => {
    const sample = jsonFixtures[0];
    const wrapper = await mountPreview({
      name: sample.name,
      originalName: sample.originalName,
      source: sample.source as string,
      mimeType: sample.mimeType,
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(JsonViewer).exists()).toBe(true),
      { timeout: 5000 },
    );
  });

  it("按 mimeType 把 XML 路由到 XmlViewer", async () => {
    const sample = xmlFixtures[0];
    const wrapper = await mountPreview({
      name: sample.name,
      originalName: sample.originalName,
      source: sample.source as string,
      mimeType: sample.mimeType,
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(XmlViewer).exists()).toBe(true),
      { timeout: 5000 },
    );
  });

  it("按 mimeType 把纯文本路由到 TextViewer", async () => {
    const sample = textFixtures[0];
    const wrapper = await mountPreview({
      name: sample.name,
      originalName: sample.originalName,
      source: sample.source as string,
      mimeType: sample.mimeType,
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(TextViewer).exists()).toBe(true),
      { timeout: 5000 },
    );
  });

  // 已知限制：FilePreview 内 @videojs/html 为源码动态 import，在 vitest browser dev 下
  // 首次加载该多入口依赖（预打包分块在更大的 FilePreview 模块图中）时未 resolve，
  // AudioViewer 因此未挂载。直接挂载 AudioViewer 的 `audio-viewer.test.ts` 已覆盖其在
  // 真实浏览器中的渲染与地址落位；待浏览器侧动态依赖加载链路进一步打通后再补回本用例。
  it.skip("按 mimeType 把音频路由到 AudioViewer 并落位地址", async () => {
    const wrapper = await mountPreview({
      name: "示例音频.mp3",
      source: MP3_DATA_URL,
      mimeType: "audio/mpeg",
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(AudioViewer).exists()).toBe(true),
      { timeout: 5000 },
    );

    expect(
      wrapper.findComponent(AudioViewer).find("audio").attributes("src"),
    ).toBe(MP3_DATA_URL);
  });

  // 已知限制：FilePreview 内 @videojs/html 为源码动态 import，在 vitest browser dev 下
  // 首次加载该多入口依赖（预打包分块在更大的 FilePreview 模块图中）时未 resolve，
  // VideoViewer 因此未挂载。直接挂载 VideoViewer 的 `video-viewer.test.ts` 已覆盖其在
  // 真实浏览器中的渲染与地址落位；待浏览器侧动态依赖加载链路进一步打通后再补回本用例。
  it.skip("按 mimeType 把视频路由到 VideoViewer 并落位地址", async () => {
    const wrapper = await mountPreview({
      name: "示例视频.mp4",
      source: MP4_DATA_URL,
      mimeType: "video/mp4",
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.findComponent(VideoViewer).exists()).toBe(true),
      { timeout: 5000 },
    );

    expect(
      wrapper.findComponent(VideoViewer).find("video").attributes("src"),
    ).toBe(MP4_DATA_URL);
  });
});
