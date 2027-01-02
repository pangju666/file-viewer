import type { TreeOption } from "naive-ui";
import type { DxfViewerLoadParams } from "dxf-viewer";

/** 响应描述错误：`status` 为 HTTP 状态码，`text` 为响应体文本（可能为空） */
export type FetchResponseError = { status: number; text?: string };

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
 *
 * @see https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/track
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
  /** 文件来源：`URL` 或 `Blob` 或 `File` */
  source: string | Blob | File;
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
   * 压缩包预览专属配置，仅 `CompressionViewer` 消费。
   */
  compression?: {
    /**
     * 解压密码；缺省时遇到加密包不自动解压。
     *
     * @remarks 受 libarchive.js wasm 能力限制，加密 7z（AES-7z）的解密/解压可能失败
     */
    password?: string;
  };
  /**
   * 媒体（音频 / 视频）预览专属配置，仅 `AudioViewer` / `VideoViewer` 消费。
   */
  media?: {
    /**
     * HLS 流媒体播放配置。
     *
     * - `true`：启用 HLS 播放器；
     * - 配置对象：可通过 `streamType` 指定流媒体类型（点播 / 直播 / 未知）；
     * - 缺省或 `false`：走原生媒体播放器。
     *
     * 是否启用 HLS 仅依据该字段判定，不按 MIME 类型或扩展名自动推断。
     *
     * @see https://videojs.org/docs/framework/html/reference/components/hls-video#attributes
     * @see https://videojs.org/docs/framework/html/reference/components/hls-audio#attributes
     */
    hls?:
      | boolean
      | {
          /** 流媒体类型：`on-demand` 点播、`live` 直播、`unknown` 未知；缺省时由播放器使用默认类型 */
          streamType?: "on-demand" | "live" | "unknown";
        };
    /**
     * 视频字幕（单条或多条）；缺省时不附加字幕
     *
     * @see https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/track
     */
    subtitles?: VideoSubtitleTrack | VideoSubtitleTrack[];
  };
  /**
   * 图片全景预览专属配置，仅 `SphereImageViewer` 消费。
   *
   * - `true`：使用默认全景适配器；
   * - 配置对象：可指定自定义适配器 `adapter` 与全景数据 `panorama`；
   * - `false` 或缺省：按普通图片渲染。
   *
   */
  sphere?:
    | boolean
    | {
        /**
         * 全景图数据；缺省时取 `url` 作为全景图地址，结构随所选适配器而定
         *
         * @see https://photo-sphere-viewer.js.org/guide/adapters/
         */
        panorama?: Record<string, unknown>;
        /**
         * 全景图描述
         *
         * @see https://photo-sphere-viewer.js.org/guide/config.html#description
         */
        description?: string;
      };
  /**
   * DXF 预览专属配置，仅 `DxfViewer` 消费并透传至其来源对象。
   */
  dxf?: {
    /** 自定义字体文件地址列表，按 DXF 文本样式中的字体名匹配；缺省时不加载自定义字体 */
    fonts?: string[];
    /** 自定义 Web Worker 工厂；缺省时使用默认 Worker */
    workerFactory?: () => Worker;
  };
  /**
   * 纯文本预览专属配置，仅 `TextViewer` 消费并透传至其来源对象。
   */
  text?: {
    /**
     * 代码在 `highlight.js` 中的语言；携带时以代码视图做语法高亮，缺省按普通段落渲染
     *
     * @see https://highlightjs.readthedocs.io/en/latest/supported-languages.html
     */
    language?: string;
  };
  /**
   * CSV 预览专属配置，仅 `CsvViewer` 消费并透传至其来源对象。
   */
  csv?: {
    /** 列分隔符，缺省 `","`；制表符分隔的 TSV 传 `"\t"` */
    separator?: string;
    /** 首行是否作为表头，缺省 `false`（列名按"第 N 列"生成）；为 `true` 时首行作为表头并从数据行中剔除 */
    hasHeader?: boolean;
  };
  /**
   * PDF 预览专属配置，仅 `PdfViewer` 消费并透传至其来源对象。
   */
  pdf?: {
    /** 请求 PDF 地址时附加的 HTTP 请求头；仅 pdfjs 模式、且地址来源生效 */
    httpHeaders?: Record<string, unknown> | undefined;
    /** 跨域请求是否携带凭证（Cookie / 认证信息），缺省按浏览器默认行为；仅 pdfjs 模式、且地址来源生效 */
    withCredentials?: boolean;
    /** 加密 PDF 的打开密码；仅 pdfjs 模式生效 */
    password?: string;
  };
};

