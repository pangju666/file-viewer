import type { LayerInfo } from "dxf-viewer";
import type { HotSpot, ShadowQuality } from "@babylonjs/viewer";
import type { DrmSystemConfig } from "@videojs/html";
import type { TreeOption } from "naive-ui";
import type { Ref } from "vue";
import type { AdapterConstructor } from "@photo-sphere-viewer/core";

/** 响应描述错误：`status` 为 HTTP 状态码，`text` 为响应体文本（可能为空） */
export type FetchResponseError = { status: number; text?: string };

/**
 * 3D 模型查看器「重置视图」时可重置的项。
 *
 * 对应 `babylon-viewer` 的 `reset-mode` 属性：可传单个标识，也可传一组标识组合重置。
 *
 * @see https://doc.babylonjs.com/features/featuresDeepDive/babylonViewer/elementInterface/
 */
export type ResetFlag =
  | "source"
  | "environment"
  | "camera"
  | "animation"
  | "post-processing"
  | "material-variant"
  | "shadow";

/**
 * `babylon-viewer` 元素的原生属性
 *
 * @see https://doc.babylonjs.com/features/featuresDeepDive/babylonViewer/elementInterface/#attributes
 */
export type BabylonViewerAttributes = {
  /** 渲染引擎选择，取值 `auto`、`WebGL`、`WebGPU`；切换后元素将整体重载，默认值 `auto` */
  engine?: "auto" | "WebGL" | "WebGPU";
  /** 是否在场景状态未变化时仍持续渲染；缺省时画面无变化将暂停渲染，以降低设备功耗 */
  renderWhenIdle?: boolean;
  /** 清屏背景色（每帧渲染前填充元素的颜色），合法 CSS 颜色字符串，默认值 `rgba(0, 0, 0, 0)`（透明） */
  clearColor?: string;
  /** 环境资源地址，同时用于基于图像的光照（IBL）与天空盒；`auto` 表示使用默认环境 */
  environment?: string | "auto";
  /** 光照环境地址，仅用于基于图像的光照（IBL）；`auto` 表示使用默认环境，默认值 `auto` */
  environmentLighting?: string | "auto";
  /** 天空盒环境地址，仅用于天空盒；`auto` 表示使用默认环境，默认值 `none`（不显示天空盒） */
  environmentSkybox?: string | "auto";
  /** 环境旋转角度，单位弧度，默认值 `0` */
  environmentRotation?: number;
  /** 环境光照强度，取值范围 `0` ~ `2`，默认值 `1` */
  environmentIntensity?: number;
  /** 环境天空盒是否可见 */
  environmentVisible?: boolean;
  /** 天空盒模糊度，取值范围 `0` ~ `1`，默认值 `0.3` */
  skyboxBlur?: number;
  /** 阴影质量，取值 `none`、`normal`、`high`；质量越高性能开销越大，默认值 `none` */
  shadowQuality?: ShadowQuality;
  /** 色调映射方式，取值 `neutral`、`standard`、`aces`、`none`，默认值 `neutral` */
  toneMapping?: "neutral" | "standard" | "aces" | "none";
  /** 场景对比度，默认值 `1` */
  contrast?: number;
  /** 场景曝光度，默认值 `1` */
  exposure?: number;
  /** 屏幕空间环境光遮蔽（SSAO），取值 `auto`、`enabled`、`disabled`，默认值 `auto` */
  ssao?: "auto" | "enabled" | "disabled";
  /** 场景空闲时相机是否自动环绕目标，默认值 `false` */
  cameraAutoOrbit?: boolean;
  /** 相机自动环绕速度，数值越大环绕越快，默认值 `0.05` */
  cameraAutoOrbitSpeed?: number;
  /** 自动环绕生效前的延迟，单位毫秒，默认值 `2000` */
  cameraAutoOrbitDelay?: number;
  /** 环绕相机位姿：[方位角 alpha, 俯仰角 beta, 半径 radius]；角度单位弧度，半径为距目标的距离 */
  cameraOrbit?: [alpha: number, beta: number, radius: number];
  /** 相机目标点：[x, y, z] 世界空间坐标 */
  cameraTarget?: [x: number, y: number, z: number];
  /** 当前选中动画的索引（从 0 起） */
  selectedAnimation?: number;
  /** 动画播放速度倍率，`1` 为原始速度，默认值 `1` */
  animationSpeed?: number;
  /** 模型加载后是否自动播放默认动画，默认值 `false` */
  animationAutoPlay?: boolean;
  /** 材质变体名称列表 */
  materialVariant?: string[];
  /** 热点（HotSpot）集合，键为热点名称 */
  hotspots?: Record<string, HotSpot>;
  /** 是否将模型内嵌相机转换为热点并自动加入 `hotspots` */
  camerasAsHotspots?: boolean;
  /** 重置视图模式：`auto`、`reframe`，或一组重置标识（详见 `ResetFlag`），默认值 `auto` */
  resetMode?: "auto" | "reframe" | [ResetFlag, ...flags: ResetFlag[]];
};

