import { utf8Charset } from "@/utils/constants";
import type { UrlWithFileEncoding, UrlWithMimeType } from "@/types/file.ts";
import { isNotNil, isString } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";

export function getFileUrl(
  src: UrlWithFileEncoding | UrlWithMimeType | string,
): string | null {
  if (isNotBlankString(src)) {
    return src;
  } else if (isNotBlankString(src?.url)) {
    return src?.url;
  } else {
    return null;
  }
}

export function hasFileUrl(
  src: UrlWithFileEncoding | UrlWithMimeType | string,
): boolean {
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
