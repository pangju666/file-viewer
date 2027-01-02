import { difference } from "es-toolkit/array";
import type { FileCategory } from "@/types/common.ts";
import { customAlphabet } from "nanoid";
import type Viewer from "viewerjs";
import type { DxfViewerOptions } from "dxf-viewer";
import { createDiscreteApi, lightTheme } from "naive-ui";
import type { PdfjsViewerAttributes } from "@/types/options.ts";

/** Markdown 文件的 MIME 类型列表。 */
export const MARKDOWN_MIM_TYPES: string[] = Object.freeze([
  "text/markdown",
  "text/x-markdown",
  "text/x-web-markdown",
]) as string[];

/** Markdown 文件扩展名列表。 */
export const MARKDOWN_EXTENSIONS: string[] = Object.freeze([
  "md",
  "markdown",
  "markdn",
  "mdown",
]) as string[];

/** XMIND 文件的 MIME 类型列表。 */
export const XMIND_MIME_TYPES: string[] = Object.freeze([
  "application/vnd.xmind.workbook",
]) as string[];

/** XMIND 文件扩展名列表。 */
export const XMIND_EXTENSIONS: string[] = Object.freeze(["xmind"]) as string[];

/** XML 文件的 MIME 类型列表。 */
export const XML_MIME_TYPES: string[] = Object.freeze([
  "application/xml",
  "text/xml",
]) as string[];

/** XML 文件扩展名列表。 */
export const XML_EXTENSIONS: string[] = Object.freeze(["xml"]) as string[];

/** DXF 图纸的 MIME 类型列表。 */
export const DXF_MIME_TYPES: string[] = Object.freeze([
  "image/vnd.dxf",
  "application/dxf",
]) as string[];

/** DXF 图纸的扩展名。 */
export const DXF_EXTENSION = "dxf" as const;

/** DWG 图纸的 MIME 类型列表。 */
export const DWG_MIME_TYPES: string[] = Object.freeze([
  "image/vnd.dwg",
  "application/acad",
  "application/x-dwg",
  "application/x-autocad",
  "image/x-dwg",
]) as string[];

/** DWG 图纸的扩展名列表。 */
export const DWG_EXTENSIONS = Object.freeze(["dwg"]) as string[];

/** PDF 文档的 MIME 类型。 */
export const PDF_MIME_TYPE = "application/pdf" as const;

/** PDF 文档的扩展名。 */
export const PDF_EXTENSION = "pdf" as const;

/** OnlyOffice 可预览的 PDF / 电子文档类 MIME 类型列表。 */
export const ONLY_OFFICE_SUPPORTED_PDF_MIME_TYPES: string[] = Object.freeze([
  PDF_MIME_TYPE,
  "image/vnd.djvu",
  "image/x-djvu",
  "application/oxps",
  "application/vnd.ms-xpsdocument",
]) as string[];

/** OnlyOffice 可预览的 PDF / 电子文档类扩展名列表。 */
export const ONLY_OFFICE_SUPPORTED_PDF_EXTENSIONS = Object.freeze([
  PDF_EXTENSION,
  "djvu",
  "ofd",
  "oxps",
  "pdf",
  "xps",
]) as string[];

/** JSON 文件的 MIME 类型列表。 */
export const JSON_MIME_TYPES: string[] = Object.freeze([
  "application/json",
  "application/json5",
]) as string[];

/** JSON 文件的扩展名列表。 */
export const JSON_EXTENSIONS: string[] = Object.freeze([
  "json",
  "json5",
]) as string[];

/** HLS 播放列表的通用 MIME 类型列表。 */
export const HLS_MIME_TYPES: string[] = Object.freeze([
  "application/vnd.apple.mpegurl",
  "audio/mpegurl",
]) as string[];

/** HLS 播放列表的扩展名列表。 */
export const HLS_EXTENSIONS: string[] = Object.freeze([
  "m3u8",
  "m3u",
]) as string[];

