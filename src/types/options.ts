import type {
  AudioViewerSource,
  DataSource,
  FileItem,
  FileType,
  VideoViewerSource,
  ImageViewerSource,
  OfficeViewerSource,
  PdfViewerSource,
  ModelViewerSource,
  CompressionViewerSource,
  TextSource,
  TextContentLoader,
  DxfViewerSource,
  ProgressCallback,
  FilePreviewInfo,
  SphereImageViewerSource,
  DwgViewerSource,
  BinaryContentLoader,
  XmlTreeOption,
  CompressionArchiveTreeOption,
  CsvViewerSource,
  TextLinesProcessor,
  JsonTreeOption,
  CodeViewerSource,
} from "@/types/common.ts";
import type { DxfViewerOptions } from "dxf-viewer";
import type Viewer from "viewerjs";
import type { MdPreviewProps } from "md-editor-v3";
import type { Component, VNodeChild } from "vue";
import type { Lang, Region } from "@onlyoffice/doceditor-types";
import type { ArchiveOptions } from "libarchive.js";
import type {
  AdapterConstructor,
  ViewerConfig,
} from "@photo-sphere-viewer/core";
import type { HotSpot, ShadowQuality } from "@babylonjs/viewer";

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
  /** 重置视图模式：`auto`、`reframe`，或一组重置标识，默认值 `auto` */
  resetMode?:
    | "auto"
    | "reframe"
    | [
        (
          | "source"
          | "environment"
          | "camera"
          | "animation"
          | "post-processing"
          | "material-variant"
          | "shadow"
        ),
        ...flags: (
          | "source"
          | "environment"
          | "camera"
          | "animation"
          | "post-processing"
          | "material-variant"
          | "shadow"
        )[],
      ];
};

/**
 * `pdfjs-viewer-element` 元素的原生属性，对应 PdfViewer 的 `pdfjsViewerAttributes` 属性。
 *
 * @see https://missing-elements.github.io/pdfjs-viewer/#attributes
 */
export type PdfjsViewerAttributes = {
  /** 显示的页码，默认 `undefined`（不指定，沿用阅读器当前页） */
  page?: number;
  /** 缩放级别：`auto`、`page-fit`、`page-width`、`page-actual`，或百分比数值（如 `200` 表示 200%），默认 `undefined` */
  zoom?: "auto" | "page-fit" | "page-width" | "page-actual" | number;
  /** 侧边栏模式：`none` 关闭、`thumbs` 缩略图、`bookmarks` 书签、`attachments` 附件、`layers` 图层，默认 `none` */
  pageMode?: "none" | "thumbs" | "bookmarks" | "attachments" | "layers";
  /** 需要搜索并高亮的文本，默认 `undefined` */
  search?: string;
  /** 是否将 `search` 作为整段短语匹配（`true`），而非按分词逐词匹配，默认 `undefined`（按分词匹配） */
  phrase?: boolean;
  /** 界面配色主题：`AUTOMATIC` 跟随系统配色，`LIGTH` / `DARK` 强制浅色 / 深色，默认 `AUTOMATIC` */
  viewerCssTheme?: "AUTOMATIC" | "LIGTH" | "DARK";
  /** 界面语言代码（如 `de`、`ja`、`pt-BR`、`zh-CN`），取值须在 PDF.js 语言列表内，不在列表内则被忽略，未设置时回退英文 */
  locale?: string;
  /** 语言包文件 URL，含 `{locale}` 占位符（替换为语言目录名，如 `pt-BR`），用于自托管语言包；查看器构建及 `locale` 变更时读取 */
  localeSrcTemplate?: string;
  /** 内部 `iframe` 的无障碍名称，用于描述文档，默认 `PDF viewer window` */
  iframeTitle?: string;
  /** 包内 `dist` 运行时文件与 PDF.js 数据文件夹的基础 URL；打包器未自动产出文件、需走 CDN 或自托管时配置，默认 `pdfjs-viewer-element.js` 所在目录 */
  assetsBase?: string;
  /** PDF.js worker 模块 URL，须与打包的 PDF.js 版本一致，默认随包内置 `pdf.worker.min.mjs` */
  workerSrc?: string;
  /** PDF.js 渲染 worker 模块 URL，仅在启用 worker 渲染时使用，须与打包的 PDF.js 版本一致，默认随包内置 `pdf.renderer.min.mjs` */
  rendererSrc?: string;
  /** PDF.js 核心库模块 URL，默认随包内置 `pdf.mjs` */
  pdfjsLibSrc?: string;
  /** PDF.js 查看器模块 URL，默认随包内置 `viewer.mjs` */
  viewerSrc?: string;
  /** PDF.js 查看器样式表 URL，默认随包内置 `viewer.css` */
  viewerCssSrc?: string;
  /** Paper & Ink 主题样式表 URL，默认随包内置 `paper-and-ink.css` */
  themeCssSrc?: string;
  /** CMap 文件夹地址，部分中文（CJK）文本需要，默认 `viewer.mjs` 旁的 `cmaps/` */
  cMapUrl?: string;
  /** 标准字体文件夹地址，用于使用未嵌入基础字体的 PDF，默认 `viewer.mjs` 旁的 `standard_fonts/` */
  standardFontDataUrl?: string;
  /** WASM 文件夹地址，含 JPEG 2000 / JBIG2 图像解码器及脚本沙箱运行引擎，默认 `viewer.mjs` 旁的 `wasm/` */
  wasmUrl?: string;
  /** ICC 色彩配置文件夹地址，默认 `viewer.mjs` 旁的 `iccs/` */
  iccUrl?: string;
  /** 批注图标文件夹（`annotation-*.svg`），默认 `viewer.mjs` 旁的 `images/` */
  imageResourcesUrl?: string;
  /** 脚本沙箱模块，运行 PDF 内 JavaScript（如表单计算），默认 `pdf.mjs` 旁的 `pdf.sandbox.mjs` */
  sandboxBundleUrl?: string;
};

/**
 * 音频预览配置，对应 `AudioViewer` 组件的属性。
 */
export type AudioViewerProps = {
  /** 文件来源：地址字符串或音频来源对象 */
  source: AudioViewerSource | string;
  /** 是否显示封面，默认 `true` */
  showCover?: boolean;
  /** 是否显示标题，默认 `true` */
  showTitle?: boolean;
  /** 封面尺寸（正方形边长，单位 px），默认值 `180` */
  coverSize?: number;
  /** 封面图片填充方式，默认值 `"cover"` */
  coverObjectFit?: "fill" | "contain" | "cover" | "none" | "scale-down";
  /** 封面加载失败时的兜底图片地址，默认无兜底图 */
  coverFallbackSrc?: string;
  /**
   * 封面无图或兜底时展示的图标组件，默认 `ionicons5` 的 `MusicalNote`
   *
   * @see https://xicons.org/#/
   */
  coverFallbackIcon?: Component;
  /** 封面加载中的占位图标组件，默认 `ionicons5` 的 `MusicalNote`
   *
   * @see https://xicons.org/#/
   */
  coverPlaceholderIcon?: Component;
  /** 播放器界面语言（{@link https://r12a.github.io/app-subtags/ BCP 47} 语言标签），默认值 `"zh"` */
  lang?: string;
  /* 下列为 HTML `<audio>` 标签原生属性，透传给原生 `<audio>` 元素 */
  /** 原生属性：浏览器预加载策略，默认值 `"metadata"` */
  preload?: "metadata" | "auto" | "none";
  /** 原生属性：是否自动播放，默认 `false` */
  autoplay?: boolean;
  /** 原生属性：是否循环播放，默认 `false` */
  loop?: boolean;
  /** 原生属性：是否静音，默认 `false` */
  muted?: boolean;
  /** 原生属性：跨域请求方式，默认 `"anonymous"` */
  crossorigin?: "anonymous" | "use-credentials" | "";
};