/**
 * DXF 图层条目：在 `dxf-viewer` 图层信息基础上附加当前是否可见。
 */
export type DxfLayerItem = LayerInfo & { isVisible: boolean };

/**
 * 数据源。
 *
 * 支持四种形式：
 * - 直接数组；
 * - 返回数组的 `Promise`；
 * - 同步返回数组的函数；
 * - 异步返回数组的函数。
 *
 * @template T 列表项类型
 */
export type DataSource<T> =
  T[] | Promise<T[]> | (() => T[]) | (() => Promise<T[]>);

/**
 * 视频字幕（轨道）配置，透传给 `<track>` 元素。
 */
export type VideoSubtitleTrack = {
  /** 字幕文件地址 */
  src: string;
  /**
   * 轨道用途类型。
   *
   * @see https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/track#kind
   */
  kind?: "subtitles" | "captions" | "descriptions" | "chapters" | "metadata";
  /** 字幕语言（{@link https://r12a.github.io/app-subtags/ BCP 47} 语言标签） */
  srclang?: string;
  /** 展示给用户的轨道标题 */
  label?: string;
  /** 是否作为默认轨道 */
  default?: boolean;
};

/** 文件来源：可访问的资源地址字符串，或二进制 Blob。 */
export type FileSource = string | Blob;

/**
 * 文件类型标签。
 *
 * - 字符串：同时作为展示文案与筛选值；
 * - 对象：`label` 为展示文案，`value` 为筛选值。
 */
export type FileType =
  | {
      /** 展示文案 */
      label?: string;
      /** 筛选/取值使用的类型值 */
      value: string;
    }
  | string;

/**
 * 文件标签（Tag）。
 *
 * - 字符串：标签文案；
 * - 对象：`value` 为文案，`type` 为标签类型，取值同 `naive-ui` `<n-tag>` 的 `type` 属性。
 */
export type FileTag =
  | {
      /** 标签文案 */
      value: string;
      /**
       * 标签类型，取值同 naive-ui `<n-tag>` 的 `type` 属性，缺省时为 `info`。
       *
       * @see https://www.naiveui.com/zh-CN/components/tag#Tag-Props
       */
      type?: "default" | "primary" | "info" | "success" | "warning" | "error";
    }
  | string;

/**
 * 文件描述信息。
 */
export type FileDescription = {
  /** 描述信息的 label */
  label: string;
  /** 描述信息的内容 */
  content?: string;
};

/**
 * 文件列表项 / 预览项的数据结构。
 */
export type FileItem = {
  /** 文件来源：`URL` 或 `Blob` */
  source: FileSource;
  /** 文件 MIME 类型 */
  mimeType?: string;
  /** 文本类文件的编码（如 `utf-8`、`gbk`） */
  encoding?: string;
  /** 唯一标识 */
  id?: string;
  /** UI 展示用的文件名称 */
  name?: string;
  /** 原始文件名（含扩展名），用于下载时设置文件名 */
  originalName?: string;
  /** UI 展示用的文件类型 */
  type?: FileType;
  /** 封面图地址 */
  cover?: string;
  /** 文件大小（字节） */
  size?: number;
  /** 标签集合 */
  tags?: string[] | FileTag[];
  /** 附加描述信息集合 */
  descriptions?: FileDescription[];
  /**
   * 加密压缩包的解压密码；仅压缩包来源使用，缺省时遇到加密包不自动解压
   *
   * @remarks 受 libarchive.js wasm 能力限制，加密 7z（AES-7z）的解密/解压可能失败
   */
  password?: string;
  /** 视频字幕（单条或多条） */
  subtitles?: VideoSubtitleTrack | VideoSubtitleTrack[];
  /** HLS 流式播放配置；`type` 为流媒体类型，`drm` 为 DRM 系统配置 */
  hls?: {
    /** 流媒体类型 */
    type?: string;
    /** DRM 系统配置 */
    drm?: Partial<Record<string, DrmSystemConfig>>;
  };
  /** 是否为 360° 全景图，命中后使用 `@photo-sphere-viewer` 渲染 */
  sphere?: boolean;
  /**
   * 全景适配器（如立方体 / 等距柱状投影），缺省时使用默认适配器
   *
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap.html
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap-tiles.html
   * @see https://photo-sphere-viewer.js.org/guide/adapters/equirectangular-tiles.html
   */
  sphereAdapter?: AdapterConstructor | [AdapterConstructor, never];
  /**
   * 全景图数据；缺省时取 `url` 作为全景图地址，结构随所选适配器而定。
   *
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap.html#panorama-options
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap-tiles.html#panorama-options
   * @see https://photo-sphere-viewer.js.org/guide/adapters/equirectangular-tiles.html#panorama-options
   */
  spherePanorama?: unknown;
};