/** 仅含资源地址的最小来源描述。 */
export type UrlSource = {
  /** 资源地址 */
  url: string;
};

/** 文本来源：可通过 `source` 提供文件本体（资源地址 / `Blob` / `ArrayBuffer`），或通过 `content` 提供内联文本；二者二选一，可附带文件编码。 */
export type TextSource = {
  /** 文件本体：资源地址（`string`）、本地 `Blob` 或 `ArrayBuffer`；与 `content` 二选一 */
  source?: Blob | string | ArrayBuffer;
  /** 内联文本内容；传入后直接作为预览文本，不再读取 `source`；与 `source` 二选一 */
  content?: string;
  /** 文本解码编码，仅对 `source`（地址 / `Blob` / `ArrayBuffer`）生效；内联 `content` 不再解码，缺省按 UTF-8 解析 */
  fileEncoding?: string;
};

/** 二进制来源：本地 `Blob`、`ArrayBuffer` 或资源地址。 */
export type BinarySource = {
  /** 二进制文件本体：本地 `Blob`、`ArrayBuffer` 或资源地址（`string`） */
  source: Blob | string | ArrayBuffer;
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
   * - 配置对象：可通过 `streamType` 指定流媒体类型（点播 / 直播 / 未知）；
   * - 缺省或 `false`：走原生媒体播放器。
   *
   * 是否启用 HLS 仅依据该字段判定，不按 MIME 类型或扩展名自动推断。
   *
   * @see https://videojs.org/docs/framework/html/reference/components/hls-audio#attributes
   */
  hls?:
    | boolean
    | {
        /** 流媒体类型：`on-demand` 点播、`live` 直播、`unknown` 未知；缺省时由播放器使用默认类型 */
        streamType?: "on-demand" | "live" | "unknown";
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
   * - 配置对象：可通过 `streamType` 指定流媒体类型（点播 / 直播 / 未知）；
   * - 缺省或 `false`：走原生媒体播放器。
   *
   * 是否启用 HLS 仅依据该字段判定，不按 MIME 类型或扩展名自动推断。
   *
   * @see https://videojs.org/docs/framework/html/reference/components/hls-video#attributes
   */
  hls?:
    | boolean
    | {
        /** 流媒体类型：`on-demand` 点播、`live` 直播、`unknown` 未知；缺省时由播放器使用默认类型 */
        streamType?: "on-demand" | "live" | "unknown";
      };
  /** 视频字幕（单条或多条） */
  subtitles?: VideoSubtitleTrack | VideoSubtitleTrack[];
};

/** DXF 图纸来源：在 `dxf-viewer` 加载参数（资源地址、字体列表、Worker 工厂）基础上附加文件编码。 */
export type DxfViewerSource = Omit<DxfViewerLoadParams, "progressCbk"> & {
  /** 图纸文件编码；缺省时按 `utf-8` 解析 */
  fileEncoding?: string;
};

/** DWG 图纸来源：携带二进制文件本体，可附加 DXF 透传配置与标题。 */
export type DwgViewerSource = Omit<DxfViewerSource, "url"> &
  Omit<ImageViewerSource, "url"> &
  BinarySource;

/** 图片来源：在资源地址基础上附加标题。 */
export type ImageViewerSource = UrlSource & {
  /** 图片标题 */
  title?: string;
};

/** 360° 全景图来源：全景图数据及标题、描述、下载等展示信息；适配器由组件属性单独传入。 */
export type SphereImageViewerSource = {
  /** 全景图数据：字符串为图片地址，对象为对应适配器的全景数据，结构随所选适配器而定 */
  panorama: string | Record<string, unknown>;
  /**
   * 图片标题
   *
   * @see https://photo-sphere-viewer.js.org/guide/config.html#caption
   */
  caption?: string;
  /**
   * 全景图描述
   *
   * @see https://photo-sphere-viewer.js.org/guide/config.html#description
   */
  description?: string;
  /**
   * 下载文件名
   *
   * @see https://photo-sphere-viewer.js.org/guide/config.html#downloadname
   */
  downloadName?: string;
  /**
   * 下载地址；缺省时仅当全景图地址为字符串时兜底，全景图为对象数据时不兜底
   *
   * @see https://photo-sphere-viewer.js.org/guide/config.html#downloadurl
   */
  downloadUrl?: string;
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

/** PDF 文档来源：在二进制来源（`source` 字段）基础上附加 MIME 类型、扩展名、文档标识 `key`、标题，以及请求头、凭证与打开密码。其中 `key` / `title` 仅 OnlyOffice 模式生效，`httpHeaders` / `withCredentials` / `password` 仅 pdfjs 模式生效。 */
export type PdfViewerSource = BinarySource & {
  /** 文件扩展名；前导点可有可无、大小写不敏感。传入后用于校验文件类型是否被支持；未传时从地址 / 文件名解析，解析不到时按 PDF 处理 */
  extension?: string;
  /** 文件 MIME 类型；类型判定优先级高于 `extension`。传入后用于校验文件类型是否被支持；未传时按地址 / 文件名解析，解析不到时按 PDF 处理 */
  mimeType?: string;
  /** 文档唯一标识，缺失时由组件自动生成；仅 OnlyOffice 模式生效（作为文档 `key`） */
  key?: string;
  /** 文档标题，展示在预览区；缺省时不展示标题，仅 OnlyOffice 模式生效 */
  title?: string;
  /** 请求 PDF 地址时附加的 HTTP 请求头；仅 pdfjs 模式、且地址来源生效 */
  httpHeaders?: Record<string, unknown> | undefined;
  /** 跨域请求是否携带凭证（Cookie / 认证信息），缺省按浏览器默认行为；仅 pdfjs 模式、且地址来源生效 */
  withCredentials?: boolean;
  /** 加密 PDF 的打开密码；仅 pdfjs 模式生效 */
  password?: string;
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

/** 压缩包来源描述对象：在二进制来源（`source` 字段）基础上附加 MIME 类型与加密密码。 */
export type CompressionViewerSource = BinarySource & {
  /** 文件 MIME 类型；非空时直接采用并跳过响应头与二进制内容推断，缺省时按响应头（地址）或二进制内容（`Blob` / `ArrayBuffer`）嗅探 */
  mimeType?: string;
  /**
   * 加密压缩包的解压密码；缺省时遇到加密包会触发 `password-required` 事件。
   *
   * @remarks 受 libarchive.js wasm 能力限制，加密 7z（AES-7z）的解密/解压可能失败
   */
  password?: string;
};

/** 纯文本内容来源：在文本来源基础上附加代码语言。 */
export type TextViewerSource = TextSource & {
  /**
   * 代码在 `highlight.js` 中的语言
   *
   * @see https://highlightjs.readthedocs.io/en/latest/supported-languages.html
   */
  language?: string;
  /** 文件扩展名（不含前导点）；未显式指定 `language` 且开启自动检测时，按该扩展名推断代码语言；缺省时从 `source` 地址解析 */
  extension?: string;
};

/** CSV 内容来源：在文本来源基础上附加列分隔符与表头规则。 */
export type CsvViewerSource = TextSource & {
  /** 列分隔符，缺省 `","`；制表符分隔的 TSV 传 `"\t"` */
  separator?: string;
  /** 首行是否作为表头，缺省 `false`（列名按"第 N 列"生成）；为 `true` 时首行作为表头并从数据行中剔除 */
  hasHeader?: boolean;
};

/** 压缩包树形节点：在 naive-ui `TreeOption` 上附加文件及其类型信息。 */
export type CompressionArchiveTreeOption = TreeOption & {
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

/** XML 树节点：在 naive-ui `TreeOption` 上附加 XML 节点的标签、属性、内容与类型信息。 */
export type XmlTreeOption = TreeOption & {
  /** 标签名；文本、注释节点无标签名，为 `undefined` */
  tagName?: string;
  /** 属性名值对，每项为 `[属性名, 属性值]` */
  attrs: [string, string][];
  /** 节点文字内容：文本/注释内容，或合并进标签的内部文本 */
  content?: string;
  /** 子节点列表 */
  children: XmlTreeOption[];
  /** 节点类型：`open` 开标签、`closed` 闭标签、`self-closed` 自闭合标签、`content` 纯文本、`comment` XML 注释 */
  type: "open" | "closed" | "self-closed" | "content" | "comment";
};

/** JSON 树节点：在 naive-ui `TreeOption` 上附加 JSON 节点的键名、取值、数组下标、子节点列表与类型信息。 */
export type JsonTreeOption = TreeOption & {
  /** 对象属性名；数组元素节点无属性名，为 `undefined` */
  keyName?: string;
  /** 节点对应的原始 JSON 值；容器（对象 / 数组）起止节点可能不携带值 */
  value?: unknown;
  /** 在父级数组中的下标；对象属性节点无下标，为 `undefined` */
  index?: number;
  /** 子节点列表 */
  children: JsonTreeOption[];
  /** 节点类型：`object-start` / `object-end` 对象起止、`array-start` / `array-end` 数组起止、`string` / `number` / `boolean` / `null` 原始值 */
  type:
    | "object-start"
    | "object-end"
    | "array-start"
    | "array-end"
    | "string"
    | "number"
    | "boolean"
    | "null";
};

/**
 * 自定义文本内容加载器：根据来源与文件编码读取并返回文本，可异步。
 *
 * 返回本次读取到的文本；对应的来源由 `onReady` 第二参回传，不在返回值中携带。
 *
 * @template T 来源类型
 * @param source 待读取的来源：`Blob`、`ArrayBuffer`、资源地址（`string`）或 `{ source }` 对象
 * @param fileEncoding 文件编码（由调用层兜底为 UTF-8）
 * @param reportProgress 进度回调：`processedSize` 为已读取字节数，`totalSize` 为总字节数（未知为 `NaN`），分块读取时上报
 * @param signal 本次加载的中断信号；换代际 / 卸载 / 主动 abort 时触发，加载器应据此取消在途读取
 */
export type TextContentLoader<
  T extends TextSource | Blob | string | ArrayBuffer,
> = (
  source: T | Blob | string | ArrayBuffer,
  fileEncoding: string,
  reportProgress: ProgressCallback,
  signal?: AbortSignal,
) => string | Promise<string>;

/**
 * 自定义二进制内容加载器：根据来源读取并返回字节缓冲，可异步。
 *
 * 返回本次读取到的字节缓冲；对应的来源由 `onReady` 第二参回传，不在返回值中携带。
 *
 * @template T 来源类型
 * @param source 待读取的来源：`Blob`、`ArrayBuffer`、资源地址（`string`）或 `{ source }` 对象
 * @param reportProgress 进度回调：`processedSize` 为已读取字节数，`totalSize` 为总字节数（未知为 `NaN`），分块读取时上报
 * @param signal 本次加载的中断信号；换代际 / 卸载 / 主动 abort 时触发，加载器应据此取消在途读取
 */
export type BinaryContentLoader<
  T extends BinarySource | Blob | string | ArrayBuffer,
> = (
  source: T | Blob | string | ArrayBuffer,
  reportProgress: ProgressCallback,
  signal: AbortSignal,
) => ArrayBuffer | Promise<ArrayBuffer>;

/**
 * 自定义行批处理器：读取来源并通过 `onBatch` 按批推送行内容，可异步。
 *
 * 处理器内部自行完成解码与切分；应监听 `signal`，在换代际、卸载或主动 abort 时取消在途读取并释放资源。
 *
 * @template T 来源类型
 * @param source 待读取的来源：`Blob`、`ArrayBuffer`、资源地址（`string`）或 `{ source }` 对象
 * @param options 读取配置项
 * @param options.fileEncoding 文件编码（由调用层兜底为 UTF-8）
 * @param options.batchSize 每批行数阈值（不大于 `1` 时每行单独成批）
 * @param options.respectQuotes 是否识别双引号包裹，引号内换行不作为行分隔
 * @param onBatch 批次回调：每读到一批行触发一次，入参依次为本批行内容、本批首行行号、累计已读行数
 * @param reportProgress 进度回调：`processedSize` 为已读取字节数，`totalSize` 为总字节数（未知为 `NaN`）
 * @param signal 本次加载的中断信号；换代际 / 卸载 / 主动 abort 时触发，处理器应据此取消在途读取
 */
export type TextLinesProcessor<
  T extends TextSource | Blob | string | ArrayBuffer,
> = (
  source: T | Blob | string | ArrayBuffer,
  options: {
    fileEncoding: string;
    batchSize: number;
    respectQuotes: boolean;
  },
  onBatch: (
    /** 本批行内容（不含换行符，空行同样计入） */
    lines: string[],
    /** 本批首行的行号（从 `0` 开始） */
    startLineIndex: number,
    /** 截至本批累计已读行数；最后一批即真实总行数 */
    totalLines: number,
  ) => void,
  reportProgress: ProgressCallback,

  signal?: AbortSignal,
) => void | Promise<void>;

/**
 * 下载/读取进度回调。
 *
 * @param processedSize 已处理字节数
 * @param totalSize 总字节数；未知为 `NaN`
 */
export type ProgressCallback = (
  processedSize: number,
  totalSize: number,
) => void;

/**
 * 预览装配阶段解析出的文件信息：由 `FilePreview` 读取来源后生成，
 * 供模块类型匹配、事件回调与各 ViewerSource 组装使用。
 *
 * 继承 `FileItem` 中的媒体、全景、压缩包、DXF、纯文本、封面与标识等配置。
 */
export type FilePreviewInfo = Pick<
  FileItem,
  "cover" | "id" | "media" | "sphere" | "compression" | "dxf" | "text" | "csv"
> & {
  /** 当前可访问的资源地址；嗅探阶段可能由原始地址转换为 Object URL */
  url: string;
  /** 原始 `Blob`/`File`，或嗅探下载得到的二进制内容；缺省表示来源为地址 */
  blob?: Blob;
  /** 未转换前的原始资源地址，仅字符串来源保留 */
  originalUrl?: string;
  /** 文件 MIME 类型 */
  mimeType?: string;
  /** 文件扩展名（小写、不含前导点） */
  extension?: string;
  /** 文本类文件编码（如 `utf-8`、`gbk`） */
  fileEncoding?: string;
  /** 预览区展示标题 */
  title?: string;
  /** 文件大小（字节）；未知为 `undefined` */
  size?: number;
  /** 原始文件名（含扩展名） */
  originalName?: string;
};

/**
 * 文件分类：由 MIME 类型与扩展名匹配内置清单后得出，用于选择对应的预览器。
 *
 * - `"XMind"`：XMind 思维导图；`"DWG"`：AutoCAD DWG 图纸；`"DXF"`：DXF 图纸；
 *   `"Model"`：3D 模型；`"Video"`：视频；`"Audio"`：音频；`"Image"`：普通图片；
 *   `"Sphere Image"`：360° 全景图；`"PDF"`：PDF 文档；`"Markdown"`：Markdown 文档；
 *   `"JSON"`：JSON 数据；`"XML"`：XML 数据；`"Office"`：Office 文档；
 *   `"Compression"`：压缩包；`"Text"`：纯文本；`"Unknown"`：无法识别的类型。
 */
export type FileCategory =
  | "XMind"
  | "DWG"
  | "DXF"
  | "Model"
  | "Video"
  | "Audio"
  | "Image"
  | "PDF"
  | "Markdown"
  | "JSON"
  | "XML"
  | "Office"
  | "Compression"
  | "Text"
  | "Sphere Image"
  | "CSV"
  | "Unknown";
