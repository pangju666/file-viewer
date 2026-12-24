import type { LayerInfo } from "dxf-viewer";
import type { DrmSystemConfig } from "@videojs/html";
import type { TreeOption } from "naive-ui";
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
  /** UI 展示名称，用作列表项 / 标签页 / 预览区标题；下载文件名与扩展名推断的兜底来源，映射到各 `ViewerSource` 的 `title` 字段 */
  name?: string;
  /**
   * 原始文件名（含扩展名，如 `sample-a4.pdf`）。
   *
   * 下载文件名首选；扩展名在 MIME 反查失败后优先从本字段解析后缀。
   * 缺省时下载文件名与后缀分别回退到 `name`、`source` 原生文件名或地址。
   */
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
  /**
   * HLS 流媒体播放配置。
   *
   * - `true`：启用 HLS 播放器；
   * - 配置对象：按其中 `type`、`drm` 参数播放；
   * - 缺省或 `false`：走原生媒体播放器。
   *
   * 是否启用 HLS 仅依据该字段判定，不按 MIME 类型或扩展名自动推断。
   */
  hls?:
    | boolean
    | {
        /** 流媒体类型（MIME），如 `application/vnd.apple.mpegurl` */
        type?: string;
        /** DRM 系统及其密钥配置 */
        drm?: Partial<Record<string, DrmSystemConfig>>;
      };
  /**
   * 360° 全景图配置：`true` 使用默认全景适配器；传入适配器构造器（或适配器元组）时使用自定义适配器；
   * `false` 或缺省时按普通图片渲染。
   *
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap.html
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap-tiles.html
   * @see https://photo-sphere-viewer.js.org/guide/adapters/equirectangular-tiles.html
   */
  sphere?: boolean | AdapterConstructor | [AdapterConstructor, never];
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

/** 文本内容来源：文件本体（Blob）或资源地址，可附带文件编码。 */
export type TextSource = {
  /** 文本文件本体：本地 `Blob` 或资源地址（string） */
  file: Blob | string;
  /** 文本文件编码 */
  fileEncoding?: string;
};

/** 音频播放来源：在资源地址基础上附加标题与封面。 */
export type AudioViewerSource = UrlSource & {
  /** 音频标题，展示在播放器标题区；缺省时不展示标题 */
  title?: string;
  /** 封面图地址；缺省时使用占位图标 */
  cover?: string;
  /**
   * HLS 流媒体播放配置。
   *
   * - `true`：启用 HLS 播放器；
   * - 配置对象：按其中 `type`、`drm` 参数播放；
   * - 缺省或 `false`：走原生媒体播放器。
   *
   * 是否启用 HLS 仅依据该字段判定，不按 MIME 类型或扩展名自动推断。
   */
  hls?:
    | boolean
    | {
        /** 流媒体类型（MIME），如 `application/vnd.apple.mpegurl` */
        type?: string;
        /** DRM 系统及其密钥配置 */
        drm?: Partial<Record<string, DrmSystemConfig>>;
      };
};

/** 视频播放来源：在资源地址基础上附加海报、标题与字幕轨道。 */
export type VideoViewerSource = UrlSource & {
  /** 视频封面海报（poster）地址；缺省时不展示海报 */
  poster?: string;
  /** 视频标题，展示在播放器标题区；缺省时不展示标题 */
  title?: string;
  /**
   * HLS 流媒体播放配置。
   *
   * - `true`：启用 HLS 播放器；
   * - 配置对象：按其中 `type`、`drm` 参数播放；
   * - 缺省或 `false`：走原生媒体播放器。
   *
   * 是否启用 HLS 仅依据该字段判定，不按 MIME 类型或扩展名自动推断。
   */
  hls?:
    | boolean
    | {
        /** 流媒体类型（MIME），如 `application/vnd.apple.mpegurl` */
        type?: string;
        /** DRM 系统及其密钥配置 */
        drm?: Partial<Record<string, DrmSystemConfig>>;
      };
  /** 视频字幕（单条或多条） */
  subtitles?: VideoSubtitleTrack | VideoSubtitleTrack[];
};

/** DXF 图纸来源：在资源地址基础上附加文件编码。 */
export type DxfViewerSource = UrlSource & {
  /** 图纸文件编码 */
  fileEncoding?: string;
};

/** 图片来源：在资源地址基础上附加标题与 360° 全景配置。 */
export type ImageViewerSource = UrlSource & {
  /** 图片标题，叠加到尺寸说明文案中；缺省时不展示标题 */
  title?: string;
  /**
   * 360° 全景图配置：`true` 使用默认全景适配器；传入适配器构造器（或适配器元组）时使用自定义适配器；
   * `false` 或缺省时按普通图片渲染。
   *
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap.html
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap-tiles.html
   * @see https://photo-sphere-viewer.js.org/guide/adapters/equirectangular-tiles.html
   */
  sphere?: boolean | AdapterConstructor | [AdapterConstructor, never];
  /**
   * 全景图数据；缺省时取 `url` 作为全景图地址，结构随所选适配器而定。
   *
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap.html#panorama-options
   * @see https://photo-sphere-viewer.js.org/guide/adapters/cubemap-tiles.html#panorama-options
   * @see https://photo-sphere-viewer.js.org/guide/adapters/equirectangular-tiles.html#panorama-options
   */
  spherePanorama?: unknown;
};