/** 支持的音频 MIME 类型列表。 */
export const SUPPORTED_AUDIO_MIME_TYPES: string[] = Object.freeze([
  ...HLS_MIME_TYPES,
  "audio/mpeg",
  "audio/mp3",
  "audio/x-mpeg",
  "audio/mp4",
  "audio/x-m4a",
  "audio/aac",
  "audio/ogg",
  "audio/wav",
  "audio/x-wav",
  "audio/vnd.wave",
  "audio/opus",
  "audio/flac",
  "audio/x-flac",
  "audio/x-m4r",
]) as string[];

/** 支持的音频扩展名列表。 */
export const SUPPORTED_AUDIO_EXTENSIONS: string[] = Object.freeze([
  ...HLS_EXTENSIONS,
  "mp3",
  "m4r",
  "wav",
  "wave",
  "ogg",
  "oga",
  "flac",
  "fla",
  "aac",
  "adts",
  "m4a",
  "mp4a",
  "m4b",
  "opus",
]) as string[];

/** 支持的视频 MIME 类型列表。 */
export const SUPPORTED_VIDEO_MIME_TYPES: string[] = Object.freeze([
  ...HLS_MIME_TYPES,
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-m4v",
  "video/x-matroska",
  "video/matroska",
]) as string[];

/** 支持的视频扩展名列表。 */
export const SUPPORTED_VIDEO_EXTENSIONS: string[] = Object.freeze([
  ...HLS_EXTENSIONS,
  "mp4",
  "mp4v",
  "m4v",
  "webm",
  "mkv",
  "mov",
  "qt",
]) as string[];

/** 支持的图片 MIME 类型列表。 */
export const SUPPORTED_IMAGE_MIME_TYPES: string[] = Object.freeze([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/bmp",
  "image/x-bmp",
  "image/x-ms-bmp",
  "image/svg+xml",
  "image/webp",
  "image/avif",
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "image/x-win-bitmap",
]) as string[];

/** 支持的图片扩展名列表。 */
export const SUPPORTED_IMAGE_EXTENSIONS: string[] = Object.freeze([
  "jpg",
  "jpeg",
  "jfif",
  "pjpeg",
  "pjp",
  "png",
  "gif",
  "bmp",
  "svg",
  "webp",
  "avif",
  "ico",
  "cur",
]) as string[];

/** glTF 模型（glb / gltf）的 MIME 类型列表。 */
export const GLTF_MIME_TYPES: string[] = Object.freeze([
  "model/gltf-binary",
  "model/gltf+json",
]) as string[];

/** glTF 模型（glb / gltf）的扩展名列表。 */
export const GLTF_EXTENSIONS: string[] = Object.freeze([
  "glb",
  "gltf",
]) as string[];

/** 支持的 3D 模型 MIME 类型列表。 */
export const SUPPORTED_MODEL_MIME_TYPES: string[] = Object.freeze([
  ...GLTF_MIME_TYPES,
  "model/obj",
  "model/x.stl-binary",
  "model/x.stl-ascii",
  "model/stl",
  "application/sla",
  "model/vnd.usda",
  "model/vnd.usdz+zip",
]) as string[];

/** Babylon.js 模型文件的扩展名。 */
export const BABYLON_EXTENSION = "babylon" as const;

/** Babylon Lite 支持的 3D 模型扩展名列表。 */
export const BABYLON_LITE_SUPPORTED_EXTENSIONS: string[] = Object.freeze([
  BABYLON_EXTENSION,
  ...GLTF_EXTENSIONS,
]) as string[];

/** 支持的 3D 模型扩展名列表。 */
export const SUPPORTED_MODEL_EXTENSIONS: string[] = Object.freeze([
  ...GLTF_EXTENSIONS,
  BABYLON_EXTENSION,
  "stl",
  "obj",
  "usdz",
  "usda",
  "usd",
  "usdc",
  "ply",
  "splat",
  "spz",
  "fbx",
]) as string[];

/** 支持的压缩包 MIME 类型列表。 */
export const SUPPORTED_COMPRESSION_MIME_TYPES: string[] = Object.freeze([
  "application/x-zip-compressed",
  "application/zip",
  "application/x-7z-compressed",
  "application/x-rar",
  "application/x-rar-compressed",
  "application/vnd.rar",
  "application/x-tar",
  "application/x-compress",
  "application/x-compressed",
  "application/x-gtar",
  "multipart/x-tar",
  "application/gzip",
  "application/gzip-compressed",
  "application/gzipped",
  "application/x-gunzip",
  "application/x-gzip",
  "application/x-gzip-compressed",
]) as string[];

