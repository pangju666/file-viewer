import {
  flushPromises,
  mount,
} from "@vue/test-utils";
import { afterEach } from "vitest";
import { nextTick, type Component } from "vue";

type WaitForOptions = {
  /** 超时时间（毫秒），默认 `1000` */
  timeout?: number;
  /** 轮询间隔（毫秒），默认 `50` */
  interval?: number;
};

/**
 * 轮询等待回调中的断言通过。
 *
 * 浏览器环境下组件 onMounted 内的动态 import（可选运行时模块）需要一轮
 * 浏览器模块解析，`flushPromises` 不足以等到其 resolve；用 `waitFor` 按
 * 间隔重试断言，直到元素渲染或超时。
 */
export async function waitFor<T>(
  callback: () => T | Promise<T>,
  options: WaitForOptions = {},
): Promise<T> {
  const { timeout = 1000, interval = 50 } = options;
  const start = Date.now();
  let lastError: unknown;

  while (Date.now() - start < timeout) {
    try {
      return await callback();
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, interval));
    }
  }

  throw lastError;
}

/**
 * 当前浏览器是否支持 Media Source Extensions（MSE）。
 *
 * HLS（m3u8）等基于 MSE 的播放依赖全局 `MediaSource`；无头 WebKit（Wincairo）等
 * 构建可能未实现该 API，此时 `typeof MediaSource === "undefined"`。基于 MSE 的
 * 用例应在挂载前据此判断，避免播放器内部创建 MediaSource 时抛未捕获异常。
 *
 * @returns 存在全局 `MediaSource` 时返回 `true`
 */
export function supportsMediaSource(): boolean {
  return typeof MediaSource !== "undefined";
}

/** 原生媒体探测结果分类 */
export type MediaProbeState = "playable" | "unsupported" | "error" | "timeout";

export type MediaProbeResult = {
  /** `canPlayType` 静态探测结果：`probably` / `maybe` / `unsupported`(空串) */
  canPlayType: string;
  /** 真实加载后的状态：可播放 / 不支持 / 其他错误 / 超时未就绪 */
  state: MediaProbeState;
  /** `MediaError.code`，无错误时为 `undefined` */
  code?: number;
  /** 探测元素的 `readyState` */
  readyState: number;
};

/**
 * 用裸 `<audio>` / `<video>` 加载样本，探测浏览器原生对该格式的真实支持情况。
 *
 * 与组件内播放器解耦：这里只反映浏览器原生解码能力，不经过 @videojs/html 包裹。
 * - `playable`：触发 `canplay`（`readyState >= 3`，已缓冲到可解码）；
 *   仅 `loadedmetadata`（`readyState=1`）只代表容器元数据可读，解码尚未验证，不作为可播放结论；
 * - `unsupported`：`error.code === 4`（`MEDIA_ERR_SRC_NOT_SUPPORTED`）；
 * - `error`：其他媒体错误（网络中断 / 解码失败等）；
 * - `timeout`：超时仍未就绪，不能据此判定为不支持。
 *
 * @param tag 探测用的原生媒体元素标签
 * @param url 样本地址
 * @param mimeType 文件 MIME 类型
 * @param timeout 探测超时（毫秒），默认 `5000`
 */
export function probeMediaSupport(
  tag: "audio" | "video",
  url: string,
  mimeType: string | undefined,
  timeout = 5000,
): Promise<MediaProbeResult> {
  const probe = document.createElement(tag);
  const canPlayType = probe.canPlayType(mimeType ?? "") || "unsupported";
  probe.preload = "auto";

  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      resolve({ canPlayType, state: "timeout", readyState: probe.readyState });
    }, timeout);

    const settle = (state: MediaProbeState, code?: number) => {
      window.clearTimeout(timer);
      resolve({ canPlayType, state, code, readyState: probe.readyState });
    };

    probe.onerror = () => {
      const code = probe.error?.code;
      settle(code === 4 ? "unsupported" : "error", code);
    };
    // 只认 canplay（已缓冲到可解码）为可播放；loadedmetadata 阶段解码未验证，不结论化
    probe.oncanplay = () => settle("playable");
    probe.src = url;
  });
}

