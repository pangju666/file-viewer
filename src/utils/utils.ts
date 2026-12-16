import { mimeTypeExtensionMap, utf8Charset } from "@/utils/constants";
import type {
  DataSource,
  ModelUrl,
  UrlWithFileEncoding,
  UrlWithMimeType,
} from "@/types/common.ts";
import {
  isFunction,
  isNotNil,
  isPromise,
  isString,
} from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { OCTET_STREAM_MIME_TYPE } from "@pangju666/utils/file";

/**
 * 从字符串或带 `url` 的对象中提取可访问的文件地址。
 *
 * @param src 资源地址（字符串或地址对象）
 * @returns 有效文件地址；无有效地址时返回 `undefined`
 */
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

/**
 * 判断是否存在有效的文件地址。
 *
 * @param src 资源地址（字符串或地址对象）
 * @returns 存在有效地址时返回 `true`
 */
export function hasFileUrl(
  src: UrlWithFileEncoding | UrlWithMimeType | string,
) {
  return isNotNil(getFileUrl(src));
}

/**
 * 读取文件编码：字符串源使用默认编码，对象取 `fileEncoding`，缺失时回退默认编码。
 *
 * @param src 资源地址（字符串或带编码的地址对象）
 * @param defaultEncoding 默认编码，默认 `utf-8`
 * @returns 文件编码
 */
export function getFileEncoding(
  src: UrlWithFileEncoding | string,
  defaultEncoding: string = utf8Charset,
) {
  if (isString(src)) {
    return defaultEncoding;
  }
  if (isNotBlankString(src?.fileEncoding)) {
    return src.fileEncoding;
  }
  return defaultEncoding;
}

/**
 * 根据 MIME 类型从映射表获取文件扩展名；忽略 `;` 后的参数与大小写。
 *
 * @param mimeType 文件 MIME 类型
 * @returns 对应扩展名；空值、`application/octet-stream` 或未命中时返回 `undefined`
 */
export function getExtensionByMimeType(mimeType?: string) {
  if (!isNotBlankString(mimeType) || mimeType === OCTET_STREAM_MIME_TYPE) {
    return undefined;
  }

  const baseMimeType = mimeType.split(";", 1)[0].trim().toLowerCase();
  if (baseMimeType === OCTET_STREAM_MIME_TYPE) {
    return undefined;
  }

  return mimeTypeExtensionMap[baseMimeType] ?? undefined;
}

/**
 * 判断 MIME 类型是否匹配；`expectedMimeType` 支持 `type/*` 通配；忽略 `;` 参数与大小写。
 *
 * @param mimeType 待判断的 MIME 类型
 * @param expectedMimeType 期望匹配的 MIME 类型（子类型可为 `*` 通配）
 * @returns 匹配时返回 `true`
 */
export function isMimeType(
  mimeType: string,
  expectedMimeType: string,
): boolean {
  const baseMimeType = mimeType.split(";")[0].trim().toLowerCase();
  const baseExpectedMimeType = expectedMimeType.trim().toLowerCase();

  if (baseMimeType === "" || baseExpectedMimeType === "") {
    return false;
  }

  const [mediaType, subtype] = baseExpectedMimeType.split("/");
  if (subtype === "*") {
    return baseMimeType.startsWith(`${mediaType}/`);
  }

  return baseMimeType === baseExpectedMimeType;
}

/**
 * 判断 MIME 类型是否命中列表中的任一项。
 *
 * @param mimeType 待判断的 MIME 类型
 * @param expectedMimeTypes 期望匹配的 MIME 类型列表
 * @returns 命中任一项时返回 `true`
 */
export function isAnyMimeType(
  mimeType: string,
  expectedMimeTypes: readonly string[],
): boolean {
  return expectedMimeTypes.some((expected) => isMimeType(mimeType, expected));
}

/**
 * 统一读取数据源：支持数组、Promise 或取值函数。
 *
 * - 取值函数：先调用函数得到结果；
 * - Promise：等待其解析；
 * - 数组：原样返回。
 *
 * 结果为 `null` / `undefined` 时兜底返回空数组，调用方无需再判空。
 *
 * @template T 列表项类型
 * @param value 数据源（数组、Promise 或无参取值函数）
 * @returns 解析后的列表项数组；结果为空时返回 `[]`
 */
export async function getData<T>(value: DataSource<T>): Promise<T[]> {
  const result = isFunction(value)
    ? (value as () => T[] | Promise<T[]>)()
    : value;

  if (isPromise(result)) {
    return (await result) ?? [];
  }

  return (result as T[]) ?? [];
}