/** 支持的压缩包扩展名列表。 */
export const SUPPORTED_COMPRESSION_EXTENSIONS: string[] = Object.freeze([
  "zip",
  "7z",
  "rar",
  "tar",
  "tgz",
  "gz",
]) as string[];

/** Word 文档的 MIME 类型列表（含普通文档与宏模板）。 */
export const MICROSOFT_WORD_MIME_TYPES: string[] = Object.freeze([
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/vnd.ms-word",
  "application/vnd.ms-word.document.macroenabled.12",
  "application/vnd.ms-word.template.macroenabled.12",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.template",
]) as string[];

/** Excel 表格的 MIME 类型列表（含普通表格与宏模板）。 */
export const MICROSOFT_EXCEL_MIME_TYPES: string[] = Object.freeze([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/msexcel",
  "application/vnd.ms-excel",
  "application/vnd.ms-excel.sheet.binary.macroenabled.12",
  "application/vnd.ms-excel.sheet.macroenabled.12",
  "application/vnd.ms-excel.template.macroenabled.12",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.template",
]) as string[];

/** PowerPoint 演示文稿的 MIME 类型列表（含普通文稿、幻灯片与宏模板）。 */
export const MICROSOFT_POWER_POINT_MIME_TYPES: string[] = Object.freeze([
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/mspowerpoint",
  "application/vnd.ms-powerpoint",
  "application/vnd.ms-powerpoint.template.macroenabled.12",
  "application/vnd.openxmlformats-officedocument.presentationml.template",
  "application/vnd.ms-powerpoint.slideshow.macroenabled.12",
  "application/vnd.openxmlformats-officedocument.presentationml.slideshow",
  "application/vnd.ms-powerpoint.presentation.macroenabled.12",
]) as string[];

/** Visio 图纸的 MIME 类型列表（含图纸、模具与宏模板）。 */
export const MICROSOFT_VISIO_MIME_TYPES: string[] = Object.freeze([
  "application/vnd.ms-visio.drawing",
  "application/vnd.ms-visio.drawing.main+xml",
  "application/vnd.visio2013",
  "application/vnd.ms-visio.drawing.macroenabled.12",
  "application/vnd.ms-visio.drawing.macroenabled.main+xml",
  "application/vnd.visio",
  "application/vnd.ms-visio",
  "application/vnd.ms-visio.stencil.macroenabled.12",
  "application/vnd.ms-visio.stencil.macroenabled.main+xml",
  "application/vnd.ms-visio.stencil",
  "application/vnd.ms-visio.stencil.main+xml",
  "application/vnd.ms-visio.template.macroenabled.12",
  "application/vnd.ms-visio.template.macroenabled.main+xml",
  "application/vnd.ms-visio.template",
  "application/vnd.ms-visio.template.main+xml",
]) as string[];

/** 微软 Office 全文档族（Word / Excel / PowerPoint / Visio）MIME 类型汇总列表。 */
export const MICROSOFT_OFFICE_MIME_TYPES: string[] = Object.freeze([
  ...MICROSOFT_WORD_MIME_TYPES,
  ...MICROSOFT_EXCEL_MIME_TYPES,
  ...MICROSOFT_POWER_POINT_MIME_TYPES,
  ...MICROSOFT_VISIO_MIME_TYPES,
]) as string[];

/** 微软 Office 全文档族（Word / Excel / PowerPoint / Visio）扩展名汇总列表。 */
export const MICROSOFT_OFFICE_EXTENSIONS: string[] = Object.freeze([
  "doc",
  "docm",
  "docx",
  "dot",
  "dotm",
  "dotx",
  "xls",
  "xlsb",
  "xlsm",
  "xlsx",
  "xlt",
  "xltm",
  "xltx",
  "pot",
  "potm",
  "potx",
  "pps",
  "ppsm",
  "ppsx",
  "ppt",
  "pptm",
  "pptx",
  "vsdm",
  "vsdx",
  "vssm",
  "vssx",
  "vstm",
  "vstx",
]) as string[];