/**
 * DXF 图纸预览配置，对应 `DxfViewer` 组件的属性。
 */
export type DxfViewerProps = {
  /** 文件来源：地址字符串或携带文件编码、字体列表与 Worker 工厂的来源对象 */
  source: DxfViewerSource | string;
  /** 是否显示加载进度条，默认 `true` */
  showProgressBar?: boolean;
  /** 是否显示图层列表面板，默认 `true` */
  showLayerList?: boolean;
  /** 图层列表默认是否勾选全部图层，默认 `false` */
  showAllLayers?: boolean;
  /** 图层列表宽度（px 或合法 CSS 长度），默认值 `300` */
  layerListWidth?: number | string;
  /** 进度条高度（单位 px），默认未设置 */
  progressBarHeight?: number;
  /**
   * 透传给 `dxf-viewer` 的选项（剔除 `fileEncoding`）。
   *
   * 缺省使用内置默认配置 {@link DEFAULT_DXF_VIEWER_OPTIONS}，并叠加 `clearColor` 的兜底默认值。内置默认：
   * - `autoResize`：自适应尺寸，`true`；
   * - `colorCorrection`：色彩校正，`true`；
   * - `sceneOptions.wireframeMesh`：线框网格，`true`。
   *
   * `clearColor`：背景色，不在默认配置内；未显式传入时，`three` 加载完成后默认为白色（`THREE.Color("#fff")`），`three` 未导入则不设置。
   *
   * @see https://github.com/vagran/dxf-viewer/blob/master/docs/api.md#DxfViewer.DefaultOptions
   */
  viewerOptions?: Omit<DxfViewerOptions, "fileEncoding">;
};

/**
 * DWG 预览配置，对应 `DwgViewer` 组件的属性。
 */
export type DwgViewerProps = {
  /** 文件来源：DWG 的 `Blob`、`ArrayBuffer`、资源地址字符串或来源对象 */
  source: DwgViewerSource | Blob | string | ArrayBuffer;
  /** 预览方式：`"dxf"` 转换为 DXF 后预览；`"image"` 转为 SVG 后预览，默认 `"dxf"` */
  mode?: "dxf" | "image";
  /** 是否在预览区显示加载遮罩，默认 `true` */
  showLoading?: boolean;
  /** 加载指示器尺寸，可选 `"small"`、`"medium"`、`"large"` 或像素数值，默认 `"large"` */
  loadingSize?: "small" | "medium" | "large" | number;
  /**
   * 自定义内容加载器：根据来源读取并返回二进制内容（`ArrayBuffer`），可异步；
   * 返回值作为 DWG 转换输入。默认 `undefined`（使用内置加载逻辑）。
   */
  contentLoader?: BinaryContentLoader<DwgViewerSource>;
  /**
   * 透传给内嵌 DXF 预览器的属性（剔除受控 `source` 与进度条配置）。
   */
  dxfViewerOptions?: Omit<DxfViewerProps, "source" | "showProgressBar">;
  /**
   * 透传给内嵌图片预览器（SVG 预览）的属性（剔除受控 `source`）。
   */
  imageViewerOptions?: Omit<ImageViewerProps, "source">;
};

/**
 * 图片预览配置，对应 `ImageViewer` 组件的属性。
 */
export type ImageViewerProps = {
  /** 文件来源：地址字符串或图片来源对象 */
  source: ImageViewerSource | string;
  /** 是否显示标题，默认 `true` */
  showTitle?: boolean;
  /**
   * 透传给 `viewerjs` 的选项（剔除 `inline`、`navbar`、`button` 等由组件单独控制的配置）；
   * 缺省时默认 { toolbar: {@link DEFAULT_VIEWER_JS_TOOLBAR} }（内置工具栏按钮开关配置）；
   *
   * @see https://github.com/fengyuanchen/viewerjs#options
   */
  viewerOptions?: Omit<Viewer.Options, "inline" | "navbar" | "button">;
};

/**
 * 全景图片预览配置，对应 `SphereImageViewer` 组件的属性。
 */
export type SphereImageViewerProps = {
  /**
   * 全景图来源：可为图片地址字符串、全景图来源对象或直接作为适配器全景数据的裸对象（结构随所选适配器而定）
   */
  source: SphereImageViewerSource | string | Record<string, unknown>;
  /**
   * 自定义适配器
   *
   * @see https://photo-sphere-viewer.js.org/guide/adapters/
   */
  adapter?: AdapterConstructor | [AdapterConstructor, never];
  /**
   * 透传给 `@photo-sphere-viewer` 的选项（剔除 `container`、`panorama`、`caption`、`adapter`、`description`、`downloadName`、`downloadUrl` 等由组件单独控制的配置）；
   * 缺省时默认 `{ lang: {@link PHOTO_SPHERE_VIEWER_LANG_CN} }`；
   *
   * @see https://photo-sphere-viewer.js.org/guide/config.html
   */
  viewerOptions?: Omit<
    ViewerConfig,
    | "container"
    | "panorama"
    | "caption"
    | "adapter"
    | "description"
    | "downloadName"
    | "downloadUrl"
  >;
};

/**
 * JSON 预览配置，对应 `JsonViewer` 组件的属性。
 */
export type JsonViewerProps = {
  /** 文件来源：本地 `Blob`、`ArrayBuffer`、资源地址字符串，或文本来源对象（`source` 为本地 `Blob`、`ArrayBuffer` 或资源地址，可附带 `fileEncoding` 编码） */
  source: TextSource | string | Blob | ArrayBuffer;
  /** 是否在预览区显示加载遮罩，默认 `true` */
  showLoading?: boolean;
  /** 加载指示器尺寸，可选 `"small"`、`"medium"`、`"large"` 或像素数值，默认 `"large"` */
  loadingSize?: "small" | "medium" | "large" | number;
  /**
   * 自定义内容加载器：根据来源与文件编码读取并返回 `JSON` 文本，可异步；
   * 返回值作为展示内容。默认 `undefined`（使用内置加载逻辑）。
   */
  contentLoader?: TextContentLoader<TextSource>;
  /** 括号、方括号与逗号等分隔符号颜色，默认 `rgb(118, 124, 130)` */
  symbolColor?: string;
  /** 键名颜色，默认 `#111111` */
  keyColor?: string;
  /** 数字值颜色，默认 `#4098fc` */
  numberValueColor?: string;
  /** 字符串值颜色，默认 `#42b983` */
  stringValueColor?: string;
  /** 布尔值（`true` / `false`）颜色，默认 `#fc1e70` */
  booleanValueColor?: string;
  /** `null` 值颜色，默认 `#e08331` */
  nullValueColor?: string;
  /** 是否将空对象 / 空数组及仅含原始值的简单数组合并进父节点一行展示，默认 `true`；为 `false` 时逐项展开为子节点 */
  mergeText?: boolean;
  /** 是否启用树节点虚拟滚动，默认 `false`；开启后需通过 CSS 为组件设置固定容器高度，否则虚拟列表无法正确计算可视区 */
  virtualScroll?: boolean;
  /** 是否默认展开全部树节点，默认 `true` */
  defaultExpandAll?: boolean;
  /** 是否启用手风琴模式（同一时间仅展开一个同级节点），默认 `false` */
  accordion?: boolean;
  /** 是否展示树节点之间的连接线，默认 `false` */
  showLine?: boolean;
  /**
   * 树节点层级缩进宽度（单位 px），缺省时沿用 `n-tree` 默认值 `24`。
   * 透传给树（`n-tree`）的 `indent` 属性。
   *
   * @see https://www.naiveui.com/zh-CN/components/tree#Tree-Props
   */
  indent?: number;
  /**
   * 自定义树节点的渲染函数；传入后替换内置按类型渲染，返回该节点在树中展示的内容。缺省使用内置节点渲染。
   *
   * @param node 当前 JSON 树节点
   */
  renderLabel?: (node: JsonTreeOption) => VNodeChild;
  /** 是否省略截断字符串、数字及合并展示的简单数组值，默认 `true`；为 `true` 且非虚拟滚动时，超出 `maxValueWidth` 宽度显示省略号 */
  ellipsis?: boolean;
  /** 数组元素是否在键名位置显示索引序号，默认 `true` */
  showArrayIndex?: boolean;
  /** 字符串值是否包裹双引号展示，默认 `true` */
  showDoubleQuotes?: boolean;
  /** 文本值最大宽度（单位 px），默认 `240`；仅在非虚拟滚动下作为省略组件最大宽度，超出该宽度显示省略号 */
  maxValueWidth?: number;
  /** 是否显示复制按钮（将当前预览文本复制到剪贴板），默认 `true` */
  showCopy?: boolean;
  /** 复制按钮图标组件，默认 `CopyOutline`（`@vicons/ionicons5`） */
  copyIcon?: Component;
  /** 复制成功后的回调；传入后替代内置“复制成功”消息提示，缺省时弹出内置成功提示 */
  onCopySuccess?: () => void;
  /** 复制按钮距容器顶部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，默认 `16` */
  copyButtonTop?: string | number;
  /** 复制按钮距容器底部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，缺省 `undefined` */
  copyButtonBottom?: string | number;
  /** 复制按钮距容器左侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，缺省 `undefined` */
  copyButtonLeft?: string | number;
  /** 复制按钮距容器右侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，默认 `16` */
  copyButtonRight?: string | number;
};