/** 仅含资源地址的最小来源描述。 */
export type UrlSource = {
  /** 资源地址 */
  url: string;
};

/** 带 MIME 类型与扩展名的资源地址，用于 Office、3D 模型等内容预览。 */
export type UrlWithMimeTypeAndExtensionSource = UrlSource & {
  /** 文件扩展名；前导点可有可无，大小写不敏感 */
  extension?: string;
  /** 文件 MIME 类型 */
  mimeType?: string;
};

/** 文本类预览来源：文件本体（Blob）或资源地址，可附带文件编码。 */
export type TextSource = {
  /** 文本文件本体：本地 `Blob` 或资源地址（string） */
  file: Blob | string;
  /** 文本文件编码 */
  fileEncoding?: string;
};

/** 音频预览来源：在 MIME 类型地址基础上附加标题与封面。 */
export type AudioViewerSource = UrlSource & {
  /** 音频标题，展示在播放器标题区；缺省时不展示标题 */
  title?: string;
  /** 封面图地址；缺省时使用占位图标 */
  cover?: string;
  /** HLS 流式播放配置；`true` 表示启用，`type` 为流媒体类型，`drm` 为 DRM 系统配置 */
  hls?:
    | boolean
    | {
        /** 流媒体类型 */
        type?: string;
        /** DRM 系统配置 */
        drm?: Partial<Record<string, DrmSystemConfig>>;
      };
};

/** 视频预览来源：在 MIME 类型地址基础上附加海报、标题与字幕轨道。 */
export type VideoViewerSource = UrlSource & {
  /** 视频封面海报（poster）地址；缺省时不展示海报 */
  poster?: string;
  /** 视频标题，展示在播放器标题区；缺省时不展示标题 */
  title?: string;
  /** HLS 流式播放配置；`true` 表示启用，`type` 为流媒体类型，`drm` 为 DRM 系统配置 */
  hls?:
    | boolean
    | {
        /** 流媒体类型 */
        type?: string;
        /** DRM 系统配置 */
        drm?: Partial<Record<string, DrmSystemConfig>>;
      };
  /** 视频字幕（单条或多条） */
  subtitles?: VideoSubtitleTrack | VideoSubtitleTrack[];
};

/** DXF 图纸预览来源：在地址基础上附加文件编码。 */
export type DxfViewerSource = UrlSource & {
  /** 图纸文件编码 */
  fileEncoding?: string;
};

/** 图片预览来源：在地址基础上附加标题与 360° 全景配置。 */
export type ImageViewerSource = UrlSource & {
  /** 图片标题，叠加到尺寸说明文案中；缺省时不展示标题 */
  title?: string;
  /** 是否为 360° 全景图，命中后使用 `@photo-sphere-viewer` 渲染 */
  sphere?: boolean;
  /**
   * 全景适配器（如立方体 / 等距柱状投影），缺省时使用默认适配器
   *
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap.html
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap-tiles.html
   * @see https://photo-sphere-viewer.js.org/guide/adapters/equirectangular-tiles.html
   */
  sphereAdapter?: AdapterConstructor | [AdapterConstructor, never];
  /**
   * 全景图数据；缺省时取 `url` 作为全景图地址，结构随所选适配器而定。
   *
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap.html#panorama-options
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap-tiles.html#panorama-options
   * @see https://photo-sphere-viewer.js.org/guide/adapters/equirectangular-tiles.html#panorama-options
   */
  spherePanorama?: unknown;
};

/** Office 文档预览地址，在 MIME 类型基础上附加文档标识 `key` 与标题。 */
export type OfficeViewerSource = UrlWithMimeTypeAndExtensionSource & {
  /** 文档唯一标识，缺失时由组件自动生成 */
  key?: string;
  /** 文档标题，展示在预览区；缺省时不展示标题 */
  title?: string;
};