/** OnlyOffice 支持的 Word 类文档 MIME 类型列表（含宏模板、EPUB、FB2、RTF、纯文本、Pages 等）。 */
export const ONLY_OFFICE_SUPPORTED_WORD_MIME_TYPES: string[] = Object.freeze([
  ...MICROSOFT_WORD_MIME_TYPES,
  "application/epub+zip",
  "application/x-fictionbook+xml",
  "application/x-fictionbook",
  "text/html",
  ...MARKDOWN_MIM_TYPES,
  "application/x-mimearchive",
  "text/rtf",
  "multipart/related",
  "application/rtf",
  "text/plain",
  "application/vnd.apple.pages",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.text-template",
  "application/vnd.sun.xml.writer.template",
  "application/vnd.sun.xml.writer",
]) as string[];

/** OnlyOffice 支持的表格类 MIME 类型列表（含 CSV、Numbers、ODS 等）。 */
export const ONLY_OFFICE_SUPPORTED_CELL_MIME_TYPES: string[] = Object.freeze([
  ...MICROSOFT_EXCEL_MIME_TYPES,
  "text/csv",
  "application/vnd.apple.numbers",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.spreadsheet-template",
  "application/vnd.sun.xml.calc",
]) as string[];

/** OnlyOffice 支持的演示文稿类 MIME 类型列表（含 ODP 等）。 */
export const ONLY_OFFICE_SUPPORTED_SLIDE_MIME_TYPES: string[] = Object.freeze([
  ...MICROSOFT_POWER_POINT_MIME_TYPES,
  "application/vnd.oasis.opendocument.presentation",
  "application/vnd.oasis.opendocument.presentation-flat-xml",
  "application/vnd.oasis.opendocument.presentation-template",
  "application/vnd.apple.keynote",
  "application/vnd.sun.xml.impress",
]) as string[];

/** OnlyOffice 支持的 Visio 图纸类 MIME 类型列表。 */
export const ONLY_OFFICE_SUPPORTED_DIAGRAM_MIME_TYPES: string[] = Object.freeze(
  difference(MICROSOFT_VISIO_MIME_TYPES, [
    "application/vnd.visio",
    "application/vnd.ms-visio",
  ]),
) as string[];

/** OnlyOffice 支持的全部 Office 文档族（Word / Cell / Slide / Diagram）MIME 类型汇总列表。 */
export const ONLY_OFFICE_SUPPORTED_OFFICE_MIME_TYPES: string[] = Object.freeze([
  ...ONLY_OFFICE_SUPPORTED_WORD_MIME_TYPES,
  ...ONLY_OFFICE_SUPPORTED_CELL_MIME_TYPES,
  ...ONLY_OFFICE_SUPPORTED_SLIDE_MIME_TYPES,
  ...ONLY_OFFICE_SUPPORTED_DIAGRAM_MIME_TYPES,
]) as string[];

/** OnlyOffice 支持的全部 Office 文档族扩展名汇总列表。 */
export const ONLY_OFFICE_SUPPORTED_OFFICE_EXTENSIONS = Object.freeze([
  ...MICROSOFT_OFFICE_EXTENSIONS,
  "fodp",
  "fods",
  "fodt",
  "odg",
  "odp",
  "ods",
  "odt",
  "otp",
  "ots",
  "ott",
  "stw",
  "sxc",
  "sxi",
  "sxw",
  "csv",
  "dps",
  "dpt",
  "epub",
  "et",
  "ett",
  "fb2",
  "hml",
  "htm",
  "html",
  "hwp",
  "hwpx",
  "key",
  "md",
  "mht",
  "mhtml",
  "numbers",
  "pages",
  "rtf",
  "txt",
  "wps",
  "wpt",
]) as string[];

/** 纯文本文件扩展名列表。 */
export const TEXT_EXTENSIONS: string[] = Object.freeze([
  "text",
  "txt",
]) as string[];

/** CSV / TSV 表格的 MIME 类型列表。 */
export const CSV_MIME_TYPES: string[] = Object.freeze([
  "text/tab-separated-values",
  "text/csv",
]) as string[];

