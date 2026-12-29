import { MIME_TYPE_EXTENSION_MAP } from "@/utils/constants";
import type { DataSource, UrlSource } from "@/types/common.ts";
import { isFunction, isNotNil, isPromise } from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { OCTET_STREAM_MIME_TYPE } from "@pangju666/utils/file";

/**
 * 从字符串或带 `url` 的对象中提取可访问的文件地址。
 *
 * @param src 资源地址（字符串或地址对象）
 * @returns 有效文件地址；无有效地址时返回 `undefined`
 */
export function getFileUrl(src: UrlSource | string) {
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
export function hasFileUrl(src: UrlSource | string) {
  return isNotNil(getFileUrl(src));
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

  return MIME_TYPE_EXTENSION_MAP.get(baseMimeType) ?? undefined;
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
