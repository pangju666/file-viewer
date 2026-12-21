import { mimeTypeExtensionMap, utf8Charset } from "@/utils/constants";
import type {
  DataSource,
  ProgressCallback,
  UrlSource,
  UrlWithFileEncodingSource,
  UrlWithMimeTypeAndExtensionSource,
} from "@/types/common.ts";
import {
  isFunction,
  isNil,
  isNotNil,
  isPlainObject,
  isPromise,
  isString,
} from "es-toolkit/predicate";
import { isNotBlankString } from "@pangju666/utils/predicate";
import { OCTET_STREAM_MIME_TYPE } from "@pangju666/utils/file";
import { getExtensionSync } from "@pangju666/utils/file";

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
 * 读取文件编码：字符串源使用默认编码，对象取 `fileEncoding`，缺失时回退默认编码。
 *
 * @param src 资源地址（字符串或带编码的地址对象）
 * @param defaultEncoding 默认编码，默认 `utf-8`
 * @returns 文件编码
 */
export function getFileEncoding(
  src: UrlWithFileEncodingSource | string,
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

  return mimeTypeExtensionMap.get(baseMimeType) ?? undefined;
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

/**
 * 解析资源的文件扩展名（小写、不含前导点）。
 *
 * 解析顺序：来源对象优先取 `mimeType` 映射表 → 显式 `extension` → `url` 后缀；
 * 字符串来源按后缀解析。全部缺失时返回 `undefined`。
 *
 * @param source 资源地址（字符串或带 MIME/扩展名/地址的来源对象）
 * @returns 小写、不含点的扩展名；无法解析时返回 `undefined`
 */
export function parseExtension(
  source: UrlWithMimeTypeAndExtensionSource | string,
) {
  let extension;

  if (isPlainObject(source)) {
    extension = getExtensionByMimeType(source?.mimeType);

    if (isNil(extension) && isNotBlankString(source?.extension)) {
      extension = source?.extension.startsWith(".")
        ? source?.extension.substring(1, source?.extension.length).toLowerCase()
        : source.extension.toLowerCase();
    }

    if (isNil(extension) && isNotBlankString(source?.url)) {
      extension = getExtensionSync(source?.url);
    }
  } else if (isNotBlankString(source)) {
    extension = getExtensionSync(source);
  }

  return extension;
}

/**
 * 流式读取响应体为字节数组，并按分块累计上报下载进度。
 * 响应体不可读（无可用 reader）时返回 `null`，由调用方按错误处理。
 *
 * @param response 成功响应
 * @param onProgress 进度回调：`processedSize` 为已读字节数，`totalSize` 为总字节数（未知为 `NaN`）
 * @returns 响应体字节数组；不可读时返回 `null`
 */
export async function readResponseBytesWithProgress(
  response: Response,
  onProgress?: ProgressCallback,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const reader = response.body?.getReader();
  if (isNil(reader)) {
    return null;
  }

  const contentLengthHeader = response.headers.get("Content-Length");
  const totalSize = isNotBlankString(contentLengthHeader)
    ? parseInt(contentLengthHeader, 10)
    : NaN;

  const chunks: Uint8Array[] = [];
  let receivedSize = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (isNil(value)) {
      continue;
    }
    chunks.push(value);
    receivedSize += value.length;
    onProgress?.(receivedSize, totalSize);
  }

  const all = new Uint8Array(receivedSize);
  let position = 0;
  for (const chunk of chunks) {
    all.set(chunk, position);
    position += chunk.length;
  }
  return all;
}