/** CSV / TSV 表格的扩展名列表。 */
export const CSV_EXTENSIONS: string[] = Object.freeze([
  "csv",
  "tsv",
]) as string[];

/** MIME 类型到文件扩展名的映射表。 */
export const MIME_TYPE_EXTENSION_MAP: Readonly<Map<string, string>> =
  Object.freeze(
    new Map([
      ["application/xml", "xml"],
      ["text/xml", "xml"],
      ["text/csv", "csv"],
      ["text/tab-separated-values", "tsv"],
      [PDF_MIME_TYPE, "pdf"],
      ["application/json", "json"],
      ["application/json5", "json5"],
      ["application/vnd.xmind.workbook", "xmind"],
      ["text/markdown", "md"],
      ["text/x-markdown", "md"],
      ["text/x-web-markdown", "md"],
      ["image/vnd.dxf", "dxf"],
      ["application/dxf", "dxf"],
      ["image/vnd.dwg", "dwg"],
      ["application/acad", "dwg"],
      ["application/x-dwg", "dwg"],
      ["application/x-autocad", "dwg"],
      ["image/x-dwg", "dwg"],
      ["model/gltf-binary", "glb"],
      ["model/gltf+json", "gltf"],
      ["model/obj", "obj"],
      ["model/x.stl-binary", "stl"],
      ["model/x.stl-ascii", "stl"],
      ["model/stl", "stl"],
      ["application/sla", "stl"],
      ["model/vnd.usda", "usda"],
      ["model/vnd.usdz+zip", "usdz"],
      ["video/mp4", "mp4"],
      ["video/webm", "webm"],
      ["video/x-m4v", "m4v"],
      ["video/x-matroska", "mkv"],
      ["video/matroska", "mkv"],
      ["video/quicktime", "mov"],
      ["audio/mpeg", "mp3"],
      ["audio/mp3", "mp3"],
      ["audio/x-mpeg", "mp3"],
      ["audio/mp4", "m4a"],
      ["audio/x-m4a", "m4a"],
      ["audio/aac", "aac"],
      ["audio/ogg", "ogg"],
      ["audio/wav", "wav"],
      ["audio/x-wav", "wav"],
      ["audio/vnd.wave", "wav"],
      ["audio/opus", "opus"],
      ["audio/flac", "flac"],
      ["audio/x-flac", "flac"],
      ["audio/x-m4r", "m4r"],
      ["application/vnd.apple.mpegurl", "m3u8"],
      ["audio/mpegurl", "m3u8"],
      ["image/jpeg", "jpg"],
      ["image/png", "png"],
      ["image/gif", "gif"],
      ["image/bmp", "bmp"],
      ["image/x-bmp", "bmp"],
      ["image/x-ms-bmp", "bmp"],
      ["image/svg+xml", "svg"],
      ["image/webp", "webp"],
      ["image/avif", "avif"],
      ["image/x-icon", "ico"],
      ["image/vnd.microsoft.icon", "ico"],
      ["image/x-win-bitmap", "cur"],
      ["application/x-zip-compressed", "zip"],
      ["application/zip", "zip"],
      ["application/x-7z-compressed", "7z"],
      ["application/x-rar", "rar"],
      ["application/x-rar-compressed", "rar"],
      ["application/vnd.rar", "rar"],
      ["application/x-tar", "tar"],
      ["application/x-compress", "tar"],
      ["application/x-compressed", "tar"],
      ["application/x-gtar", "tar"],
      ["multipart/x-tar", "tar"],
      ["application/gzip", "gz"],
      ["application/gzip-compressed", "gz"],
      ["application/gzipped", "gz"],
      ["application/x-gunzip", "gz"],
      ["application/x-gzip", "gz"],
      ["application/x-gzip-compressed", "gz"],
      [
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "docx",
      ],
      [
        "application/vnd.openxmlformats-officedocument.wordprocessingml.template",
        "dotx",
      ],
      ["application/vnd.ms-word.document.macroenabled.12", "docm"],
      ["application/vnd.ms-word.template.macroenabled.12", "dotm"],
      ["application/vnd.ms-word", "doc"],
      ["application/msword", "doc"],
      [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "xlsx",
      ],
      [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.template",
        "xltx",
      ],
      ["application/vnd.ms-excel.template.macroenabled.12", "xltm"],
      ["application/vnd.ms-excel.sheet.macroenabled.12", "xlsm"],
      ["application/vnd.ms-excel.sheet.binary.macroenabled.12", "xlsb"],
      ["application/vnd.ms-excel", "xls"],
      ["application/msexcel", "xls"],
      [
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "pptx",
      ],
      [
        "application/vnd.openxmlformats-officedocument.presentationml.template",
        "potx",
      ],
      ["application/vnd.ms-powerpoint.template.macroenabled.12", "potm"],
      ["application/vnd.ms-powerpoint.slideshow.macroenabled.12", "ppsm"],
      [
        "application/vnd.openxmlformats-officedocument.presentationml.slideshow",
        "ppsx",
      ],
      ["application/vnd.ms-powerpoint.presentation.macroenabled.12", "pptm"],
      ["application/mspowerpoint", "ppt"],
      ["application/vnd.ms-powerpoint", "ppt"],
      ["application/vnd.ms-visio.drawing", "vsdx"],
      ["application/vnd.ms-visio.drawing.main+xml", "vsdx"],
      ["application/vnd.visio2013", "vsdx"],
      ["application/vnd.ms-visio.drawing.macroenabled.12", "vsdm"],
      ["application/vnd.ms-visio.drawing.macroenabled.main+xml", "vsdm"],
      ["application/vnd.visio", "vsd"],
      ["application/vnd.ms-visio", "vsd"],
      ["application/vnd.ms-visio.stencil.macroenabled.12", "vssm"],
      ["application/vnd.ms-visio.stencil.macroenabled.main+xml", "vssm"],
      ["application/vnd.ms-visio.stencil", "vssx"],
      ["application/vnd.ms-visio.stencil.main+xml", "vssx"],
      ["application/vnd.ms-visio.template.macroenabled.12", "vstm"],
      ["application/vnd.ms-visio.template.macroenabled.main+xml", "vstm"],
      ["application/vnd.ms-visio.template", "vstx"],
      ["application/vnd.ms-visio.template.main+xml", "vstx"],
      ["application/vnd.apple.keynote", "key"],
      ["image/vnd.djvu", "djvu"],
      ["image/x-djvu", "djvu"],
      ["application/oxps", "oxps"],
      ["application/vnd.ms-xpsdocument", "xps"],
      ["application/epub+zip", "epub"],
      ["application/x-fictionbook+xml", "fb2"],
      ["application/x-fictionbook", "fb2"],
      ["text/html", "html"],
      ["application/x-mimearchive", "mhtml"],
      ["text/rtf", "rtf"],
      ["multipart/related", "mhtml"],
      ["application/rtf", "rtf"],
      ["text/plain", "txt"],
      ["application/vnd.apple.pages", "pages"],
      ["application/vnd.oasis.opendocument.text", "odt"],
      ["application/vnd.oasis.opendocument.text-template", "ott"],
      ["application/vnd.sun.xml.writer.template", "stw"],
      ["application/vnd.sun.xml.writer", "sxw"],
      ["application/vnd.apple.numbers", "numbers"],
      ["application/vnd.oasis.opendocument.spreadsheet", "ods"],
      ["application/vnd.oasis.opendocument.spreadsheet-template", "ots"],
      ["application/vnd.sun.xml.calc", "sxc"],
      ["application/vnd.sun.xml.impress", "sxi"],
      ["application/vnd.oasis.opendocument.presentation", "odp"],
      ["application/vnd.oasis.opendocument.presentation-flat-xml", "fodp"],
      ["application/vnd.oasis.opendocument.presentation-template", "otp"],
    ]),
  );

