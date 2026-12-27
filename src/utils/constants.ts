import { difference } from "es-toolkit/array";
import type { FileCategory } from "@/types/common.ts";
import { customAlphabet } from "nanoid";

/** Markdown 文件的 MIME 类型列表。 */
export const markdownMimTypes: string[] = Object.freeze([
  "text/markdown",
  "text/x-markdown",
  "text/x-web-markdown",
]) as string[];

/** Markdown 文件扩展名列表。 */
export const markdownExtensions: string[] = Object.freeze([
  "md",
  "markdown",
  "markdn",
  "mdown",
]) as string[];

/** XMIND 文件的 MIME 类型列表。 */
export const xmindMimeTypes: string[] = Object.freeze([
  "application/vnd.xmind.workbook",
]) as string[];

/** XMIND 文件扩展名列表。 */
export const xmindExtensions: string[] = Object.freeze(["xmind"]) as string[];

/** XML 文件的 MIME 类型列表。 */
export const xmlMimeTypes: string[] = Object.freeze([
  "application/xml",
  "text/xml",
]) as string[];

/** XML 文件扩展名列表。 */
export const xmlExtensions: string[] = Object.freeze(["xml"]) as string[];

/** DXF 图纸的 MIME 类型列表。 */
export const dxfMimeTypes: string[] = Object.freeze([
  "image/vnd.dxf",
  "application/dxf",
]) as string[];

/** DXF 图纸的扩展名。 */
export const dxfExtension = "dxf" as const;

/** DWG 图纸的 MIME 类型列表。 */
export const dwgMimeTypes: string[] = Object.freeze([
  "image/vnd.dwg",
  "application/acad",
  "application/x-dwg",
  "application/x-autocad",
  "image/x-dwg",
]) as string[];

/** DWG 图纸的扩展名列表。 */
export const dwgExtensions = Object.freeze(["dwg"]) as string[];

/** PDF 文档的 MIME 类型。 */
export const pdfMimeType = "application/pdf" as const;

/** PDF 文档的扩展名。 */
export const pdfExtension = "pdf" as const;

/** OnlyOffice 可预览的 PDF / 电子文档类 MIME 类型列表。 */
export const onlyOfficeSupportedPdfMimeTypes: string[] = Object.freeze([
  pdfMimeType,
  "image/vnd.djvu",
  "image/x-djvu",
  "application/oxps",
  "application/vnd.ms-xpsdocument",
]) as string[];

/** OnlyOffice 可预览的 PDF / 电子文档类扩展名列表。 */
export const onlyOfficeSupportedPdfExtensions = Object.freeze([
  pdfExtension,
  "djvu",
  "ofd",
  "oxps",
  "pdf",
  "xps",
]) as string[];

/** JSON 文件的 MIME 类型列表。 */
export const jsonMimeTypes: string[] = Object.freeze([
  "application/json",
]) as string[];

/** JSON 文件的扩展名列表。 */
export const jsonExtensions: string[] = Object.freeze(["json"]) as string[];

/** HLS 播放列表的通用 MIME 类型列表。 */
export const hlsMimeTypes: string[] = Object.freeze([
  "application/vnd.apple.mpegurl",
  "audio/mpegurl",
]) as string[];

/** HLS 播放列表的扩展名列表。 */
export const hlsExtensions: string[] = Object.freeze([
  "m3u8",
  "m3u",
]) as string[];

