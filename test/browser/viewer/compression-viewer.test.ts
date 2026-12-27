import { flushPromises } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";
import { compressionFixtures } from "../../fixtures/compression.ts";
import { mountBrowser, waitFor } from "../mount.ts";
// 与 story 一致：把 worker bundle 作为资源地址导入，交给 libarchive.js 初始化
import libarchiveWorkerUrl from "libarchive.js/dist/worker-bundle.js?url";

const findFixture = (suffix: string) =>
  compressionFixtures.find((item) =>
    String(item.originalName).endsWith(suffix),
  )!;

const findFixtureByName = (name: string) =>
  compressionFixtures.find((item) => item.originalName === name)!;

const workerOptions = { workerUrl: libarchiveWorkerUrl };

describe("CompressionViewer（浏览器挂载）", () => {
  it("本地 zip 解析后构建文件树并发出 ready", async () => {
    // 选用最通用的 zip 样本；其余格式由单测矩阵覆盖
    const archive = findFixture(".zip");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: { source: archive.source, mimeType: archive.mimeType },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.find(".n-tree").exists()).toBe(true);
    await waitFor(() =>
      expect(wrapper.findAll(".n-tree-node-content").length).toBeGreaterThan(0),
    );
  });

  it("默认仅叶子节点渲染内置下载按钮，目录节点不渲染", async () => {
    const archive = findFixture(".zip");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: { source: archive.source, mimeType: archive.mimeType },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    await waitFor(() =>
      expect(wrapper.findAll(".n-tree-node-content").length).toBeGreaterThan(0),
    );

    const rows = wrapper.findAll(".n-tree-node");
    const isLeafRow = (row: (typeof rows)[number]) =>
      row
        .find(".n-tree-node-switcher")
        .classes()
        .includes("n-tree-node-switcher--hide");

    const dirRows = rows.filter((row) => !isLeafRow(row));
    const leafRows = rows.filter(isLeafRow);

    expect(leafRows.length).toBeGreaterThan(0);
    expect(dirRows.length).toBeGreaterThan(0);

    for (const dir of dirRows) {
      expect(dir.find(".n-button").exists()).toBe(false);
    }
    expect(leafRows.some((leaf) => leaf.find(".n-button").exists())).toBe(true);
  });

  it("showDownload=false 时不渲染内置下载按钮", async () => {
    const archive = findFixture(".zip");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: { source: archive.source, mimeType: archive.mimeType },
        showDownload: false,
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    await waitFor(() =>
      expect(wrapper.findAll(".n-tree-node-content").length).toBeGreaterThan(0),
    );

    expect(wrapper.findAll(".n-button").length).toBe(0);
  });

  it("正常 7z 解析后构建文件树并发出 ready", async () => {
    const archive = findFixtureByName("sample-archive-small.7z");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: { source: archive.source, mimeType: archive.mimeType },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.find(".n-tree").exists()).toBe(true);
    await waitFor(() =>
      expect(wrapper.findAll(".n-tree-node-content").length).toBeGreaterThan(0),
    );
  });

  it("空地址发出 empty-source，不抛错误", async () => {
    const wrapper = await mountBrowser(CompressionViewer, {
      props: { source: { source: "" } },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("empty-source")).toHaveLength(1),
    );
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("加密 zip 携带密码时解压成功并构建文件树", async () => {
    const archive = findFixture("-password.zip");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: {
          source: archive.source,
          mimeType: archive.mimeType,
          password: archive.compression?.password,
        },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.find(".n-tree").exists()).toBe(true);
    await waitFor(() =>
      expect(wrapper.findAll(".n-tree-node-content").length).toBeGreaterThan(0),
    );
  });

  it("加密包未提供密码时发出 password-required", async () => {
    const archive = findFixture("-password.zip");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        // 刻意省略 password，复现外部无法提供密码的分支
        source: { source: archive.source, mimeType: archive.mimeType },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("password-required")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.emitted("ready")).toBeUndefined();
    expect(wrapper.emitted("error")).toBeUndefined();
  });

  it("tar.bz2 属于不支持格式，发出 unsupported-type", async () => {
    const archive = findFixture(".tar.bz2");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: { source: archive.source, mimeType: archive.mimeType },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("unsupported-type")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("tar.xz 属于不支持格式，发出 unsupported-type", async () => {
    const archive = findFixture(".tar.xz");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: { source: archive.source, mimeType: archive.mimeType },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("unsupported-type")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it.each(["broken.7z", "broken.rar", "broken.zip"])(
    "非法归档 %s 解析失败时发出 error",
    async (name) => {
      const archive = findFixtureByName(name);

      const wrapper = await mountBrowser(CompressionViewer, {
        props: {
          source: { source: archive.source, mimeType: archive.mimeType },
          archiveOptions: workerOptions,
        },
      });
      await flushPromises();

      await waitFor(
        () => expect(wrapper.emitted("error")).toHaveLength(1),
        { timeout: 10000 },
      );
      expect(wrapper.emitted("ready")).toBeUndefined();
    },
  );

  // libarchive.js 2.0.2 wasm 不支持 7z 内容加密（AES-7z）的解密：条目名可枚举，
  // 但内容流解压被 wasm 拒绝并抛错。组件捕获后包装为“文件解压失败”Error 派发 error，
  // 不发 ready。加密 7z 的“带密码解压成功”路径在该 wasm 下不可达，无真实样本可验证。
  it("加密 7z 内容加密 wasm 不支持时发出 error，不发 ready", async () => {
    const archive = findFixture("-password.7z");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: {
          source: archive.source,
          mimeType: archive.mimeType,
          password: archive.compression?.password,
        },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("error")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.emitted("ready")).toBeUndefined();
  });

  it("tar 归档解析后构建文件树并发出 ready", async () => {
    const archive = findFixtureByName("sample-archive-small.tar");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: { source: archive.source, mimeType: archive.mimeType },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.find(".n-tree").exists()).toBe(true);
    await waitFor(() =>
      expect(wrapper.findAll(".n-tree-node-content").length).toBeGreaterThan(0),
    );
  });

  it("tar.gz 归档解析后构建文件树并发出 ready", async () => {
    const archive = findFixtureByName("sample-archive-large.tar.gz");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: { source: archive.source, mimeType: archive.mimeType },
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.find(".n-tree").exists()).toBe(true);
    await waitFor(() =>
      expect(wrapper.findAll(".n-tree-node-content").length).toBeGreaterThan(0),
    );
  });

  it("字符串地址来源拉取后解析完成", async () => {
    const archive = findFixture(".zip");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: archive.source,
        archiveOptions: workerOptions,
      },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.find(".n-tree").exists()).toBe(true);
  });

  it("showPreview 为 true 时渲染右侧预览插槽", async () => {
    const archive = findFixture(".zip");

    const wrapper = await mountBrowser(CompressionViewer, {
      props: {
        source: { source: archive.source, mimeType: archive.mimeType },
        showPreview: true,
        archiveOptions: workerOptions,
      },
      slots: { default: '<div class="preview-slot">预览区</div>' },
    });
    await flushPromises();

    await waitFor(
      () => expect(wrapper.emitted("ready")).toHaveLength(1),
      { timeout: 10000 },
    );
    expect(wrapper.find(".preview-slot").exists()).toBe(true);
  });
});