/** XMind 思维导图分类。 */
export const XMindCategory: FileCategory = "XMind" as const;
/** AutoCAD DWG 图纸分类（CAD）。 */
export const DWGCategory: FileCategory = "DWG" as const;
/** DXF 图纸分类（CAD）。 */
export const DXFCategory: FileCategory = "DXF" as const;
/** 3D 模型分类。 */
export const ModelCategory: FileCategory = "Model" as const;
/** 视频分类。 */
export const VideoCategory: FileCategory = "Video" as const;
/** 音频分类。 */
export const AudioCategory: FileCategory = "Audio" as const;
/** 普通图片分类。 */
export const ImageCategory: FileCategory = "Image" as const;
/** PDF 文档分类。 */
export const PDFCategory: FileCategory = "PDF" as const;
/** Markdown 文档分类。 */
export const MarkdownCategory: FileCategory = "Markdown" as const;
/** JSON 数据分类。 */
export const JSONCategory: FileCategory = "JSON" as const;
/** XML 数据分类。 */
export const XMLCategory: FileCategory = "XML" as const;
/** CSV 数据分类。 */
export const CSVCategory: FileCategory = "CSV" as const;
/** Office 文档分类。 */
export const OfficeCategory: FileCategory = "Office" as const;
/** 压缩包分类。 */
export const CompressionCategory: FileCategory = "Compression" as const;
/** 纯文本分类。 */
export const TextCategory: FileCategory = "Text" as const;
/** 360° 全景图分类。 */
export const SphereImageCategory: FileCategory = "Sphere Image" as const;
/** 无法识别的类型分类。 */
export const UnknownCategory: FileCategory = "Unknown" as const;