/**
 * XML 预览配置，对应 `XmlViewer` 组件的属性。
 */
export type XmlViewerProps = {
  /** 文件来源：本地 `Blob`、`ArrayBuffer`、资源地址字符串，或文本来源对象（`source` 为本地 `Blob`、`ArrayBuffer` 或资源地址，可附带 `fileEncoding` 编码） */
  source: TextSource | string | Blob | ArrayBuffer;
  /** 是否在预览区显示加载遮罩，默认 `true` */
  showLoading?: boolean;
  /** 加载指示器尺寸，可选 `"small"`、`"medium"`、`"large"` 或像素数值，默认 `"large"` */
  loadingSize?: "small" | "medium" | "large" | number;
  /**
   * 自定义内容加载器：根据来源与文件编码读取并返回 `XML` 文本，可异步；
   * 返回值作为展示内容。默认 `undefined`（使用内置加载逻辑）。
   */
  contentLoader?: TextContentLoader<TextSource>;
  /** 注释节点的文字颜色，默认 `#6a737d` */
  commentColor?: string;
  /** 标签名颜色（开标签、闭标签与自闭合标签），默认 `rgb(207, 42, 42)` */
  tagNameColor?: string;
  /** 标签内文本内容的颜色，默认 `#000` */
  tagContentColor?: string;
  /** 属性名颜色，默认 `rgb(61, 133, 35)` */
  attributeNameColor?: string;
  /** 属性值颜色，默认 `rgb(42, 83, 207)` */
  attributeValueColor?: string;
  /** 是否将元素内的文本节点合并进标签节点内容展示；为 `false` 时文本作为独立子节点展示，默认 `true` */
  mergeText?: boolean;
  /** 是否在树中展示 XML 注释节点，默认 `true` */
  includeComments?: boolean;
  /** 是否启用树节点虚拟滚动，默认 `false`；开启后需通过 CSS 为组件设置固定容器高度，否则虚拟列表无法正确计算可视区 */
  virtualScroll?: boolean;
  /** 是否默认展开全部树节点，默认 `true` */
  defaultExpandAll?: boolean;
  /** 是否启用手风琴模式（同一时间仅展开一个同级节点），默认 `false` */
  accordion?: boolean;
  /** 是否展示树节点之间的连接线，默认 `false` */
  showLine?: boolean;
  /**
   * 树节点层级缩进宽度（单位 px），缺省时沿用 `n-tree` 默认值 `24`。
   * 透传给树（`n-tree`）的 `indent` 属性。
   *
   * @see https://www.naiveui.com/zh-CN/components/tree#Tree-Props
   */
  indent?: number;
  /**
   * 自定义树节点的渲染函数；传入后替换内置按类型渲染，返回该节点在树中展示的内容。缺省使用内置节点渲染。
   *
   * @param node 当前 XML 树节点
   */
  renderLabel?: (node: XmlTreeOption) => VNodeChild;
  /**
   * 是否省略截断标签文本内容；为 `true`（或开启 `virtualScroll`）时用省略组件渲染，超出 `maxContentWidth` 宽度显示省略号，默认 `true`。
   */
  ellipsis?: boolean;
  /**
   * 标签文本内容最大宽度（单位 px），默认 `240`；仅未开启虚拟滚动时生效，开启虚拟滚动后宽度由虚拟列表布局控制。
   */
  maxContentWidth?: number;
  /** 是否显示复制按钮（将当前预览文本复制到剪贴板），默认 `true` */
  showCopy?: boolean;
  /** 复制按钮图标组件，默认 `CopyOutline`（`@vicons/ionicons5`） */
  copyIcon?: Component;
  /** 复制成功后的回调；传入后替代内置“复制成功”消息提示，缺省时弹出内置成功提示 */
  onCopySuccess?: () => void;
  /** 复制按钮距容器顶部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，默认 `16` */
  copyButtonTop?: string | number;
  /** 复制按钮距容器底部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，缺省 `undefined` */
  copyButtonBottom?: string | number;
  /** 复制按钮距容器左侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，缺省 `undefined` */
  copyButtonLeft?: string | number;
  /** 复制按钮距容器右侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，默认 `16` */
  copyButtonRight?: string | number;
};

/**
 * Markdown 预览配置，对应 `MarkdownViewer` 组件的属性。
 */
export type MarkdownViewerProps = {
  /** 文件来源：本地 `Blob`、`ArrayBuffer`、资源地址字符串，或文本来源对象（`source` 为本地 `Blob`、`ArrayBuffer` 或资源地址，可附带 `fileEncoding` 编码） */
  source: TextSource | string | Blob | ArrayBuffer;
  /** 是否在预览区显示加载遮罩，默认 `true` */
  showLoading?: boolean;
  /** 加载指示器尺寸，可选 `"small"`、`"medium"`、`"large"` 或像素数值，默认 `"large"` */
  loadingSize?: "small" | "medium" | "large" | number;
  /** 是否展示文章目录，默认 `true` */
  showCatalog?: boolean;
  /** 目录宽度（px 或合法 CSS 长度），默认值 `350` */
  catalogWidth?: number | string;
  /**
   * 透传给 `md-editor-v3` 预览组件的属性。
   *
   * 组件内部固定绑定正文 `modelValue`，并剔除编辑交互、工具条、图片上传等相关属性；
   * 类型层另排除 `id`、`editorId`。默认 `undefined`（不额外透传，使用 md-editor-v3 自身默认）。
   *
   * @see https://imzbf.github.io/md-editor-v3/zh-CN/api#%F0%9F%94%96%20MdPreview%20Props
   */
  viewerProps?: Partial<Omit<MdPreviewProps, "id" | "modelValue" | "editorId">>;
  /**
   * 自定义内容加载器：根据来源与文件编码读取并返回 `Markdown` 文本，可异步；
   * 返回值作为展示内容。默认 `undefined`（使用内置加载逻辑）。
   */
  contentLoader?: TextContentLoader<TextSource>;
};

/**
 * 代码预览配置，对应 `CodeViewer` 组件的属性。
 */
