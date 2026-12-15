import type { LayerInfo } from "dxf-viewer";
import type { HotSpot, ShadowQuality } from "@babylonjs/viewer";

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
 * 列表数据源。
 *
 * 支持四种形式：
 * - 直接数组；
 * - 返回数组的 `Promise`；
 * - 同步返回数组的函数；
 * - 异步返回数组的函数。
 *
 * @template T 列表项类型
 */
export type Data<T> = T[] | Promise<T[]> | (() => T[]) | (() => Promise<T[]>);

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
       * 标签类型，取值同 naive-ui `<n-tag>` 的 `type` 属性。
       *
       * @see https://www.naiveui.com/zh-CN/components/tag#Tag-Props
       */
      type?: "default" | "primary" | "info" | "success" | "warning" | "error";
    }
  | string;

/**
 * 文件列表项 / 预览项的数据结构。
 */
export type FileItem = {
  /** 文件来源：`URL`或 `Blob` */
  source: FileSource;
  /** 文件 `MIME 类型`，用于判断预览分支；缺省时可由文件名或二进制识别 */
  mimeType?: string;
  /** 文本类文件的编码（如 `utf-8`、`gbk`），缺省时按 `UTF-8` 处理 */
  encoding?: string;
  /** 唯一标识，用于列表去重、组件 key 及预览文档 key 生成 */
  id?: string;
  /** 优先展示的标题；缺省时回退到文件名 */
  title?: string;
  /** 文件名（含扩展名）；主要用于下载时设置文件名，标题缺失时回退作为展示标题 */
  name?: string;
  /** 类型标签 */
  type?: FileType;
  /** 封面图地址 */
  cover?: string;
  /** 文件大小（字节）；`source` 为 `Blob` 时直接取 `Blob.size`，字符串来源时使用该字段 */
  size?: number;
  /** 标签集合 */
  tags?: string[] | FileTag[];
  /** 附加描述信息（名值对），展示在卡片描述区 */
  descriptions?: { name: string; value: string }[];
};

/** 带 `MIME 类型`的资源地址，用于音频、图片、视频等预览。 */
export type UrlWithMimeType = {
  /** 资源地址 */
  url: string;
  /** 文件 `MIME 类型` */
  mimeType: string;
};

/** 带文件编码的资源地址，用于`文本`、`Markdown`、`JSON`、`DXF` 等内容预览。 */
export type UrlWithFileEncoding = {
  /** 资源地址 */
  url: string;
  /** 文本文件编码 */
  fileEncoding?: string;
};

/** `Office` 文档预览地址，在 `MIME 类型`基础上附加文档标识 `key`。 */
export type OfficeUrl = UrlWithMimeType & {
  /** 文档唯一标识，缺失时由组件自动生成 */
  key?: string;
};

/** `PDF` 预览地址，附加可选文档标识 `key`。 */
export type PdfUrl = {
  /** 资源地址 */
  url: string;
  /** 文档唯一标识，缺失时由组件自动生成 */
  key?: string;
};

/** 3D 模型预览地址，附加可选 `MIME 类型`与`扩展名`。 */
export type ModelUrl = {
  /** 模型地址 */
  url: string;
  /** 模型 `MIME 类型`；仅用于有专属 MIME 的模型格式；对于无专属 MIME 的格式，传此值无效，扩展名需通过 `extension` 提供 */
  mimeType?: string;
  /** 模型文件扩展名；前导点可有可无，大小写不敏感 */
  extension?: string;
};