/** 文件分类到展示文案的映射表。 */
export const CATEGORY_LABEL_MAP: Readonly<Map<FileCategory, string>> =
  Object.freeze(
    new Map([
      [XMindCategory, "思维导图"],
      [DWGCategory, "CAD"],
      [DXFCategory, "CAD"],
      [ModelCategory, "3D模型"],
      [VideoCategory, "视频"],
      [AudioCategory, "音频"],
      [ImageCategory, "图片"],
      [PDFCategory, "PDF"],
      [MarkdownCategory, "MD文档"],
      [JSONCategory, "JSON"],
      [XMLCategory, "XML"],
      [OfficeCategory, "OFFICE"],
      [CompressionCategory, "压缩包"],
      [TextCategory, "文本"],
      [SphereImageCategory, "全景图"],
      [CSVCategory, "数据"],
      [UnknownCategory, "未知"],
    ]),
  );

/**
 * `@photo-sphere-viewer` 中文界面语言包，作为组件 `viewerOptions.lang` 的默认值
 *
 * @see https://photo-sphere-viewer.js.org/guide/config.html#lang
 */
export const PHOTO_SPHERE_VIEWER_LANG_CN: Record<string, string> =
  Object.freeze({
    zoom: "缩放",
    zoomOut: "放大",
    zoomIn: "缩小",
    moveUp: "向上",
    moveDown: "向下",
    moveLeft: "向左",
    moveRight: "向右",
    description: "描述",
    download: "下载",
    fullscreen: "全屏",
    loading: "加载中...",
    menu: "菜单",
    close: "关闭",
    twoFingers: "使用两根手指进行导航",
    ctrlZoom: "使用 Ctrl + 鼠标滚轮缩放图像",
    loadError: "全景图无法加载",
    webglError: "你的浏览器不支持 WebGL",
  });

/**
 * `viewerjs` 默认工具栏按钮配置，作为 `ImageViewer` 组件 `viewerOptions.toolbar` 的默认值
 *
 * @see https://github.com/fengyuanchen/viewerjs#toolbar
 */
export const DEFAULT_VIEWER_JS_TOOLBAR: Viewer.ToolbarOptions = Object.freeze({
  flipHorizontal: true,
  flipVertical: true,
  next: false,
  oneToOne: true,
  play: false,
  prev: false,
  reset: true,
  rotateLeft: true,
  rotateRight: true,
  zoomIn: true,
  zoomOut: true,
});

/**
 * `dxf-viewer` 查看器默认配置，作为 `DxfViewer` 组件 `viewerOptions` 的默认值。
 *
 * @see https://github.com/vagran/dxf-viewer/blob/master/docs/api.md#DxfViewer.DefaultOptions
 */
