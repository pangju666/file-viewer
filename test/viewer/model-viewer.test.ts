import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

// 组件的 <babylon-viewer> 是 Web Component，测试里未注册，按普通元素渲染
vi.mock("@babylonjs/viewer", () => ({}));

import ModelViewer from "@/components/viewer/ModelViewer.vue";

const GLB = "https://playground.babylonjs.com/scenes/BoomBox.glb";
const GLB_URL_WITH_MIME = {
  url: GLB,
  mimeType: "model/gltf-binary",
};

// 与 story/ModelViewer.story.vue 里的 modelFixtures 保持一致
const modelFixtures = [
  {
    name: "Male",
    filename: "male02.obj",
    mimeType: "model/obj",
    source: "https://threejs.org/examples/models/obj/male02/male02.obj",
    extension: ".obj",
  },
  {
    name: "Slotted Disk",
    filename: "slotted_disk.stl",
    mimeType: "model/x.stl-binary",
    source: "https://threejs.org/examples/models/stl/ascii/slotted_disk.stl",
    extension: ".stl",
  },
  {
    name: "Astronaut",
    filename: "Astronaut.glb",
    mimeType: "model/gltf-binary",
    source: "https://modelviewer.dev/shared-assets/models/Astronaut.glb",
    extension: ".glb",
  },
  {
    name: "Reflective Sphere",
    filename: "reflective-sphere.gltf",
    mimeType: "model/gltf+json",
    source:
      "https://modelviewer.dev/shared-assets/models/reflective-sphere.gltf",
    extension: ".gltf",
  },
];

type Wrapper = ReturnType<typeof mount>;

const mountModel = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(ModelViewer, { props: { src: GLB, ...props } });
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
      const wrapper = await mountModel({ src: GLB_URL_WITH_MIME });

      await dispatch(wrapper, new Event("viewerready"));

      expect(wrapper.find("babylon-viewer").attributes("source")).toBe(GLB);
    });

    it("地址为空时，挂载阶段不抛 error", async () => {
      const wrapper = await mountModel({ src: "" });

      expect(wrapper.emitted("error")).toBeUndefined();
    });

    it("地址为空时，viewerready 后抛 Error", async () => {
      const wrapper = await mountModel({ src: "" });

      await dispatch(wrapper, new Event("viewerready"));

      const [error] = firstError(wrapper);
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toBe("模型地址为空");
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
    ])("mimeType %s 对应 %s", async (mimeType, extension) => {
      const wrapper = await mountModel({ src: { url: GLB, mimeType } });

      expect(wrapper.find("babylon-viewer").attributes("extension")).toBe(
        extension,
      );
    });

    it("未知 mimeType 不设置 extension", async () => {
      const wrapper = await mountModel({
        src: { url: GLB, mimeType: "model/unknown" },
      });

      expect(
        wrapper.find("babylon-viewer").attributes("extension"),
      ).toBeUndefined();
    });

    it("字符串地址不设置 extension", async () => {
      const wrapper = await mountModel();

      expect(
        wrapper.find("babylon-viewer").attributes("extension"),
      ).toBeUndefined();
    });
  });

  describe("src 变化", () => {
    it("字符串切换到对象时补齐 extension", async () => {
      const wrapper = await mountModel();

      await wrapper.setProps({ src: GLB_URL_WITH_MIME });
      await nextTick();

      expect(wrapper.find("babylon-viewer").attributes("extension")).toBe(
        ".glb",
      );
    });

    it("对象切换到字符串时清空 extension", async () => {
      const wrapper = await mountModel({ src: GLB_URL_WITH_MIME });

      await wrapper.setProps({ src: GLB });
      await nextTick();

      expect(
        wrapper.find("babylon-viewer").attributes("extension"),
      ).toBeUndefined();
    });

    it("切换到空地址时抛 errorMessage", async () => {
      const wrapper = await mountModel();

      await wrapper.setProps({ src: "" });
      await nextTick();

      expect(firstError(wrapper)).toEqual([undefined, "模型地址为空"]);
    });

    it("切换到纯空白地址时同样抛 errorMessage", async () => {
      const wrapper = await mountModel();

      await wrapper.setProps({ src: "   " });
      await nextTick();

      expect(firstError(wrapper)).toEqual([undefined, "模型地址为空"]);
    });

    it("空地址时 source 被清空", async () => {
      const wrapper = await mountModel();

      await dispatch(wrapper, new Event("viewerready"));
      await wrapper.setProps({ src: "" });
      await nextTick();

      expect(
        wrapper.find("babylon-viewer").attributes("source"),
      ).toBeUndefined();
    });

    it("对象地址切换 url 与 mimeType 时同步更新", async () => {
      const wrapper = await mountModel({
        src: { url: GLB, mimeType: "model/gltf-binary" },
      });

      await wrapper.setProps({
        src: { url: "https://example.com/b.obj", mimeType: "model/obj" },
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
  });

  describe("babylonViewerAttributes", () => {
    it("自定义属性透传到元素", async () => {
      const wrapper = await mountModel({
        babylonViewerAttributes: { cameraAutoOrbit: true },
      });

      // 元素未注册时 Vue 只能落到 attribute，DOM 属性名会被小写化
      expect(wrapper.find("babylon-viewer").attributes("cameraautoorbit")).toBe(
        "true",
      );
    });

    it("source 与 extension 不通过自定义属性透传", async () => {
      const wrapper = await mountModel({
        babylonViewerAttributes: {
          source: "https://example.com/a.glb",
          extension: ".obj",
        },
      });

      const attributes = wrapper.find("babylon-viewer").attributes();
      expect(attributes.source).toBeUndefined();
      expect(attributes.extension).toBeUndefined();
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

  describe("示例模型", () => {
    it.each(modelFixtures)(
      "$name：对象地址写入 source 并按 mimeType 推断 extension",
      async ({ source, mimeType, extension }) => {
        const wrapper = await mountModel({ src: { url: source, mimeType } });

        expect(wrapper.find("babylon-viewer").attributes("extension")).toBe(
          extension,
        );

        await dispatch(wrapper, new Event("viewerready"));

        expect(wrapper.find("babylon-viewer").attributes("source")).toBe(
          source,
        );
      },
    );

    it.each(modelFixtures)(
      "$name：字符串地址不设置 extension",
      async ({ source }) => {
        const wrapper = await mountModel({ src: source });

        await dispatch(wrapper, new Event("viewerready"));

        const attributes = wrapper.find("babylon-viewer").attributes();
        expect(attributes.source).toBe(source);
        expect(attributes.extension).toBeUndefined();
      },
    );

    it.each(modelFixtures)(
      "$name：FileItem 形状（source 字段）被当作空地址",
      async ({ source, mimeType }) => {
        // FileItem 的字段名是 source，不是 UrlWithMimeType.url
        const wrapper = await mountModel({
          src: { source, mimeType },
        });

        await dispatch(wrapper, new Event("viewerready"));

        const [error] = firstError(wrapper);
        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toBe("模型地址为空");
      },
    );
  });
});