/** 原生图片探测结果分类 */
export type ImageProbeState = "playable" | "unsupported" | "error" | "timeout";

export type ImageProbeResult = {
  /** 真实加载后的状态：可解码 / 不支持 / 其他错误 / 超时未就绪 */
  state: ImageProbeState;
  /** 图片原始宽度（未取到时为 0） */
  naturalWidth: number;
  /** 图片原始高度（未取到时为 0） */
  naturalHeight: number;
  /** 浏览器是否已完成该图片加载 */
  complete: boolean;
};

/**
 * 用裸 `<img>` 加载样本，探测浏览器原生对该图片格式的真实解码能力。
 *
 * 与组件内查看器解耦：这里只反映浏览器原生解码结果，不经过 viewerjs 包裹。
 * - `playable`：`load` 事件触发且 `naturalWidth > 0`（已成功解码出图像）；
 * - `unsupported`：`error` 事件触发，或解码出空图（`naturalWidth === 0`）；
 * - `timeout`：超时仍未就绪，不能据此判定为不支持。
 *
 * @param url 样本地址（data URL / 同源 dev server 地址）
 * @param timeout 探测超时（毫秒），默认 `5000`
 */
export function probeImageSupport(
  url: string,
  timeout = 5000,
): Promise<ImageProbeResult> {
  const probe = document.createElement("img");

  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      resolve({
        state: "timeout",
        naturalWidth: probe.naturalWidth,
        naturalHeight: probe.naturalHeight,
        complete: probe.complete,
      });
    }, timeout);

    const settle = (state: ImageProbeState) => {
      window.clearTimeout(timer);
      resolve({
        state,
        naturalWidth: probe.naturalWidth,
        naturalHeight: probe.naturalHeight,
        complete: probe.complete,
      });
    };

    probe.onload = () => settle(probe.naturalWidth > 0 ? "playable" : "unsupported");
    probe.onerror = () => settle("unsupported");
    probe.src = url;
  });
}

/**
 * 按标签名在组件根元素内做原生 DOM 查询。
 *
 * 浏览器环境下 `@vue/test-utils` 的 `wrapper.find(tag)` 对 @videojs/html 注册的
 * 自定义元素（`audio-player` / `audio-skin` / `hls-audio` 等）匹配不稳定：元素已
 * 挂载但 find 可能返回空。这里直接走原生 `querySelector`，保证存在性断言可靠。
 *
 * @param wrapper 组件包装实例
 * @param tag 标签名（含原生标签与自定义元素）
 * @returns 匹配到的首个元素；不存在时返回 `null`
 */
export function findByTag(
  wrapper: ReturnType<typeof mount>,
  tag: string,
): Element | null {
  return wrapper.element.querySelector(tag);
}

/**
 * 当前浏览器用例已挂载的组件实例。
 *
 * 与 jsdom 单测一致：每个用例结束后统一卸载，避免 onMounted 触发的异步
 * 加载链（动态 import、媒体监听等）遗留未决句柄，跨用例互相影响。
 */
const mounted: ReturnType<typeof mount>[] = [];

/**
 * 在真实浏览器 DOM 中挂载组件，并排空一轮微任务 / Vue 更新队列。
 *
 * 仅用于 `test/browser/**` 下的浏览器挂载测试；jsdom 单测请使用各自测试文件内的挂载方式。
 *
 * @param component 待测 Vue 组件
 * @param options   `@vue/test-utils` 的挂载选项（props、global、slots 等）
 * @returns 已完成一轮异步排空的组件包装实例
 */
export async function mountBrowser(
  component: Component,
  options: Parameters<typeof mount>[1] = {},
): Promise<ReturnType<typeof mount>> {
  const wrapper = mount(component, options);
  mounted.push(wrapper);
  await flushPromises();
  await nextTick();
  return wrapper;
}

afterEach(async () => {
  mounted.forEach((wrapper) => wrapper.unmount());
  mounted.length = 0;
  // 卸载后再排空一轮异步链，让进行中的加载尽快 settle
  await flushPromises();
  await nextTick();
});