export type CodeViewerProps = {
  /** 文件来源：本地 `Blob`、`ArrayBuffer`、资源地址字符串，或纯文本来源对象（在 `TextSource` 基础上可附带 `language` 代码语言） */
  source: CodeViewerSource | string | Blob | ArrayBuffer;
  /** 是否显示加载进度条，默认 `true` */
  showProgressBar?: boolean;
  /** 进度条高度（单位 px），默认未设置 */
  progressBarHeight?: number;
  /** 自定义内容加载器：根据来源与文件编码读取并返回纯文本，可异步；
   * 返回值作为展示内容。默认 `undefined`（使用内置加载逻辑）。
   */
  contentLoader?: TextContentLoader<CodeViewerSource>;
  /** 是否显示行号，默认 `true` */
  showLineNumbers?: boolean;
  /** 是否去除首尾空白，默认 `true` */
  trim?: boolean;
  /**
   * highlight.js 加载方式：`all` 加载全量包（内置全部语言）；`register` 加载核心包 `lib/core`（按需自行注册语言）；默认 `all`。
   *
   * 非响应式：在挂载后的依赖模块加载阶段读取，运行时变更不会重新加载对应 highlight.js 包。
   */
  hljsMode?: "all" | "register";
  /** 是否显示复制按钮（将当前预览文本复制到剪贴板），默认 `true` */
  showCopy?: boolean;
  /** 复制按钮图标组件，默认 `CopyOutline`（`@vicons/ionicons5`） */
  copyIcon?: Component;
  /** 复制成功后的回调；传入后替代内置“复制成功”消息提示，缺省时弹出内置成功提示 */
  onCopySuccess?: () => void;
  /** 复制按钮距容器顶部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，默认 `16` */
  copyButtonTop?: string | number;
  /** 复制按钮距容器底部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，缺省 `undefined` */
  copyButtonBottom?: string | number;
  /** 复制按钮距容器左侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，缺省 `undefined` */
  copyButtonLeft?: string | number;
  /** 复制按钮距容器右侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，默认 `16` */
  copyButtonRight?: string | number;
  /** 未显式指定 `language` 时，是否根据文件扩展名自动推断代码语言，默认 `true`；为 `false` 时跳过自动推断，仅使用来源指定的语言 */
  autoDetectLanguage?: boolean;
};

/**
 * 纯文本预览配置，对应 `TextViewer` 组件的属性。
 */
export type TextViewerProps = {
  /** 文件来源：本地 `Blob`、`ArrayBuffer`、资源地址字符串，或文本来源对象 `TextSource`（经 `source` 提供文件本体或 `content` 提供内联文本，可附带 `fileEncoding` 编码） */
  source: TextSource | string | Blob | ArrayBuffer;
  /** 是否显示加载进度条，默认 `true` */
  showProgressBar?: boolean;
  /** 进度条高度（单位 px），默认未设置 */
  progressBarHeight?: number;
  /** 自定义行批处理器：读取文本来源（`TextSource`、`Blob`、`ArrayBuffer` 或资源地址字符串）并经回调按批推送行内容，可异步 */
  linesProcessor?: TextLinesProcessor<TextSource>;
  /** 透传给 NLog 的可视行数（`rows`），默认 `100` */
  batchSize?: number;
  /**
   * highlight.js 加载方式：`all` 加载全量高亮包（内置全部语言）；`register` 加载核心包 `lib/core`（按需自行注册语言）；`none` 不加载高亮依赖；默认 `none`。
   *
   * 非响应式：在挂载后的依赖模块加载阶段读取，运行时变更不会重新加载对应 highlight.js 包。
   */
  hljsMode?: "all" | "register" | "none";
  /** 代码语言标识，透传给 NLog 的 `language`，默认 `Plaintext` */
  language?: string;
  /** 是否去除首尾空白，默认 `true` */
  trim?: boolean;
  /** 日志字号（单位 px），透传给 NLog 的 `font-size`，默认 `16` */
  fontSize?: number;
  /** 日志行高（倍数），透传给 NLog 的 `line-height`，默认 `1.5` */
  lineHeight?: number;
  /** 每批行推入渲染前的延迟（毫秒），用于分批渲染节流，默认 `500`；换代际中断时该延迟随 `AbortSignal` 取消 */
  delayMs?: number;
  /** 是否显示复制按钮（将当前预览文本复制到剪贴板），默认 `true` */
  showCopy?: boolean;
  /** 复制按钮图标组件，默认 `CopyOutline`（`@vicons/ionicons5`） */
  copyIcon?: Component;
  /** 复制成功后的回调；传入后替代内置“复制成功”消息提示，缺省时弹出内置成功提示 */
  onCopySuccess?: () => void;
  /** 复制按钮距容器顶部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，默认 `16` */
  copyButtonTop?: string | number;
  /** 复制按钮距容器底部偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，缺省 `undefined` */
  copyButtonBottom?: string | number;
  /** 复制按钮距容器左侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，缺省 `undefined` */
  copyButtonLeft?: string | number;
  /** 复制按钮距容器右侧偏移（单位 px 或合法 CSS 长度），透传给浮动按钮，默认 `16` */
  copyButtonRight?: string | number;
};

/**
 * CSV 表格预览配置，对应 `CsvViewer` 组件的属性。
 */
export type CsvViewerProps = {
  /** 文件来源：资源地址（`string`）、本地 `Blob`/`ArrayBuffer`，或 CSV 来源对象 `CsvViewerSource`（可附带 `fileEncoding`、`separator`、`hasHeader`） */
  source: CsvViewerSource | string | Blob | ArrayBuffer;
  /** 是否显示加载进度条，默认 `true` */
  showProgressBar?: boolean;
  /** 进度条高度（单位 px），默认未设置 */
  progressBarHeight?: number;
  /** 分批读取解析的行数，即每批推送到表格的数据量，默认 `100` */
  batchSize?: number;
  /** 自定义行批处理器：读取 CSV 来源并经回调按批推送行内容，可异步 */
  linesProcessor?: TextLinesProcessor<CsvViewerSource>;
  /** 是否显示斑马纹间隔行，缺省 `undefined`（不绑定，使用 naive-ui 数据表格自身默认 `false`） */
  striped?: boolean;
  /** 是否显示表格边框，缺省 `undefined`（不绑定，使用 naive-ui 数据表格自身默认 `true`） */
  bordered?: boolean;
  /** 是否隐藏行与行之间的横分割线（单元格 `border-bottom`），缺省 `undefined`（不绑定，使用 naive-ui 数据表格自身默认 `false`） */
  singleColumn?: boolean;
  /** 是否隐藏列与列之间的竖分割线（单元格 `border-right`），缺省 `undefined`（不绑定，使用 naive-ui 数据表格自身默认 `true`） */
  singleLine?: boolean;
  /** 表格尺寸档位，取值 `"small"` / `"medium"` / `"large"`，缺省 `undefined`（不绑定，使用 naive-ui 数据表格自身默认 `"medium"`） */
  size?: "small" | "medium" | "large";
  /** 是否开启单元格内容省略；为 `true` 时超出列宽的内容显示省略号并悬浮 tooltip，默认 `true` */
  ellipsis?: boolean;
  /** 固定列宽（单位 px），缺省 `undefined`（不固定列宽，宽度随内容）；设置后作为每列宽度，并自动按 `列宽 × 列数` 计算横向滚动宽度；未设置时若 `virtualScrollX` 开启，列宽兜底 `100` */
  columnWidth?: number;
  /**
   * 是否启用纵向行虚拟滚动，默认 `false`；开启后需通过 CSS 为组件设置固定容器高度，否则虚拟列表无法正确计算可视区
   *
   * @see https://www.naiveui.com/zh-CN/components/data-table#virtual.vue
   */
  virtualScroll?: boolean;
  /**
   * 是否启用横向虚拟滚动，默认 `false`；透传给 naive-ui 数据表格的 `virtual-scroll-x`；
   * 未设置 `columnWidth` 时，列宽兜底 `100` 并按 `100 × 列数` 计算横向滚动宽度
   *
   * @see https://www.naiveui.com/zh-CN/components/data-table#virtual-x.vue
   */
  virtualScrollX?: boolean;
  /** 虚拟滚动时的最小行高（单位 px），默认 `48` */
  minRowHeight?: number;
  /**
   * 虚拟滚动时按行计算行高（单位 px）。
   *
   * @param rowData 行数据
   * @param index 行索引
   */
  heightForRow?: (rowData: object, index: number) => number;
  /** 虚拟滚动时是否固定表头，默认 `false` */
  virtualScrollHeader?: boolean;
  /** 表头高度（单位 px），配合 `virtualScrollHeader` 使用，默认 `48` */
  headerHeight?: number;
  /** 表格是否撑满外层容器高度，默认 `true`；为 `true` 时 `maxHeight` / `minHeight` 不生效 */
  flexHeight?: boolean;
  /** 表格最大高度（单位 px 或 CSS 高度字符串）；仅 `flexHeight` 为 `false` 时生效 */
  maxHeight?: number | string;
  /** 表格最小高度（单位 px 或 CSS 高度字符串）；仅 `flexHeight` 为 `false` 时生效 */
  minHeight?: number | string;
};

