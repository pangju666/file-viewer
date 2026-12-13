import { vi } from "vitest";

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
