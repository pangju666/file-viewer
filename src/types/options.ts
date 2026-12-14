import type {
  FileItem,
  FileType,
  ResetFlag,
  VideoSubtitleTrack,
} from "@/types/common.ts";
import type { DxfViewerOptions } from "dxf-viewer";
import type Viewer from "viewerjs";
import type { JsonViewerProps } from "vue3-json-viewer";
import type { EditorProps } from "md-editor-v3";
import type { Component } from "vue";
import type { Lang, Region } from "@onlyoffice/doceditor-types";
import type { HotSpot, ShadowQuality } from "@babylonjs/viewer";

export type ImageViewerOptions = Omit<
  Viewer.Options,
  "inline" | "navbar" | "button"
>;

export type JsonViewerOptions = Omit<JsonViewerProps, "value">;

export type AudioPreviewOptions = {
  coverSize?: number;
  coverObjectFit?: "fill" | "contain" | "cover" | "none" | "scale-down";
  coverFallbackSrc?: string;
  coverFallbackIcon?: Component;
  coverPlaceholderIcon?: Component;
  language?: string;
  /* audio 标签原生属性 */
  preload?: "metadata" | "auto" | "none";
  autoplay?: boolean;
  loop?: boolean;
  muted?: boolean;
  crossorigin?: "anonymous" | "use-credentials" | "";
};

export type DxfPreviewOptions = {
  showProgressBar?: boolean;
  showLayerList?: boolean;
  showAllLayers?: boolean;
  layerListWidth?: number | string;
  progressBarHeight?: number;
  fonts?: string[];
  workerFactory?: (() => Worker) | null;
  viewerOptions?: Omit<DxfViewerOptions, "fileEncoding">;
};

export type ImagePreviewOptions = {
  viewerOptions?: ImageViewerOptions;
};

export type JsonPreviewOptions = {
  contentLoader?: (
    source: string,
    fileEncoding: string,
  ) => Record<string, unknown> | Promise<Record<string, unknown>>;
  jsonViewerProps?: JsonViewerOptions;
};

export type MarkdownPreviewOptions = {
  showCatalog?: boolean;
  catalogWidth?: number;
  viewerProps?: Omit<
    EditorProps,
    "id" | "modelValue" | "editorId" | "toolbars" | "footers"
  >;
  contentLoader?: (
    url: string,
    fileEncoding: string,
  ) => string | Promise<string>;
};

export type TextPreviewOptions = {
  contentLoader?: (
    url: string,
    fileEncoding: string,
  ) => string | Promise<string>;
};

export type ModelPreviewOptions = {
  showProgressBar?: boolean;
  showToolBar?: boolean;
  /* babylon-viewer 标签原生属性 */
  viewerAttributes?: {
    engine?: "auto" | "WebGL" | "WebGPU";
    renderWhenIdle?: boolean;
    clearColor?: string;
    environment?: string | "auto";
    environmentLighting?: string | "auto";
    environmentSkybox?: string | "auto";
    environmentRotation?: number;
    environmentIntensity?: number;
    environmentVisible?: boolean;
    skyboxBlur?: number;
    shadowQuality?: ShadowQuality;
    toneMapping?: "neutral" | "standard" | "aces" | "none";
    contrast?: number;
    exposure?: number;
    ssao?: "auto" | "enabled" | "disabled";
    cameraAutoOrbit?: boolean;
    cameraAutoOrbitSpeed?: number;
    cameraAutoOrbitDelay?: number;
    cameraOrbit?: [alpha: number, beta: number, radius: number];
    cameraTarget?: [x: number, y: number, z: number];
    selectedAnimation?: number;
    animationSpeed?: number;
    animationAutoPlay?: boolean;
    materialVariant?: string[];
    hotspots?: Record<string, HotSpot>;
    camerasAsHotspots?: boolean;
    resetMode?: "auto" | "reframe" | [ResetFlag, ...flags: ResetFlag[]];
  };
};

export type OfficePreviewOptions = {
  id?: string;
  token?: string;
  mode?: "microsoft" | "onlyOffice";
  region?: Region;
  lang?: Lang;
  microsoftViewBaseUrl?: string;
  onlyOfficeServerUrl?: string;
};

export type PdfPreviewOptions = {
  id?: string;
  token?: string;
  mode?: "pdfjs" | "onlyOffice";
  region?: Region;
  lang?: Lang;
  pdfjsViewBaseUrl?: string;
  onlyOfficeServerUrl?: string;
};

export type VideoPreviewOptions = {
  language?: string;
  /* video 标签原生属性 */
  autoplay?: boolean;
  preload?: "none" | "metadata" | "auto";
  loop?: boolean;
  muted?: boolean;
  crossorigin?: "anonymous" | "use-credentials" | "";
  width?: number | string;
  height?: number | string;
  subtitles?: VideoSubtitleTrack | VideoSubtitleTrack[];
};

export type ErrorPreviewOptions = {
  reason?: string;
  status?:
    "info" | "success" | "warning" | "error" | "404" | "403" | "500" | "418";
};

export type UnknownPreviewOptions = {
  title?: string;
  status?:
    "info" | "success" | "warning" | "error" | "404" | "403" | "500" | "418";
};

export type FileListProps = {
  title?: string;
  data?:
    | FileItem[]
    | Promise<FileItem[]>
    | (() => FileItem[])
    | (() => Promise<FileItem[]>);
  showDescriptions?: boolean;
  showCover?: boolean;
  showTags?: boolean;
  showType?: boolean;
  showBackTop?: boolean;
  showSearch?: boolean;
  showTitle?: boolean;
  showFilter?: boolean;
  coverHeight?: number | string;
  coverObjectFit?: "fill" | "contain" | "cover" | "none" | "scale-down";
  coverLazy?: boolean;
  coverFallbackSrc?: string;
  coverFallbackIcon?: Component;
  coverPlaceholderSrc?: string;
  coverPlaceholderIcon?: Component;
  cardSize?: "small" | "medium" | "large" | "huge";
  cardHoverable?: boolean;
  cardBordered?: boolean;
  types?:
    | FileType[]
    | Promise<FileType[]>
    | (() => FileType[])
    | (() => Promise<FileType[]>);
  filter?: (file: FileItem, types: string[], keyword?: string) => boolean;
  onLoad?: (
    page: number,
    types: string[],
    keyword?: string,
  ) => Promise<FileItem[]> | FileItem[];
  noMore?: boolean;
  customDownload?: (fileItem: FileItem) => void;
};

export type FilePreviewProps = {
  enableImage?: boolean;
  enableVideo?: boolean;
  enableAudio?: boolean;
  enablePdf?: boolean;
  enableOffice?: boolean;
  enableModel?: boolean;
  enableMarkdown?: boolean;
  enableText?: boolean;
  enableJson?: boolean;
  enableDxf?: boolean;
  customViewerMatcher?: string[] | ((file: FileItem) => boolean);
  viewerProps?: {
    audio?: AudioPreviewOptions;
    dxf?: DxfPreviewOptions;
    image?: ImagePreviewOptions;
    json?: JsonPreviewOptions;
    markdown?: MarkdownPreviewOptions;
    model?: ModelPreviewOptions;
    office?: OfficePreviewOptions;
    pdf?: PdfPreviewOptions;
    video?: VideoPreviewOptions;
    text?: TextPreviewOptions;
  };
};
