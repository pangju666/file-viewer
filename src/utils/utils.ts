import { utf8Charset } from "@/utils/constants";
import type { UrlWithFileEncoding, UrlWithMimeType } from "@/types/file.ts";
import { isString } from "es-toolkit";
import { isNotNil, isPlainObject } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";

export async function getResult<T>(
  value: T | Promise<T> | (() => T) | (() => Promise<T>),
): Promise<T> {
  if (typeof value === "function") {
    // eslint-disable-next-line no-useless-catch
    try {
      const result = (value as () => T | Promise<T>)();
      if (result instanceof Promise) {
        return await result;
      }
      return result as T;
    } catch (error) {
      throw error;
    }
  }

  if (value instanceof Promise) {
    return await value;
  }
  return value as T;
}

export function getFileUrl(
  src: UrlWithFileEncoding | UrlWithMimeType | string,
): string | null {
  if (isString(src) && isNotBlankString(src)) {
    return src;
  } else if (isPlainObject(src) && isNotBlankString(src?.url)) {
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
  if (isPlainObject(src) && isNotBlankString(src?.fileEncoding)) {
    return src.fileEncoding;
  }
  return defaultEncoding;
}
