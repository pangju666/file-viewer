export const markdownMimType = "text/x-web-markdown";

export const dxfMimeType = "image/vnd.dxf";

export const pdfMimeType = "application/pdf";

export const jsonMimeType = "application/json";

export const m3u8MimeType = "application/x-mpegurl";

export const supportedOfficeMimeTypes = [
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/msword",
  "application/vnd.ms-excel",
  "application/vnd.ms-powerpoint",
];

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

export const supportedVideoMimeTypes = [
  "video/mp4",
  "video/webm",
  m3u8MimeType,
];

export const supportedModelTypes = [
  "model/gltf-binary",
  "model/gltf+json",
  "model/obj",
  "model/x.stl-binary",
  "model/vnd.usda",
  "model/vnd.usdz+zip",
];

export const textMimeTypePrefix = "text/";

export const markdownExtensions = ["md", "markdown", "markdn", "mdown"];

export const utf8Charset = "utf-8";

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
};
