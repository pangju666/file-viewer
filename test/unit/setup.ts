import { afterEach, vi } from "vitest";

// Naive UI 内部大量使用 ResizeObserver，jsdom 没实现
class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver ??=
  ResizeObserverStub as unknown as typeof ResizeObserver;

// 主题/响应式会调 matchMedia
globalThis.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
})) as unknown as typeof matchMedia;

// 文件预览离不开 blob URL
globalThis.URL.createObjectURL ??= vi.fn(() => "blob:mock");
globalThis.URL.revokeObjectURL ??= vi.fn();

// hls-video / hls-audio（spf）在连接后会尝试创建 MediaSource，jsdom 未实现该 API
class MediaSourceStub extends Blob {
  readyState = "closed";
  addSourceBuffer(): unknown {
    return {};
  }
  removeSourceBuffer(): void {}
  addEventListener(): void {}
  removeEventListener(): void {}
  endOfStream(): void {}
  static isTypeSupported(): boolean {
    return true;
  }
}
globalThis.MediaSource ??=
  MediaSourceStub as unknown as typeof MediaSource;

// jsdom 未提供 MediaError 构造器及其静态常量，这里补齐标准常量，
// 供预览组件按 MediaError.code 分流媒体错误原因。
if (typeof globalThis.MediaError === "undefined") {
  globalThis.MediaError = {
    MEDIA_ERR_ABORTED: 1,
    MEDIA_ERR_NETWORK: 2,
    MEDIA_ERR_DECODE: 3,
    MEDIA_ERR_SRC_NOT_SUPPORTED: 4,
  } as unknown as typeof MediaError;
}

// 每个用例结束后还原 stubGlobal 打桩的全局对象（如 fetch），
// 避免上一用例延迟的异步回调命中下一用例替换的 mock。
afterEach(() => {
  vi.unstubAllGlobals();
});
