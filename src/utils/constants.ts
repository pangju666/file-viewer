/** Markdown 文件的 MIME 类型。 */
export const markdownMimType = "text/x-web-markdown" as const;

/** DXF 图纸的 MIME 类型。 */
export const dxfMimeType = "image/vnd.dxf" as const;

/** PDF 文档的 MIME 类型。 */
export const pdfMimeType = "application/pdf" as const;

/** JSON 文件的 MIME 类型。 */
export const jsonMimeType = "application/json" as const;

/** HLS m3u8 播放列表的 MIME 类型。 */
export const m3u8MimeType = "application/x-mpegurl" as const;

/** 支持的 Office 文档 MIME 类型列表。 */
export const supportedOfficeMimeTypes = [
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.ms-powerpoint",
];

/** 支持的音频 MIME 类型列表。 */
export const supportedAudioMimeTypes = [
  "audio/mpeg",
  "audio/mp4",
  "audio/aac",
  "audio/ogg",
  "audio/wav",
  "audio/webm",
  "audio/opus",
  "audio/flac",
];

/** 支持的图片 MIME 类型列表。 */
export const supportedImageMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/bmp",
  "image/svg+xml",
  "image/webp",
  "image/avif",
  "image/x-icon",
];

/** 支持的视频 MIME 类型列表（含 HLS m3u8）。 */
export const supportedVideoMimeTypes = [
  "video/mp4",
  "video/webm",
  m3u8MimeType,
];

/** glTF 模型（glb / gltf）的 MIME 类型。 */
export const gltfMimeTypes = ["model/gltf-binary", "model/gltf+json"];

/** 支持的 3D 模型 MIME 类型列表。 */
export const supportedModelMimeTypes = [
  ...gltfMimeTypes,
  "model/obj",
  "model/x.stl-binary",
  "model/vnd.usda",
  "model/vnd.usdz+zip",
];

/** 支持的 3D 模型扩展名列表。 */
export const supportedModelExtensions = [
  "glb",
  "gltf",
  "stl",
  "obj",
  "usdz",
  "usda",
  "usd",
  "usdc",
  "ply",
  "splat",
  "spz",
];

/** 纯文本 MIME 类型前缀（`text/`）。 */
export const textMimeTypePrefix = "text/" as const;

/** Markdown 文件扩展名列表。 */
export const markdownExtensions = ["md", "markdown", "markdn", "mdown"];

/** 纯文本文件扩展名列表。 */
export const textExtensions = ["text", "txt"];

/** UTF-8 字符集标识。 */
export const utf8Charset = "utf-8" as const;

/** MIME 类型到文件扩展名的映射表。 */
export const mimeTypeExtensionMap: Readonly<Record<string, string>> = {
  [pdfMimeType]: "pdf",
  [jsonMimeType]: "json",
  [dxfMimeType]: "dxf",
  [markdownMimType]: "md",
  "model/gltf-binary": "glb",
  "model/gltf+json": "gltf",
  "model/obj": "obj",
  "model/x.stl-binary": "stl",
  "model/vnd.usda": "usd",
  "model/vnd.usdz+zip": "usdz",
  "video/mp4": "mp4",
  "video/webm": "webm",
  [m3u8MimeType]: "m3u8",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/webm": "webm",
  "audio/opus": "opus",
  "audio/flac": "flac",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "pptx",
  "application/msword": "doc",
  "application/vnd.ms-excel": "xls",
  "application/vnd.ms-powerpoint": "ppt",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "image/svg+xml": "svg",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/x-icon": "ico",
} as const;
