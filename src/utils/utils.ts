import { mimeTypeExtensionMap, utf8Charset } from "@/utils/constants";
import type {
  ModelUrl,
  UrlWithFileEncoding,
  UrlWithMimeType,
} from "@/types/common.ts";
import { isNotNil, isString } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { OCTET_STREAM_MIME_TYPE } from "@pangju666/utils/file";

export function getFileUrl(
  src: UrlWithFileEncoding | UrlWithMimeType | ModelUrl | string,
) {
  if (isNotBlankString(src)) {
    return src;
  } else if (isNotBlankString(src?.url)) {
    return src?.url;
  } else {
    return undefined;
  }
}

export function hasFileUrl(
  src: UrlWithFileEncoding | UrlWithMimeType | string,
) {
  return isNotNil(getFileUrl(src));
}

export function getFileEncoding(
  src: UrlWithFileEncoding | string,
  defaultEncoding = utf8Charset,
) {
  if (isString(src)) {
    return defaultEncoding;
  }
  if (isNotBlankString(src?.fileEncoding)) {
    return src.fileEncoding;
  }
  return defaultEncoding;
}

export function getExtension(mimeType?: string) {
  if (!isNotBlankString(mimeType) || mimeType === OCTET_STREAM_MIME_TYPE) {
    return undefined;
  }

  const baseMimeType = mimeType.split(";", 1)[0].trim().toLowerCase();
  if (baseMimeType === OCTET_STREAM_MIME_TYPE) {
    return undefined;
  }

  return mimeTypeExtensionMap[baseMimeType] ?? undefined;
}