/**
 * 3D 模型预览配置，对应 `ModelViewer` 组件的属性。
 */
export type ModelViewerProps = {
  /** 文件来源：地址字符串或模型来源对象 */
  source: ModelViewerSource | string;
  /** 是否显示加载进度条，默认 `true` */
  showProgressBar?: boolean;
  /** 是否显示工具栏，默认 `true` */
  showToolBar?: boolean;
  /** 透传给 `babylon-viewer` 元素的原生属性，默认 `undefined`（不额外透传，使用 `babylon-viewer` 自身默认） */
  viewerAttributes?: BabylonViewerAttributes;
};

/**
 * Office 文档预览配置，对应 `OfficeViewer` 组件的属性。
 */
export type OfficeViewerProps = {
  /** 文件来源：地址字符串或 Office 来源对象 */
  source: OfficeViewerSource | string;
  /** 预览方式：微软在线预览或 OnlyOffice，默认 `"microsoft"`；`onlyOffice` 需在 `onlyOfficeOptions` 中配置文档服务地址 */
  mode?: "microsoft" | "onlyOffice";
  /**
   * 微软在线预览地址基址，默认 `"https://view.officeapps.live.com/op/embed.aspx"`
   *
   * @see https://www.microsoft.com/en-us/copilot/blog/2013/04/10/office-web-viewer-view-office-documents-in-a-browser/
   */
  microsoftViewBaseUrl?: string;
  /** OnlyOffice 模式专属配置集合，仅 `mode` 为 `onlyOffice` 时生效 */
  onlyOfficeOptions?: {
    /** OnlyOffice 编辑器容器 id，默认 `"only-office-document-editor"` */
    id?: string;
    /**
     * OnlyOffice 文档服务地址；`mode` 为 `onlyOffice` 时必填，未配置则无法加载 OnlyOffice 文档服务
     *
     * @see https://github.com/ONLYOFFICE/DocumentServer
     */
    onlyOfficeServerUrl: string;
    /**
     * OnlyOffice 加密签名，默认 `undefined`（无鉴权）
     *
     * @see https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config#token
     */
    token?: string;
    /**
     * 地区，默认 `"zh-CN"`
     *
     * @see https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#region
     */
    region?: Region;
    /**
     * 界面语言，默认 `"zh"`
     *
     * @see https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#lang
     */
    lang?: Lang;
  };
};

/**
 * PDF 预览配置，对应 `PdfViewer` 组件的属性。
 */
export type PdfViewerProps = {
  /** 文件来源：地址字符串、本地 `Blob`、`File`、`ArrayBuffer` 或 PDF 来源对象 */
  source: PdfViewerSource | string | Blob | File | ArrayBuffer;
  /** 预览方式：`pdfjs` 为内置 pdf.js 查看器，`onlyOffice` 为 OnlyOffice 文档服务，默认 `"pdfjs"`；`onlyOffice` 模式需在 `onlyOfficeOptions` 中配置文档服务地址 */
  mode?: "pdfjs" | "onlyOffice";
  /** OnlyOffice 模式专属配置集合，仅 `mode` 为 `onlyOffice` 时生效 */
  onlyOfficeOptions?: {
    /** OnlyOffice 编辑器容器 id，默认 `"only-office-pdf-editor"` */
    id?: string;
    /**
     * OnlyOffice 文档服务地址；`mode` 为 `onlyOffice` 时必填，未配置则无法加载 OnlyOffice 文档服务
     *
     * @see https://github.com/ONLYOFFICE/DocumentServer
     */
    onlyOfficeServerUrl: string;
    /**
     * OnlyOffice 加密签名，默认 `undefined`（无鉴权）
     *
     * @see https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config#token
     */
    token?: string;
    /**
     * 地区，默认 `"zh-CN"`
     *
     * @see https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#region
     */
    region?: Region;
    /**
     * 界面语言，默认 `"zh"`
     *
     * @see https://api.onlyoffice.com/zh-CN/docs/docs-api/usage-api/config/editor#lang
     */
    lang?: Lang;
  };
  /** `pdfjs` 模式下传给 `pdfjs-viewer-element` 的原生属性；默认使用中文语言与国内 CDN 资源集合，可整体覆盖 */
  pdfjsViewerAttributes?: PdfjsViewerAttributes;
};

/**
 * 视频预览配置，对应 `VideoViewer` 组件的属性。
 */
export type VideoViewerProps = {
  /** 文件来源：地址字符串或视频来源对象 */
  source: VideoViewerSource | string;
  /** 播放器界面语言（{@link https://r12a.github.io/app-subtags/ BCP 47} 语言标签），默认值 `"zh"` */
  lang?: string;
  /** 字幕轨道缺省语言（{@link https://r12a.github.io/app-subtags/ BCP 47} 语言标签）；字幕未提供 `srclang` 且 `kind` 为空或为 `subtitles` 时兜底到该值，默认值 `"zh"` */
  trackDefaultLang?: string;
  /** 仅一条字幕且未显式标记 `default` 时，是否将该字幕轨道作为默认轨道，默认 `true` */
  defaultTrack?: boolean;
  /* 下列为 HTML `<video>` 标签原生属性，透传给原生 `<video>` 元素 */
  /** 原生属性：是否自动播放，默认 `false` */
  autoplay?: boolean;
  /** 原生属性：浏览器预加载策略，默认值 `"metadata"` */
  preload?: "none" | "metadata" | "auto";
  /** 原生属性：是否循环播放，默认 `false` */
  loop?: boolean;
  /** 原生属性：是否静音，默认 `false` */
  muted?: boolean;
  /** 原生属性：跨域请求方式，默认 `"anonymous"` */
  crossorigin?: "anonymous" | "use-credentials" | "";
  /** 原生属性：播放器宽度（px 或合法 CSS 长度） */
  width?: number | string;
  /** 原生属性：播放器高度（px 或合法 CSS 长度） */
  height?: number | string;
  /** 是否显示封面，默认 `true` */
  showPoster?: boolean;
  /** 是否显示标题，默认 `true` */
  showTitle?: boolean;
};

/**
 * 压缩包预览配置，对应 `CompressionViewer` 组件的属性。
 */