export const DEFAULT_DXF_VIEWER_OPTIONS: DxfViewerOptions = Object.freeze({
  autoResize: true,
  colorCorrection: true,
  sceneOptions: {
    wireframeMesh: true,
  },
});

/**
 * `libarchive.js` worker 脚本的国际 CDN 地址（jsDelivr）。
 *
 * @see https://www.npmjs.com/package/libarchive.js
 */
export const LIBARCHIVE_CDN_WORKER_URL =
  "https://cdn.jsdelivr.net/npm/libarchive.js@2.0.2/dist/worker-bundle.js" as const;

/**
 * `libarchive.js` worker 脚本的国内镜像 CDN 地址（jsdmirror）。
 *
 * @see https://www.npmjs.com/package/libarchive.js
 */
export const LIBARCHIVE_CN_CDN_WORKER_URL =
  "https://cdn.jsdmirror.com/npm/libarchive.js@2.0.2/dist/worker-bundle.js" as const;

/**
 * `@missing-elements/pdfjs-viewer` 运行资源的国际 CDN 地址集合（jsDelivr）
 *
 * @see https://missing-elements.github.io/pdfjs-viewer/#attributes
 */
export const PDFJS_VIEWER_CDN_OPTIONS: PdfjsViewerAttributes = Object.freeze({
  localeSrcTemplate:
    "https://cdn.jsdelivr.net/gh/mozilla-l10n/firefox-l10n@main/{locale}/toolkit/toolkit/pdfviewer/viewer.ftl",
  workSrc:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/pdf.worker.min.mjs",
  rendererSrc:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/pdf.renderer.min.mjs",
  pdfjsLibSrc:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/pdf.mjs",
  sandboxBundleUrl:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/pdf.sandbox.mjs",
  viewerSrc:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/viewer.mjs",
  viewerCssSrc:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/viewer.css",
  themeCssSrc:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/paper-and-ink.css",
  wasmUrl:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/wasm/",
  imageResourcesUrl:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/images/",
  iccUrl:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/iccs/",
  cMapUrl:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/cmaps/",
  standardFontDataUrl:
    "https://cdn.jsdelivr.net/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/standard_fonts/",
});

/**
 * `@missing-elements/pdfjs-viewer` 运行资源的国内镜像 CDN 地址集合（jsdmirror）
 *
 * @see https://missing-elements.github.io/pdfjs-viewer/#attributes
 */
export const PDFJS_VIEWER_CN_CDN_OPTIONS: PdfjsViewerAttributes = Object.freeze(
  {
    localeSrcTemplate:
      "https://cdn.jsdmirror.com/gh/mozilla-l10n/firefox-l10n@main/{locale}/toolkit/toolkit/pdfviewer/viewer.ftl",
    workSrc:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/pdf.worker.min.mjs",
    rendererSrc:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/pdf.renderer.min.mjs",
    pdfjsLibSrc:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/pdf.mjs",
    sandboxBundleUrl:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/pdf.sandbox.mjs",
    viewerSrc:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/viewer.mjs",
    viewerCssSrc:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/viewer.css",
    themeCssSrc:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/paper-and-ink.css",
    wasmUrl:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/wasm/",
    imageResourcesUrl:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/images/",
    iccUrl:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/iccs/",
    cMapUrl:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/cmaps/",
    standardFontDataUrl:
      "https://cdn.jsdmirror.com/npm/@missing-elements/pdfjs-viewer@4.6.1/dist/standard_fonts/",
  },
);

/**
 * `@missing-elements/pdfjs-viewer` 界面语言代码（`zh-CN`）
 *
 * @see https://missing-elements.github.io/pdfjs-viewer/#attr-locale
 */
export const PDFJS_VIEWER_CN_LOCALE = "zh-CN" as const;

/** 生成随机文件名的 nanoid 生成器，字符集为数字与大小写英文字母 */
export const filenameNanoid = customAlphabet(
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
);

/** 离散式全局消息提示实例（`createDiscreteApi`），已配置亮色主题；无需包裹 `n-message-provider` 即可在组件外部调用 `success` / `error` / `info` 等方法 */
export const { message } = createDiscreteApi(["message"], {
  configProviderProps: {
    theme: lightTheme,
  },
});
