import { utf8Charset } from "@/utils/constants";
import type { UrlWithFileEncoding, UrlWithMimeType } from "@/types/file.ts";
import { isString } from "es-toolkit";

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

export function getSrcFromUrl(
  src: UrlWithFileEncoding | UrlWithMimeType | string,
) {
  if (isString(src)) {
    return src;
  }
  return src.url;
}

export function getFileEncodingFromUrl(
  src: UrlWithFileEncoding | string,
  defaultEncoding = utf8Charset,
) {
  if (isString(src)) {
    return utf8Charset;
  }
  if (src.fileEncoding) {
    return src.fileEncoding;
  }
  return defaultEncoding;
}