export type CompressionViewerProps = {
  /**
   * 压缩包来源，可为资源地址（string）、`Blob`、`ArrayBuffer`，或描述对象 `CompressionViewerSource`。
   * 描述对象可携带 MIME 类型与加密密码。
   */
  source: CompressionViewerSource | Blob | ArrayBuffer | string;
  /** 是否在预览区显示加载遮罩，默认 `true` */
  showLoading?: boolean;
  /** 加载指示器尺寸，可选 `"small"`、`"medium"`、`"large"` 或像素数值，默认 `"large"` */
  loadingSize?: "small" | "medium" | "large" | number;
  /**
   * 树节点层级缩进宽度（单位 px），缺省时沿用 `n-tree` 默认值 `24`。
   * 透传给树（`n-tree`）的 `indent` 属性。
   *
   * @see https://www.naiveui.com/zh-CN/components/tree#Tree-Props
   */
  indent?: number;
  /**
   * 自定义压缩文件加载器：将传入的 `Blob`、`ArrayBuffer` 或资源地址（`string`）读取为压缩文件 `File`，缺省走内置读取与规整逻辑。
   *
   * @param source 待规整的来源：资源地址（`string`）、`Blob` 或 `ArrayBuffer`
   * @param mimeType 来源携带的 MIME 类型，可空
   * @param onProgress 读取进度回调：`processedSize` 为已读取字节数，`totalSize` 为总字节数（未知为 `NaN`）
   */
  fileLoader?: (
    source: string | Blob | ArrayBuffer,
    mimeType?: string,
    onProgress?: ProgressCallback,
  ) => File | Promise<File>;
  /** 是否默认展开全部树节点，默认 `true` */
  defaultExpandAll?: boolean;
  /** 是否显示文件节点内置的下载后缀按钮，默认 `true`；为 `false` 时不渲染内置下载按钮（`renderSuffix` 自定义后缀仍可覆盖） */
  showDownload?: boolean;
  /**
   * 文件自身类型为空或为 `application/octet-stream` 时，是否自动探测 MIME 类型。
   * 为 `false` 时跳过类型探测；默认 `true`。
   */
  autoDetectType?: boolean;
  /**
   * 自定义文件类型探测函数：接收解压出的 `File`，返回其 MIME 类型（可异步）。
   * 仅在 `autoDetectType` 为 `true` 时生效；缺省时使用内置 magic bytes 嗅探。
   * 返回空字符串时兜底为 `application/octet-stream`。
   *
   * @param file 解压出的文件对象
   */
  detectFileType?: (file: File) => string | Promise<string>;
  /**
   * 点击文件节点下载按钮时的自定义下载处理；缺省时使用内置方式（创建临时 Object URL 下载）。
   *
   * @param file 待下载的文件对象
   */
  customDownload?: (file: File) => void;
  /**
   * 自定义文件夹图标的渲染函数，入参 `isCollapse` 表示当前是否为折叠态；缺省时使用内置文件夹图标。
   *
   * @param entryName 压缩包内条目名（目录名）
   * @param isCollapse 当前是否为折叠态
   */
  renderFolderIcon?: (entryName: string, isCollapse: boolean) => VNodeChild;
  /**
   * 自定义文件图标的渲染函数；缺省时使用内置文件图标。
   *
   * @param entryName 压缩包内条目名（文件名）
   * @param file 解压出的文件对象
   * @param mimeType 探测到的 MIME 类型，可能缺失
   * @param extension 扩展名，可能缺失
   */
  renderFileIcon?: (
    entryName: string,
    file: File,
    mimeType?: string,
    extension?: string,
  ) => VNodeChild;
  /**
   * 自定义树节点后缀内容的渲染函数；`option` 为当前节点。
   * 缺省为文件节点渲染内置下载按钮，点击后调用 `customDownload` 或走内置下载；非文件节点不渲染。
   *
   * @param option 当前树节点
   */
  renderSuffix?: (option: CompressionArchiveTreeOption) => VNodeChild;
  /**
   * libarchive.js 初始化配置，默认 { workerUrl: {@link LIBARCHIVE_CN_CDN_WORKER_URL} }（国内镜像 CDN worker 脚本）。
   * 用于指定 worker 脚本地址等初始化参数。
   *
   * 非响应式：在查看器初始化阶段读取，运行时变更不会自动应用到已打开的归档。
   *
   * @see https://www.npmjs.com/package/libarchive.js
   */
  archiveOptions?: ArchiveOptions;
  /** 是否启用手风琴模式（同一时间仅展开一个同级节点），默认 `false` */
  accordion?: boolean;
  /** 是否展示树节点之间的连接线，默认 `false` */
  showLine?: boolean;
  /** 是否启用树节点虚拟滚动，默认 `false`；开启后需通过 CSS 为组件设置固定容器高度，否则虚拟列表无法正确计算可视区 */
  virtualScroll?: boolean;
  /**
   * 树节点名称文本的最大宽度（单位 px），默认 `240`；仅在未开启虚拟滚动（`virtualScroll` 不为 `true`）时生效。
   * 主要用于限制长名称占用的宽度，避免条目把整行撑宽、影响横向滚动布局，超出该宽度的部分显示省略号。
   * 开启虚拟滚动时名称宽度由虚拟列表布局控制。
   */
  labelMaxWidth?: number;
  /**
   * 是否开启树节点名称省略，默认 `true`；为 `true` 时名称超出 `labelMaxWidth` 宽度后显示省略号。
   * 注：开启 `virtualScroll` 时无论本项取值，名称均按省略组件渲染，但不受 `labelMaxWidth` 宽度约束。
   */
  ellipsis?: boolean;
};

/**
 * XMind 思维导图预览配置，对应 `XmindViewer` 组件的属性。
 */
export type XmindViewerProps = {
  /** 文件来源：XMind 的 `Blob`、`ArrayBuffer` 或资源地址字符串 */
  source: Blob | string | ArrayBuffer;
  /** 是否在预览区显示加载遮罩，默认 `true` */
  showLoading?: boolean;
  /** 加载指示器尺寸，可选 `"small"`、`"medium"`、`"large"` 或像素数值，默认 `"large"` */
  loadingSize?: "small" | "medium" | "large" | number;
  /**
   * 自定义内容加载器：根据来源读取并返回二进制内容（`ArrayBuffer`），可异步；
   * 返回值作为思维导图载入数据。默认 `undefined`（使用内置加载逻辑）。
   */
  contentLoader?: BinaryContentLoader<Blob | string | ArrayBuffer>;
  /**
   * 透传给 `xmind-embed-viewer` 查看器的构造配置。
   *
   * @see https://www.npmjs.com/package/xmind-embed-viewer
   */
  viewerOptions?: {
    /** 是否禁用俯仰（Pitch）模式；缺省不禁用（`false`） */
    isPitchModeDisabled?: boolean;
    /** 图库区域：`cn` 使用 `xmind.cn` 节点，`global` 使用 `xmind.app` 节点；组件缺省 `cn` */
    region?: "cn" | "global";
  };
};

/**
 * 错误态占位配置，对应 `ErrorViewer` 组件的属性。
 */
export type ErrorViewerProps = {
  /** 错误原因说明文案，默认 `"文件预览失败"` */
  reason?: string;
  /**
   * 状态，默认 `"error"`
   *
   * @see https://www.naiveui.com/zh-CN/components/result#Result-Props
   */
  status?:
    "info" | "success" | "warning" | "error" | "404" | "403" | "500" | "418";
  /** 文件名，展示在描述区 */
  filename?: string;
  /** 文件地址；仅 `http(s)` 地址渲染为外链，其余协议（含 `blob:`）不展示链接 */
  url?: string;
  /** 文件 MIME 类型，展示在描述区 */
  mimeType?: string;
  /** 文件扩展名（格式），展示在描述区 */
  extension?: string;
  /** 文本类文件编码，展示在描述区 */
  fileEncoding?: string;
};

/**
 * 文件列表配置，对应 `FileList` 组件的属性。
 */
