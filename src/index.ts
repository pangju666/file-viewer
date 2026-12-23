import type { App } from "vue";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import JsonViewer from "@/components/viewer/JsonViewer.vue";
import ImageViewer from "@/components/viewer/ImageViewer.vue";
import VideoViewer from "@/components/viewer/VideoViewer.vue";
import AudioViewer from "@/components/viewer/AudioViewer.vue";
import ModelViewer from "@/components/viewer/ModelViewer.vue";
import UnknownViewer from "@/components/viewer/UnknownViewer.vue";
import PdfViewer from "@/components/viewer/PdfViewer.vue";
import MarkdownViewer from "@/components/viewer/MarkdownViewer.vue";
import TextViewer from "@/components/viewer/TextViewer.vue";
import ErrorViewer from "@/components/viewer/ErrorViewer.vue";
import OfficeViewer from "@/components/viewer/OfficeViewer.vue";
import CompressionViewer from "@/components/viewer/CompressionViewer.vue";
import DwgViewer from "@/components/viewer/DwgViewer.vue";
import DwfViewer from "@/components/viewer/DwfViewer.vue";
import XmindViewer from "@/components/viewer/XmindViewer.vue";
import XmlViewer from "@/components/viewer/XmlViewer.vue";
import FileViewer from "@/components/FileViewer.vue";
import FilePreview from "@/components/FilePreview.vue";
import FileList from "@/components/FileList.vue";

export type {
  FetchResponseError,
  ResetFlag,
  DxfLayerItem,
  DataSource,
  VideoSubtitleTrack,
  FileSource,
  FileType,
  FileTag,
  FileDescription,
  FileItem,
  UrlSource,
  TextSource,
  AudioViewerSource,
  VideoViewerSource,
  DxfViewerSource,
  ImageViewerSource,
  OfficeViewerSource,
  PdfViewerSource,
  ModelViewerSource,
  CompressionViewerSource,
  TextViewerSource,
  CompressionFileTreeOption,
  TextContentLoader,
  FileResolver,
  ProgressCallback,
} from "./types/common.ts";

export type {
  BabylonViewerAttributes,
  AudioViewerProps,
  DxfViewerProps,
  DwgViewerProps,
  ImageViewerProps,
  JsonViewerProps,
  XmlViewerProps,
  MarkdownViewerProps,
  TextViewerProps,
  ModelViewerProps,
  OfficeViewerProps,
  PdfViewerProps,
  VideoViewerProps,
  CompressionViewerProps,
  DwfViewerProps,
  XmindViewerProps,
  ErrorViewerProps,
  UnknownViewerProps,
  FileListProps,
  FilePreviewProps,
  FileViewerProps,
} from "./types/options.ts";

export * from "./utils/constants.ts";
export * from "./utils/utils.ts";

export type {
  UseSourceLoaderOptions,
  UseSourceLoaderReturn,
  UseSourceLoaderStatus,
} from "./hooks/useSourceLoader.ts";
export { useSourceLoader } from "./hooks/useSourceLoader.ts";

export type {
  TextReadHelpers,
  TextReadResult,
  TextResponseReader,
  UseTextContentLoaderOptions,
  UseTextContentLoaderReturn,
} from "./hooks/useTextContentLoader.ts";
export { useTextContentLoader } from "./hooks/useTextContentLoader.ts";

export type {
  BinaryReadResult,
  UseBinaryContentLoaderOptions,
  UseBinaryContentLoaderReturn,
} from "./hooks/useBinaryContentLoader.ts";
export { useBinaryContentLoader } from "./hooks/useBinaryContentLoader.ts";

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
  UnknownViewer,
  VideoViewer,
  XmlViewer,
  DwgViewer,
  DwfViewer,
  XmindViewer,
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
  app.component("JsonViewer", JsonViewer);
  app.component("MarkdownViewer", MarkdownViewer);
  app.component("ModelViewer", ModelViewer);
  app.component("OfficeViewer", OfficeViewer);
  app.component("CompressionViewer", CompressionViewer);
  app.component("XmlViewer", XmlViewer);
  app.component("PdfViewer", PdfViewer);
  app.component("DwgViewer", DwgViewer);
  app.component("DwfViewer", DwfViewer);
  app.component("XmindViewer", XmindViewer);
  app.component("TextViewer", TextViewer);
  app.component("UnknownViewer", UnknownViewer);
  app.component("VideoViewer", VideoViewer);
  app.component("FileList", FileList);
  app.component("FilePreview", FilePreview);
  app.component("FileViewer", FileViewer);
};
