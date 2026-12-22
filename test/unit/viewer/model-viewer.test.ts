import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";
import { modelFixtures } from "../../fixtures/model.ts";
import {
  getExtensionSync,
} from "@pangju666/utils/file";

// 组件的 <babylon-viewer> 是 Web Component，测试里未注册，按普通元素渲染；
// onMounted 会动态导入 babylonjs 相关模块，这里一并 mock 掉避免在 jsdom 下加载失败
vi.mock("@babylonjs/core", () => ({}));
vi.mock("@babylonjs/loaders", () => ({}));
vi.mock("@babylonjs/lite", () => Promise.reject(new Error("lite unavailable")));
vi.mock("@babylonjs/viewer", () => ({}));

import ModelViewer from "@/components/viewer/ModelViewer.vue";

const GLB = "https://playground.babylonjs.com/scenes/BoomBox.glb";
const GLB_URL_WITH_MIME = {
  url: GLB,
  mimeType: "model/gltf-binary",
};

// 与 story/ModelViewer.story.vue 里的 modelFixtures 保持一致

type Wrapper = ReturnType<typeof mount>;

const mountModel = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ModelViewer, { props: { source: GLB, ...props } });
  // 等 onMounted 内的动态 import 冲完微任务，hasBabylonJs 才会置 true
  await flushPromises();
  await nextTick();
  return wrapper;
};

const viewerElement = (wrapper: Wrapper) =>
  wrapper.find("babylon-viewer").element as HTMLElement & {
    loadingProgress?: boolean | number;
  };

const dispatch = async (wrapper: Wrapper, event: Event) => {
  viewerElement(wrapper).dispatchEvent(event);
  await nextTick();
};

const firstError = (wrapper: Wrapper): unknown[] => {
  const events = wrapper.emitted("error") as unknown[][] | undefined;
  return events?.[0] ?? [];
};