export type FileListProps = {
  /**
   * 本地列表项数据源（数组、Promise 或取值函数，类型见 `DataSource`），默认 `undefined`。
   * 仅在未传入 `onLoad` 的本地模式下使用；传入 `onLoad` 进入分页加载模式后，
   * 列表项由 `onLoad` 回调提供，`data` 不参与。
   */
  data?: DataSource<FileItem>;
  /**
   * 类型筛选项数据源（数组、Promise 或取值函数），默认 `undefined`。
   * 未传入时，自动从列表项的 `type` 字段提取去重后的类型作为筛选项；
   * 传入 `onLoad` 分页加载模式下，筛选项仍由该数据源提供。
   */
  types?: DataSource<FileType>;
  /**
   * 标签筛选项数据源（数组、Promise 或取值函数），默认 `undefined`。
   * 未传入时，自动从列表项的 `tags` 字段提取去重后的标签作为筛选项；
   * 传入 `onLoad` 分页加载模式下，筛选项仍由该数据源提供。
   */
  tags?: DataSource<string>;
  /**
   * 分页加载回调：接收当前页码、已选类型、已选标签、搜索关键字，返回当前页列表项；
   * 传入后列表进入分页加载模式。默认 `undefined`（不分页加载，走本地 `data` 过滤）。
   *
   * @param page 当前页码（从 1 起）
   * @param types 已选类型集合
   * @param tags 已选标签集合
   * @param keyword 搜索关键字
   */
  onLoad?: (
    page: number,
    types?: string[],
    tags?: string[],
    keyword?: string,
  ) => Promise<FileItem[]> | FileItem[];
  /** 是否已无更多数据，默认 `undefined`；仅在传入 `onLoad` 分页加载模式时生效 */
  noMore?: boolean;
  /**
   * 自定义过滤函数：返回 `false` 时该项被过滤掉，默认 `undefined`。
   * 入参依次为列表项、已选类型、已选标签、搜索关键字。
   *
   * 仅在本地 `data` 模式下生效；传入 `onLoad` 分页加载模式时，
   * 过滤由外部 `onLoad` 回调处理，该函数不参与。
   *
   * @param file 当前列表项
   * @param types 已选类型集合
   * @param tags 已选标签集合
   * @param keyword 搜索关键字
   */
  filter?: (
    file: FileItem,
    types?: string[],
    tags?: string[],
    keyword?: string,
  ) => boolean;
  /**
   * 自定义下载处理，替代默认下载行为，默认 `undefined`。
   *
   * @param fileItem 待下载的列表项
   */
  customDownload?: (fileItem: FileItem) => void;
  /** 类型/标签/关键词筛选触发时是否防抖，默认 `true` */
  debounce?: boolean;
  /** 防抖间隔（单位 ms），默认 `300`；仅在 `debounce` 为 `true` 时生效 */
  debounceMs?: number;
  /** 列表标题，默认 `"文件列表"` */
  title?: string;
  /** 搜索框占位文案，默认 `"请输入文件名或文件编号"` */
  searchPlaceholder?: string;
  /** 文件 ID 在描述区展示时的 label 信息，默认 `"文件编号"` */
  idLabel?: string;
  /** 描述信息的内容为空时的兜底文案，默认 `"暂无"` */
  emptyDescriptionContent?: string;
  /** 是否在描述区展示文件 ID，默认 `true` */
  showId?: boolean;
  /** 是否在卡片上展示描述信息，默认 `true` */
  showDescriptions?: boolean;
  /** 是否在卡片上展示封面，默认 `true` */
  showCover?: boolean;
  /** 是否在卡片上展示标签集合，默认 `true` */
  showTags?: boolean;
  /** 是否在卡片上展示类型标签，默认 `true` */
  showType?: boolean;
  /** 是否展示回到顶部按钮，默认 `true` */
  showBackTop?: boolean;
  /** 是否展示搜索框，默认 `true` */
  showSearch?: boolean;
  /** 是否展示列表标题，默认 `true` */
  showTitle?: boolean;
  /** 是否展示类型筛选下拉框，默认 `true` */
  showTypeFilter?: boolean;
  /** 是否展示标签筛选下拉框，默认 `true` */
  showTagFilter?: boolean;
  /** 封面高度（px 或合法 CSS 长度），默认 `150` */
  coverHeight?: number | string;
  /** 封面图片填充方式，默认 `"fill"` */
  coverObjectFit?: "fill" | "contain" | "cover" | "none" | "scale-down";
  /** 封面是否懒加载，默认 `false` */
  coverLazy?: boolean;
  /** 封面加载失败时的兜底图片地址，默认 `undefined`（无兜底图） */
  coverFallbackSrc?: string;
  /**
   * 封面兜底图标组件，默认 `ionicons5` 的 `Image`
   *
   * @see https://xicons.org/#/
   */
  coverFallbackIcon?: Component;
  /**
   * 封面占位图标组件，默认 `ionicons5` 的 `Image`
   *
   * @see https://xicons.org/#/
   */
  coverPlaceholderIcon?: Component;
  /** 卡片尺寸，默认 `"small"` */
  cardSize?: "small" | "medium" | "large" | "huge";
  /** 卡片是否悬浮可交互，默认 `true` */
  cardHoverable?: boolean;
  /** 卡片是否显示边框，默认 `true` */
  cardBordered?: boolean;
};

/**
 * 文件预览器配置，对应 `FilePreview` 组件的属性。
 */