/**
 * Office 文档来源，附加文档标识 `key` 与标题。
 * 文档类型（文字 / 表格 / 演示 / 图表）由 `mimeType` 判定；
 * 文件扩展名按 `extension` → `mimeType`（反查扩展名）→ `url` 后缀的顺序解析。
 * 使用时需保证 `mimeType` 非空，或能解析到扩展名（`extension` 字段或 `url` 后缀），二者满足其一。
 */
export type OfficeViewerSource = UrlSource & {
  /** 文件扩展名；前导点可有可无，大小写不敏感，可由 `url` 后缀兜底解析 */
  extension?: string;
  /** 文件 MIME 类型；非空时用于判定文档类型（文字 / 表格 / 演示 / 图表）并反查扩展名，与可解析到的扩展名二者至少满足其一 */
  mimeType?: string;
  /** 文档唯一标识，缺失时由组件自动生成 */
  key?: string;
  /** 文档标题，展示在预览区；缺省时不展示标题 */
  title?: string;
};

/** PDF 文档来源：在资源地址基础上附加 MIME 类型、文档标识 `key` 与标题。 */
export type PdfViewerSource = UrlSource & {
  /** 文件扩展名；前导点可有可无，大小写不敏感 */
  extension?: string;
  /** 文件 MIME 类型 */
  mimeType?: string;
  /** 文档唯一标识，缺失时由组件自动生成 */
  key?: string;
  /** 文档标题，展示在预览区；缺省时不展示标题 */
  title?: string;
};

/**
 * 3D 模型来源：带 MIME 类型与扩展名的资源地址。
 * 扩展名按 `mimeType`（反查扩展名）→ `extension` → `url` 后缀的顺序解析。
 * 使用时需保证 `mimeType` 非空，或能解析到扩展名（`extension` 字段或 `url` 后缀），二者满足其一。
 */
export type ModelViewerSource = UrlSource & {
  /** 文件扩展名；前导点可有可无，大小写不敏感，可由 `url` 后缀兜底解析 */
  extension?: string;
  /** 文件 MIME 类型；非空时优先据此反查扩展名，与可解析到的扩展名二者至少满足其一 */
  mimeType?: string;
};

/** 压缩包来源描述对象：文件 / Blob / 资源地址，可携带 MIME 类型与加密密码。 */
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

/** 纯文本内容来源：在文本来源基础上附加标题。 */
export type TextViewerSource = TextSource & {
  /** 文本标题，展示在预览区；缺省时不展示标题 */
  title?: string;
};

/** 压缩包树形节点：在 naive-ui `TreeOption` 上附加文件及其类型信息。 */
export type CompressionFileTreeOption = TreeOption & {
  /** 压缩包内条目名（目录名或文件名） */
  entryName: string;
  /** 节点对应的解压文件（仅叶子节点存在） */
  file?: File;
  /** 文件的 MIME 类型 */
  mimeType?: string;
  /** 文件扩展名（不含点号） */
  extension?: string;
  /** 文件编码（如 `utf-8`），由 MIME 类型推断，可能为空 */
  fileEncoding?: string;
};

/** 自定义文本内容加载器：根据来源与文件编码读取并返回文本，可异步。 */
export type TextContentLoader = (
  /* 待读取的来源：资源地址（`string`）或 `Blob` */
  source: string | Blob,
  /* 文件编码；缺省时使用 UTF-8 */
  fileEncoding: string,
  /* 可选进度回调：`processedSize` 为已读取字节数，`totalSize` 为总字节数（未知为 0），分块读取时上报 */
  onProgress?: ProgressCallback,
  /* 本次加载的中断信号；换代际 / 卸载 / 主动 abort 时触发，加载器应据此取消在途读取 */
  signal?: AbortSignal,
) => string | Promise<string>;

/** 自定义二进制内容加载器：根据来源读取并返回字节缓冲，可异步。 */
export type BinaryContentLoader = (
  /* 待读取的来源：资源地址（`string`）或 `Blob` */
  source: string | Blob,
  /* 可选进度回调：`processedSize` 为已读取字节数，`totalSize` 为总字节数（未知为 0），分块读取时上报 */
  onProgress?: ProgressCallback,
  /* 本次加载的中断信号；换代际 / 卸载 / 主动 abort 时触发，加载器应据此取消在途读取 */
  signal?: AbortSignal,
) => ArrayBuffer | Promise<ArrayBuffer>;

/** 下载/读取进度回调：`processedSize` 为已处理字节数，`totalSize` 为总字节数（未知为 0） */
export type ProgressCallback = (
  processedSize: number,
  totalSize: number,
) => void;