describe("ModelViewer", () => {
  describe("viewerready 与 source", () => {
    it("挂载时 source 未设置，viewerready 后才写入", async () => {
      const wrapper = await mountModel();

      expect(
        wrapper.find("babylon-viewer").attributes("source"),
      ).toBeUndefined();

      await dispatch(wrapper, new Event("viewerready"));

      expect(wrapper.find("babylon-viewer").attributes("source")).toBe(GLB);
    });

    it("对象地址在 viewerready 后取 url 作为 source", async () => {
      const wrapper = await mountModel({ source: GLB_URL_WITH_MIME });

      await dispatch(wrapper, new Event("viewerready"));

      expect(wrapper.find("babylon-viewer").attributes("source")).toBe(GLB);
    });

    it("地址为空时，挂载阶段不抛 error", async () => {
      const wrapper = await mountModel({ source: "" });

      expect(wrapper.emitted("error")).toBeUndefined();
      expect(wrapper.emitted("empty-source")).toHaveLength(1);
    });

    it("地址为空时，viewerready 后发出 empty-source", async () => {
      const wrapper = await mountModel({ source: "" });

      await dispatch(wrapper, new Event("viewerready"));

      expect(wrapper.emitted("empty-source")).toHaveLength(2);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("重复触发 viewerready 每次都重设 source", async () => {
      const wrapper = await mountModel();

      await dispatch(wrapper, new Event("viewerready"));
      await dispatch(wrapper, new Event("viewerready"));

      expect(wrapper.find("babylon-viewer").attributes("source")).toBe(GLB);
    });
  });

  describe("extension 推断", () => {
    it.each([
      ["model/gltf-binary", ".glb"],
      ["model/gltf+json", ".gltf"],
      ["model/obj", ".obj"],
      ["model/x.stl-binary", ".stl"],
      ["model/vnd.usda", ".usd"],
      ["model/vnd.usdz+zip", ".usdz"],
    ])("mimeType %s 对应 %s", async (mimeType, extension) => {
      const wrapper = await mountModel({ source: { url: GLB, mimeType } });

      expect(wrapper.find("babylon-viewer").attributes("extension")).toBe(
        extension,
      );
    });

    it("未知 mimeType 时从 url 路径推断 extension", async () => {
      const wrapper = await mountModel({
        source: { url: GLB, mimeType: "model/unknown" },
      });

      expect(
        wrapper.find("babylon-viewer").attributes("extension"),
      ).toBe(".glb");
    });

    it("mimeType 无映射时回退到对象上的 extension 字段", async () => {
      const wrapper = await mountModel({
        source: { url: GLB, mimeType: "model/unknown", extension: "fbx" },
      });

      expect(wrapper.find("babylon-viewer").attributes("extension")).toBe(
        ".fbx",
      );
    });

    it("extension 已带点且大写时归一化为小写", async () => {
      const wrapper = await mountModel({
        source: { url: GLB, mimeType: "model/unknown", extension: ".FBX" },
      });

      expect(wrapper.find("babylon-viewer").attributes("extension")).toBe(
        ".fbx",
      );
    });

    it("extension 不带点且大写时补点并转小写", async () => {
      const wrapper = await mountModel({
        source: { url: GLB, mimeType: "model/unknown", extension: "FBX" },
      });

      expect(wrapper.find("babylon-viewer").attributes("extension")).toBe(
        ".fbx",
      );
    });

    it("字符串地址按 URL 路径推断 extension", async () => {
      const wrapper = await mountModel();

      expect(
        wrapper.find("babylon-viewer").attributes("extension"),
      ).toBe(".glb");
    });
  });

  describe("src 变化", () => {
    it("字符串切换到对象时补齐 extension", async () => {
      const wrapper = await mountModel();

      await wrapper.setProps({ source: GLB_URL_WITH_MIME });
      await nextTick();

      expect(wrapper.find("babylon-viewer").attributes("extension")).toBe(
        ".glb",
      );
    });

    it("对象切换到字符串时按 URL 路径推断 extension", async () => {
      const wrapper = await mountModel({ source: GLB_URL_WITH_MIME });

      await wrapper.setProps({ source: GLB });
      await nextTick();

      expect(
        wrapper.find("babylon-viewer").attributes("extension"),
      ).toBe(".glb");
    });

    it("切换到空地址时发出 empty-source", async () => {
      const wrapper = await mountModel();

      await wrapper.setProps({ source: "" });
      await nextTick();

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("切换到纯空白地址时同样发出 empty-source", async () => {
      const wrapper = await mountModel();

      await wrapper.setProps({ source: "   " });
      await nextTick();

      expect(wrapper.emitted("empty-source")).toHaveLength(1);
      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("对象地址切换 url 与 mimeType 时同步更新", async () => {
      const wrapper = await mountModel({
        source: { url: GLB, mimeType: "model/gltf-binary" },
      });

      await wrapper.setProps({
        source: { url: "https://example.com/b.obj", mimeType: "model/obj" },
      });
      await nextTick();

      expect(wrapper.find("babylon-viewer").attributes("extension")).toBe(
        ".obj",
      );
    });
  });

  describe("modelchange", () => {
    it("detail 有值时抛 ready", async () => {
      const wrapper = await mountModel();

      await dispatch(wrapper, new CustomEvent("modelchange", { detail: GLB }));

      expect(wrapper.emitted("ready")).toHaveLength(1);
    });

    it("detail 为 null 时不抛 ready", async () => {
      const wrapper = await mountModel();

      await dispatch(wrapper, new CustomEvent("modelchange", { detail: null }));

      expect(wrapper.emitted("ready")).toBeUndefined();
    });

    it("detail 为空字符串时不抛 ready", async () => {
      const wrapper = await mountModel();

      await dispatch(wrapper, new CustomEvent("modelchange", { detail: "" }));

      expect(wrapper.emitted("ready")).toBeUndefined();
    });
  });

  describe("modelerror", () => {
    it("透传 ErrorEvent 里的 error 与 message", async () => {
      const wrapper = await mountModel();
      const cause = new Error("加载失败");

      await dispatch(
        wrapper,
        new ErrorEvent("modelerror", {
          message: "models 加载失败",
          error: cause,
        }),
      );

      const [error, message] = firstError(wrapper);
      expect(error).toBe(cause);
      expect(message).toBe("models 加载失败");
    });

    it("ErrorEvent 没有 error 时只带 message", async () => {
      const wrapper = await mountModel();

      await dispatch(
        wrapper,
        new ErrorEvent("modelerror", { message: "资源不可用" }),
      );

      // jsdom 里 ErrorEvent.error 默认是 null，不是 undefined
      expect(firstError(wrapper)).toEqual([null, "资源不可用"]);
    });
  });

  describe("loadingprogresschange", () => {
    it("数字进度透传为 progress", async () => {
      const wrapper = await mountModel();
      viewerElement(wrapper).loadingProgress = 0.42;

      await dispatch(wrapper, new Event("loadingprogresschange"));

      expect(wrapper.emitted("progress")).toEqual([[0.42]]);
    });

    it("进度为 0 也会抛出", async () => {
      const wrapper = await mountModel();
      viewerElement(wrapper).loadingProgress = 0;

      await dispatch(wrapper, new Event("loadingprogresschange"));

      expect(wrapper.emitted("progress")).toEqual([[0]]);
    });

    it("进度为 true（不确定状态）时不抛", async () => {
      const wrapper = await mountModel();
      viewerElement(wrapper).loadingProgress = true;

      await dispatch(wrapper, new Event("loadingprogresschange"));

      expect(wrapper.emitted("progress")).toBeUndefined();
    });

    it("进度为 NaN / Infinity 等非有限值时不抛", async () => {
      const wrapper = await mountModel();

      viewerElement(wrapper).loadingProgress = NaN;
      await dispatch(wrapper, new Event("loadingprogresschange"));

      viewerElement(wrapper).loadingProgress = Infinity;
      await dispatch(wrapper, new Event("loadingprogresschange"));

      expect(wrapper.emitted("progress")).toBeUndefined();
    });
  });

  describe("viewerAttributes", () => {
    it("自定义属性透传到元素", async () => {
      const wrapper = await mountModel({
        viewerAttributes: { cameraAutoOrbit: true },
      });

      // 元素未注册时 Vue 只能落到 attribute，DOM 属性名会被小写化
      expect(wrapper.find("babylon-viewer").attributes("cameraautoorbit")).toBe(
        "true",
      );
    });

    it("viewerAttributes.engine 绑定到元素 engine 属性", async () => {
      const wrapper = await mountModel({
        viewerAttributes: { engine: "WebGL" },
      });

      expect(wrapper.find("babylon-viewer").attributes("engine")).toBe("WebGL");
    });

    it("engine 与其他属性共存时，engine 单独绑定且其余属性照常透传", async () => {
      const wrapper = await mountModel({
        viewerAttributes: { engine: "WebGPU", cameraAutoOrbit: true },
      });

      const element = wrapper.find("babylon-viewer");

      expect(element.attributes("engine")).toBe("WebGPU");
      expect(element.attributes("cameraautoorbit")).toBe("true");
    });

    it("未配置 engine 时不写 engine 属性", async () => {
      const wrapper = await mountModel();

      expect(
        wrapper.find("babylon-viewer").attributes("engine"),
      ).toBeUndefined();
    });
  });

  describe("showProgressBar", () => {
    it("默认渲染元素自带进度条，不插入 slot 覆盖", async () => {
      const wrapper = await mountModel();

      expect(wrapper.find("[slot='progress-bar']").exists()).toBe(false);
    });

    it("关闭进度条时插入空的 progress-bar slot", async () => {
      const wrapper = await mountModel({ showProgressBar: false });

      expect(wrapper.find("[slot='progress-bar']").exists()).toBe(true);
    });
  });

  describe("showToolBar", () => {
    it("默认渲染元素自带工具栏，不插入 slot 覆盖", async () => {
      const wrapper = await mountModel();

      expect(wrapper.find("[slot='tool-bar']").exists()).toBe(false);
    });

    it("关闭工具栏时插入空的 tool-bar slot", async () => {
      const wrapper = await mountModel({ showToolBar: false });

      expect(wrapper.find("[slot='tool-bar']").exists()).toBe(true);
    });
  });

  describe("示例模型", () => {
    it.each(modelFixtures)(
      "$name：对象地址写入 source 并按 mimeType 推断 extension",
      async ({ source, mimeType, originalName }) => {
        const extension = getExtensionSync(originalName as string);

        const wrapper = await mountModel({
          source: { url: source, mimeType, extension },
        });

        // 组件输出的扩展名统一带前导点（如 `.stl`），而 getExtension 返回不带点
        expect(
          wrapper.find("babylon-viewer").attributes("extension"),
        ).toBe(`.${extension}`);

        await dispatch(wrapper, new Event("viewerready"));

        expect(wrapper.find("babylon-viewer").attributes("source")).toBe(
          source,
        );
      },
    );

    it.each(modelFixtures)(
      "$name：字符串地址按 URL 路径推断 extension",
      async ({ source, originalName }) => {
        const extension = getExtensionSync(originalName as string);

        const wrapper = await mountModel({ source: source });

        await dispatch(wrapper, new Event("viewerready"));

        const attributes = wrapper.find("babylon-viewer").attributes();
        expect(attributes.source).toBe(source);
        expect(attributes.extension).toBe(`.${extension}`);
      },
    );

    it.each(modelFixtures)(
      "$name：FileItem 形状（source 字段）被当作空地址",
      async ({ source, mimeType }) => {
        // FileItem 的字段名是 source，不是 UrlWithMimeTypeSource.url
        const wrapper = await mountModel({
          source: { source, mimeType },
        });

        await dispatch(wrapper, new Event("viewerready"));

        expect(wrapper.emitted("empty-source")).toHaveLength(2);
        expect(wrapper.emitted("error")).toBeUndefined();
      },
    );
  });
});