export type FilePreviewProps = {
  /** 待预览的文件项，结构见 `FileItem` */
  source: FileItem;
  /**
   * 文件未提供 MIME 类型时，是否自动检测文件类型，默认 `true`。
   */
  autoDetectType?: boolean;
  /**
   * 自定义文件类型检测函数，传入后优先于内置检测逻辑；接收当前文件项，
   * 返回（或异步返回）识别出的 MIME 类型与扩展名，缺省字段由内置逻辑兜底。
   * 默认 `undefined`（使用内置检测逻辑）。
   *
   * @param file 待检测的当前文件项
   */
  detectFileType?: (
    file: FileItem,
  ) =>
    | { mimeType?: string; extension?: string }
    | Promise<{ mimeType?: string; extension?: string }>;
  /**
   * 文件类型匹配模式，默认 `"mixed"`。
   * - `"mime"`：仅按 MIME 类型匹配内置清单，忽略扩展名；
   * - `"extension"`：仅按文件扩展名（小写、不含点）匹配内置清单，忽略 MIME；
   * - `"mixed"`：MIME 与扩展名任一命中即匹配。
   */
  matchMode?: "mime" | "extension" | "mixed";
  /** 是否启用压缩包内子文件的嵌套预览，默认 `true` */
  enableCompressionPreview?: boolean;
  /** 是否启用 XML 预览，默认 `true` */
  enableXml?: boolean;
  /** 是否启用压缩包预览，默认 `true` */
  enableCompression?: boolean;
  /** 是否启用图片预览，默认 `true` */
  enableImage?: boolean;
  /** 是否启用全景图片预览，默认 `true` */
  enableSphereImage?: boolean;
  /** 是否启用视频预览，默认 `true` */
  enableVideo?: boolean;
  /** 是否启用音频预览，默认 `true` */
  enableAudio?: boolean;
  /** 是否启用 PDF 预览，默认 `true` */
  enablePdf?: boolean;
  /** 是否启用 Office 文档预览，默认 `true` */
  enableOffice?: boolean;
  /** 是否启用 3D 模型预览，默认 `true` */
  enableModel?: boolean;
  /** 是否启用 Markdown 预览，默认 `true` */
  enableMarkdown?: boolean;
  /** 是否启用纯文本预览，默认 `true` */
  enableText?: boolean;
  /** 是否启用 JSON 预览，默认 `true` */
  enableJson?: boolean;
  /** 是否启用 DXF 图纸预览，默认 `true` */
  enableDxf?: boolean;
  /** 是否启用 DWG 图纸预览，默认 `true` */
  enableDwg?: boolean;
  /** 是否启用 XMind 思维导图预览，默认 `true` */
  enableXMind?: boolean;
  /** 是否启用 CSV 数据预览，默认 `true` */
  enableCsv?: boolean;
  /** 是否启用错误预览，默认 `true` */
  enableError?: boolean;
  /** 是否展示无法识别类型文件的兜底错误预览，默认 `true` */
  enableUnknown?: boolean;
  /**
   * 初始化时是否预热各预览类型对应的外部第三方依赖（按需动态加载的包及其样式等），默认 `true`。
   *
   * @remarks 建议开启，可提高首次加载各类型文件预览组件的速度。
   */
  preloadModules?: boolean;
  /**
   * 自定义文件排除规则：返回 `true` 时排除该文件，不进入预览并派发 `unsupported-type` 事件；
   * 默认 `undefined`（不排除任何文件，使用内置匹配规则）。
   *
   * @param fileInfo 解析后的文件信息
   */
  excludeFile?: (fileInfo: FilePreviewInfo) => boolean;
  /**
   * 自定义预览分支匹配规则：接收解析后的文件信息，返回是否命中自定义预览；
   * 默认 `undefined`（使用内置匹配规则）。
   */
  customViewerMatcher?: (file: FilePreviewInfo) => boolean;
  /**
   * 各类型预览的细化配置，默认 `undefined`（未配置时使用各预览器内置默认值）。
   */
  viewerOptions?: {
    /** 音频预览配置 */
    audio?: Omit<AudioViewerProps, "source">;
    /** DXF 图纸预览配置 */
    dxf?: Omit<DxfViewerProps, "source" | "showProgressBar">;
    /** DWG 图纸预览配置 */
    dwg?: Omit<DwgViewerProps, "source" | "showLoading">;
    /** 图片预览配置 */
    image?: Omit<ImageViewerProps, "source">;
    /** JSON 预览配置 */
    json?: Omit<JsonViewerProps, "source" | "showLoading">;
    /** Markdown 预览配置 */
    markdown?: Omit<MarkdownViewerProps, "source" | "showLoading">;
    /** 3D 模型预览配置 */
    model?: Omit<ModelViewerProps, "source" | "showProgressBar">;
    /** Office 文档预览配置 */
    office?: Omit<OfficeViewerProps, "source">;
    /** PDF 预览配置 */
    pdf?: Omit<PdfViewerProps, "source">;
    /** 视频预览配置 */
    video?: Omit<VideoViewerProps, "source">;
    /** 纯文本预览配置 */
    text?: Omit<TextViewerProps, "source" | "showProgressBar">;
    /** 压缩包预览配置 */
    compression?: Omit<CompressionViewerProps, "source" | "showLoading">;
    /** XML 预览配置 */
    xml?: Omit<XmlViewerProps, "source" | "showLoading">;
    /** XMind 预览配置 */
    xmind?: Omit<XmindViewerProps, "source" | "showLoading">;
    /** CSV 预览配置 */
    csv?: Omit<CsvViewerProps, "source" | "showProgressBar">;
    /** 全景图片预览配置 */
    sphereImage?: Omit<SphereImageViewerProps, "source">;
  };
  /**
   * 文件大小上限（字节）。传数字时为全局统一上限；传对象时按文件分类分别限额，
   * 未配置的分类不限额。`custom` 作用于命中自定义预览分支的文件；其余键对应各文件分类。
   * 默认 `undefined`（不限制大小）。
   */
  maxSizeLimit?:
    | number
    | {
        /** 自定义预览分支文件的大小上限（字节） */
        custom?: number;
        /** 音频分类文件的大小上限（字节） */
        audio?: number;
        /** DXF 图纸分类文件的大小上限（字节） */
        dxf?: number;
        /** DWG 图纸分类文件的大小上限（字节） */
        dwg?: number;
        /** 图片分类文件的大小上限（字节） */
        image?: number;
        /** 全景图分类文件的大小上限（字节） */
        sphereImage?: number;
        /** JSON 数据分类文件的大小上限（字节） */
        json?: number;
        /** Markdown 文档分类文件的大小上限（字节） */
        markdown?: number;
        /** 3D 模型分类文件的大小上限（字节） */
        model?: number;
        /** Office 文档分类文件的大小上限（字节） */
        office?: number;
        /** PDF 文档分类文件的大小上限（字节） */
        pdf?: number;
        /** 视频分类文件的大小上限（字节） */
        video?: number;
        /** 纯文本分类文件的大小上限（字节） */
        text?: number;
        /** 压缩包分类文件的大小上限（字节） */
        compression?: number;
        /** XML 数据分类文件的大小上限（字节） */
        xml?: number;
        /** XMind 思维导图分类文件的大小上限（字节） */
        xmind?: number;
        /** CSV 数据分类文件的大小上限（字节） */
        csv?: number;
      };
};

/**
 * 文件预览整体（文件列表 + 预览）配置，对应 `FileViewer` 组件的属性。
 *
 * 顶层保留列表核心字段与分栏、加载态配置；预览其余配置收纳于 `previewOptions`，
 * 列表其余配置收纳于 `listOptions`。
 */
export type FileViewerProps = Pick<
  FileListProps,
  "data" | "types" | "onLoad" | "tags" | "noMore"
> & {
  /**
   * 分栏最小尺寸：数字为 `0 ~ 1` 的占比，字符串为 CSS 长度（如 `"200px"`），默认 `0.1`
   */
  minSplitSize?: number | string;
  /**
   * 分栏最大尺寸：数字为 `0 ~ 1` 的占比，字符串为 CSS 长度（如 `"600px"`），默认 `0.9`
   */
  maxSplitSize?: number | string;
  /**
   * 分栏初始尺寸（预览栏占比）：数字为 `0 ~ 1` 的占比，字符串为 CSS 长度（如 `"480px"`），默认 `0.8`
   */
  defaultSplitSize?: number | string;
  /** 是否在预览区显示加载遮罩，默认 `true` */
  showLoading?: boolean;
  /** 是否以多标签页展示预览面板，默认 `true`；`false` 时为单预览模式 */
  showTabs?: boolean;
  /** 标签页卡片最小宽度，单位：px，默认 `80` */
  tabCardMinWidth?: number;
  /** 标签页卡片最大宽度，单位：px，默认 `120` */
  tabCardMaxWidth?: number;
  /** 面板渲染方式：`if` 条件渲染、`show` 常驻显隐、`show:lazy` 懒挂载后常驻，默认 `"show"` */
  tabPanelDisplayDirective?: "if" | "show" | "show:lazy";
  /** 标签页位置，可选 `"left"`、`"right"`、`"top"`、`"bottom"`、`"start"`、`"end"`，默认 `"top"` */
  tabsPlacement?: "left" | "right" | "top" | "bottom" | "start" | "end";
  /**
   * 预览阶段加载遮罩文案，默认 `"正在渲染文件..."`；
   * 模块加载阶段由 `moduleLoadingText`、类型检测阶段由 `fileTypeDetectLoadingText` 分别覆盖。
   */
  previewLoadingText?: string | ((file: FileItem) => string);
  /** 模块加载遮罩文案；回调入参为当前文件分类名，默认 `"正在加载{分类}预览组件中..."` */
  moduleLoadingText?: string | ((category: string) => string);
  /** 类型检测遮罩文案；回调入参为当前文件项，默认 `"正在解析文件中..."` */
  fileTypeDetectLoadingText?: string | ((file: FileItem) => string);
  /** 加载指示器尺寸，可选 `"small"`、`"medium"`、`"large"` 或像素数值，默认 `"large"` */
  loadingSize?: "small" | "medium" | "large" | number;
  /** 文件列表其余配置；`data`、`types`、`onLoad`、`tags`、`noMore` 已在顶层直绑，此处不重复传入 */
  listOptions?: Omit<
    FileListProps,
    "data" | "types" | "onLoad" | "tags" | "noMore"
  >;
  /** 预览组件其余配置；`source` 由当前面板文件提供，此处不传入 */
  previewOptions?: Omit<FilePreviewProps, "source">;
};