/** PDF 文档预览地址，在 MIME 类型基础上附加文档标识 `key` 与标题。 */
export type PdfViewerSource = UrlWithMimeTypeAndExtensionSource & {
  /** 文档唯一标识，缺失时由组件自动生成 */
  key?: string;
  /** 文档标题，展示在预览区；缺省时不展示标题 */
  title?: string;
};

/** 3D 模型预览来源：带 MIME 类型与扩展名的资源地址。 */
export type ModelViewerSource = UrlWithMimeTypeAndExtensionSource;

/** 压缩包来源描述对象：文件/Blob/地址，可携带 MIME 类型与加密密码。 */
export type CompressionViewerSource = {
  /** 压缩包本体：本地 `File`、`Blob` 或资源地址（string） */
  file: File | Blob | string;
  /** 文件的 MIME 类型，用于在嗅探缺失时兜底；缺省时由二进制内容嗅探推断 */
  mimeType?: string;
  /**
   * 加密压缩包的解压密码；缺省时遇到加密包会触发 `password-required` 事件。
   *
   * @remarks 受 libarchive.js wasm 能力限制，加密 7z（AES-7z）的解密/解压可能失败
   */
  password?: string;
};

/** 纯文本预览来源：在文本来源基础上附加标题。 */
export type TextViewerSource = TextSource & {
  /** 文本标题，展示在预览区；缺省时不展示标题 */
  title?: string;
};

/** 压缩包树形节点：在 naive-ui `TreeOption` 上附加文件及其类型信息。 */
export type CompressionFileTreeOption = TreeOption & {
  /** 节点对应的解压文件（仅叶子节点存在） */
  file?: File;
  /** 文件的 MIME 类型 */
  mimeType?: string;
  /** 文件扩展名（不含点号） */
  extension?: string;
  /** 文件编码（如 `utf-8`），由 MIME 类型推断，可能为空 */
  fileEncoding?: string;
};

/**
 * 自定义内容加载器：根据来源与文件编码读取并返回文本，可异步。
 * 当来源为 `Blob` 时，第二个参数 `fileEncoding` 固定为 UTF-8。
 * 第三个参数 `onProgress` 为可选进度回调：`processedSize` 为已读取字节数，`totalSize` 为总字节数（未知为 0），由加载器在分块读取时上报。
 */
export type TextContentLoader = (
  source: string | Blob,
  fileEncoding: string,
  onProgress?: ProgressCallback,
) => string | Promise<string>;

/**
 * 自定义文件规整加载器：根据来源、MIME 类型读取并返回标准 `File`，可异步。
 * 第三个参数 `onProgress` 为可选进度回调：`processedSize` 为已读取字节数，
 * `totalSize` 为总字节数（未知为 0），由加载器在分块读取时上报。
 */
export type FileResolver = (
  source: string | Blob,
  mimeType?: string,
  onProgress?: ProgressCallback,
) => File | Promise<File>;

/** 下载/读取进度回调：`processedSize` 为已处理字节数，`totalSize` 为总字节数（未知为 0） */
export type ProgressCallback = (
  processedSize: number,
  totalSize: number,
) => void;

/** 成功响应体的读取结果：`aborted` 为 `true` 时表示本次读取已中止，不再触发就绪事件 */
export interface TextReadResult {
  /** 解码后的文本内容 */
  text: string;
  /** 是否已中止读取（如响应体不可读），默认 `false` */
  aborted?: boolean;
}

/** 响应体读取辅助回调集合，供自定义读取策略上报进度或错误 */
export interface TextReadHelpers {
  /** 读取进度回调：`processedSize` 为已接收字节数，`totalSize` 为总字节数（未知为 0） */
  onProgress?: ProgressCallback;
  /** 响应描述错误回调，载荷为 `{ status, text }` */
  onError: (error: FetchResponseError) => void;
}

/**
 * 成功响应体解码策略：由调用方提供自定义读取实现。
 * 返回 {@link TextReadResult} 告知文本内容与是否中止；缺省使用内置流式读取。
 */
export type TextResponseReader = (
  response: Response,
  fileEncoding: string,
  helpers: TextReadHelpers,
) => Promise<TextReadResult>;

/** 通用来源加载骨架返回值：与具体内容类型（文本 / 二进制 / 文件树）无关 */
export interface UseSourceLoaderReturn {
  /** 是否正在加载（当前代际） */
  loading: Ref<boolean>;
  /** 中断当前在途请求并使在途结果失效 */
  abort: () => void;
  /** 判断当前代际是否仍有效；旧代在异步回调中据此丢弃过期写入 */
  isCurrent: () => boolean;
}
