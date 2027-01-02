import type { App } from "vue";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import ModelViewer from "@/components/viewer/ModelViewer.vue";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";
import TextViewer from "@/components/viewer/TextViewer.vue";
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";
import DwgViewer from "@/components/viewer/DwgViewer.vue";
import XmindViewer from "@/components/viewer/XmindViewer.vue";
import XmlViewer from "@/components/viewer/XmlViewer.vue";
import CsvViewer from "@/components/viewer/CsvViewer.vue";
import CodeViewer from "@/components/viewer/CodeViewer.vue";
import SphereImageViewer from "@/components/viewer/SphereImageViewer.vue";
import FileViewer from "@/components/FileViewer.vue";
import FilePreview from "@/components/FilePreview.vue";
import FileList from "@/components/FileList.vue";

export type {
  FetchResponseError,
  DataSource,
  VideoSubtitleTrack,
  FileType,
  FileTag,
  FileDescription,
  FileItem,
  UrlSource,
  TextSource,
  BinarySource,
  CsvViewerSource,
  AudioViewerSource,
  VideoViewerSource,
  DwgViewerSource,
  DxfViewerSource,
  ImageViewerSource,
  SphereImageViewerSource,
  OfficeViewerSource,
  PdfViewerSource,
  ModelViewerSource,
  CompressionViewerSource,
  CodeViewerSource,
  XmlTreeOption,
  JsonTreeOption,
  CompressionArchiveTreeOption,
  TextContentLoader,
  BinaryContentLoader,
  TextLinesProcessor,
  ProgressCallback,
  FilePreviewInfo,
  FileCategory,
} from "./types/common.ts";

export type {
  BabylonViewerAttributes,
  AudioViewerProps,
  DxfViewerProps,
  DwgViewerProps,
  ImageViewerProps,
  CsvViewerProps,
  SphereImageViewerProps,
  JsonViewerProps,
  XmlViewerProps,
  MarkdownViewerProps,
  TextViewerProps,
  CodeViewerProps,
  ModelViewerProps,
  OfficeViewerProps,
  PdfViewerProps,
  VideoViewerProps,
  CompressionViewerProps,
  XmindViewerProps,
  ErrorViewerProps,
  FileListProps,
  FilePreviewProps,
  FileViewerProps,
} from "./types/options.ts";

export * from "./utils/constants.ts";
export * from "./utils/utils.ts";

export type {
  UseSourceLoaderOptions,
  UseSourceLoaderReturn,
} from "./hooks/useSourceLoader.ts";
export { useSourceLoader } from "./hooks/useSourceLoader.ts";

export type {
  UseTextContentLoaderOptions,
  UseTextContentLoaderReturn,
} from "./hooks/useTextContentLoader.ts";
export { useTextContentLoader } from "./hooks/useTextContentLoader.ts";

export type {
  UseBinaryContentLoaderOptions,
  UseBinaryContentLoaderReturn,
} from "./hooks/useBinaryContentLoader.ts";
export { useBinaryContentLoader } from "./hooks/useBinaryContentLoader.ts";

export type {
  UseTextLinesLoaderOptions,
  UseTextLinesLoaderReturn,
} from "./hooks/useTextLinesLoader.ts";
export { useTextLinesLoader } from "./hooks/useTextLinesLoader.ts";

export {
  FileList,
  FilePreview,
  FileViewer,
  AudioViewer,
  DxfViewer,
  ErrorViewer,
  ImageViewer,
  JsonViewer,
  CompressionViewer,
  MarkdownViewer,
  ModelViewer,
  OfficeViewer,
  PdfViewer,
  TextViewer,
  VideoViewer,
  XmlViewer,
  DwgViewer,
  XmindViewer,
  CsvViewer,
  CodeViewer,
  SphereImageViewer,
};

/**
 * Vue 插件安装方法：将全部预览组件注册到应用实例。
 *
 * @param app Vue 应用实例
 */
export default (app: App): void => {
  app.component("AudioViewer", AudioViewer);
  app.component("DxfViewer", DxfViewer);
  app.component("ErrorViewer", ErrorViewer);
  app.component("ImageViewer", ImageViewer);
  app.component("SphereImageViewer", SphereImageViewer);
  app.component("JsonViewer", JsonViewer);
  app.component("MarkdownViewer", MarkdownViewer);
  app.component("ModelViewer", ModelViewer);
  app.component("OfficeViewer", OfficeViewer);
  app.component("CompressionViewer", CompressionViewer);
  app.component("XmlViewer", XmlViewer);
  app.component("PdfViewer", PdfViewer);
  app.component("DwgViewer", DwgViewer);
  app.component("CsvViewer", CsvViewer);
  app.component("CodeViewer", CodeViewer);
  app.component("XmindViewer", XmindViewer);
  app.component("TextViewer", TextViewer);
  app.component("VideoViewer", VideoViewer);
  app.component("FileList", FileList);
  app.component("FilePreview", FilePreview);
  app.component("FileViewer", FileViewer);
};