/** 支持的音频 MIME 类型列表。 */
export const supportedAudioMimeTypes: string[] = Object.freeze([
  ...hlsMimeTypes,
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
export const supportedAudioExtensions: string[] = Object.freeze([
  ...hlsExtensions,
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
export const supportedVideoMimeTypes: string[] = Object.freeze([
  ...hlsMimeTypes,
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-m4v",
  "video/x-matroska",
  "video/matroska",
]) as string[];

/** 支持的视频扩展名列表。 */
export const supportedVideoExtensions: string[] = Object.freeze([
  ...hlsExtensions,
  "mp4",
  "mp4v",
  "m4v",
  "webm",
  "mkv",
  "mov",
  "qt",
]) as string[];

/** 支持的图片 MIME 类型列表。 */
export const supportedImageMimeTypes: string[] = Object.freeze([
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
export const supportedImageExtensions: string[] = Object.freeze([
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
export const gltfMimeTypes: string[] = Object.freeze([
  "model/gltf-binary",
  "model/gltf+json",
]) as string[];

/** glTF 模型（glb / gltf）的扩展名列表。 */
export const gltfExtensions: string[] = Object.freeze([
  "glb",
  "gltf",
]) as string[];

/** 支持的 3D 模型 MIME 类型列表。 */
export const supportedModelMimeTypes: string[] = Object.freeze([
  ...gltfMimeTypes,
  "model/obj",
  "model/x.stl-binary",
  "model/x.stl-ascii",
  "model/stl",
  "application/sla",
  "model/vnd.usda",
  "model/vnd.usdz+zip",
]) as string[];

/** Babylon.js 模型文件的扩展名。 */
export const babylonExtension = "babylon" as const;

/** Babylon Lite 支持的 3D 模型扩展名列表。 */
export const babylonLiteSupportedExtensions: string[] = Object.freeze([
  babylonExtension,
  ...gltfExtensions,
]) as string[];

/** 支持的 3D 模型扩展名列表。 */
export const supportedModelExtensions: string[] = Object.freeze([
  ...gltfExtensions,
  babylonExtension,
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
export const supportedCompressionMimeTypes: string[] = Object.freeze([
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
export const supportedCompressionExtensions: string[] = Object.freeze([
  "zip",
  "7z",
  "rar",
  "tar",
  "tgz",
  "gz",
]) as string[];

/** Word 文档的 MIME 类型列表（含普通文档与宏模板）。 */
export const microsoftWordMimeTypes: string[] = Object.freeze([
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/vnd.ms-word",
  "application/vnd.ms-word.document.macroenabled.12",
  "application/vnd.ms-word.template.macroenabled.12",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.template",
]) as string[];

/** Excel 表格的 MIME 类型列表（含普通表格与宏模板）。 */
export const microsoftExcelMimeTypes: string[] = Object.freeze([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/msexcel",
  "application/vnd.ms-excel",
  "application/vnd.ms-excel.sheet.binary.macroenabled.12",
  "application/vnd.ms-excel.sheet.macroenabled.12",
  "application/vnd.ms-excel.template.macroenabled.12",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.template",
]) as string[];

/** PowerPoint 演示文稿的 MIME 类型列表（含普通文稿、幻灯片与宏模板）。 */
export const microsoftPowerPointMimeTypes: string[] = Object.freeze([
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
export const microsoftVisioMimeTypes: string[] = Object.freeze([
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
export const microsoftOfficeMimeTypes: string[] = Object.freeze([
  ...microsoftWordMimeTypes,
  ...microsoftExcelMimeTypes,
  ...microsoftPowerPointMimeTypes,
  ...microsoftVisioMimeTypes,
]) as string[];

/** 微软 Office 全文档族（Word / Excel / PowerPoint / Visio）扩展名汇总列表。 */
export const microsoftOfficeExtensions: string[] = Object.freeze([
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
export const onlyOfficeSupportedWordMimeTypes: string[] = Object.freeze([
  ...microsoftWordMimeTypes,
  "application/epub+zip",
  "application/x-fictionbook+xml",
  "application/x-fictionbook",
  "text/html",
  ...markdownMimTypes,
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
export const onlyOfficeSupportedCellMimeTypes: string[] = Object.freeze([
  ...microsoftExcelMimeTypes,
  "text/csv",
  "application/vnd.apple.numbers",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.spreadsheet-template",
  "application/vnd.sun.xml.calc",
]) as string[];

/** OnlyOffice 支持的演示文稿类 MIME 类型列表（含 ODP 等）。 */
export const onlyOfficeSupportedSlideMimeTypes: string[] = Object.freeze([
  ...microsoftPowerPointMimeTypes,
  "application/vnd.oasis.opendocument.presentation",
  "application/vnd.oasis.opendocument.presentation-flat-xml",
  "application/vnd.oasis.opendocument.presentation-template",
  "application/vnd.apple.keynote",
  "application/vnd.sun.xml.impress",
]) as string[];

/** OnlyOffice 支持的 Visio 图纸类 MIME 类型列表。 */
export const onlyOfficeSupportedDiagramMimeTypes: string[] = Object.freeze(
  difference(microsoftVisioMimeTypes, [
    "application/vnd.visio",
    "application/vnd.ms-visio",
  ]),
) as string[];

/** OnlyOffice 支持的全部 Office 文档族（Word / Cell / Slide / Diagram）MIME 类型汇总列表。 */
export const onlyOfficeSupportedOfficeMimeTypes: string[] = Object.freeze([
  ...onlyOfficeSupportedWordMimeTypes,
  ...onlyOfficeSupportedCellMimeTypes,
  ...onlyOfficeSupportedSlideMimeTypes,
  ...onlyOfficeSupportedDiagramMimeTypes,
]) as string[];

/** OnlyOffice 支持的全部 Office 文档族扩展名汇总列表。 */
export const onlyOfficeSupportedOfficeExtensions = Object.freeze([
  ...microsoftOfficeExtensions,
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
export const textExtensions: string[] = Object.freeze([
  "text",
  "txt",
  "log",
  "csv",
]) as string[];

/** UTF-8 字符集标识。 */
export const utf8Charset = "utf-8" as const;

/** MIME 类型到文件扩展名的映射表。 */
export const mimeTypeExtensionMap: Readonly<Map<string, string>> =
  Object.freeze(
    new Map([
      ["application/xml", "xml"],
      ["text/xml", "xml"],
      ["text/csv", "csv"],
      [pdfMimeType, "pdf"],
      ["application/json", "json"],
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
export const CategoryLabelMap: Readonly<Map<FileCategory, string>> =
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
      [UnknownCategory, "未知"],
    ]),
  );

/** 生成随机文件名的 nanoid 生成器，字符集为数字与大小写英文字母 */
export const filenameNanoid = customAlphabet(
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
);
