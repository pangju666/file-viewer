import { MIME_TYPE_EXTENSION_MAP } from "@/utils/constants";
import type {
  BinarySource,
  DataSource,
  TextSource,
  UrlSource,
} from "@/types/common.ts";
import {
  isArrayBuffer,
  isBlob,
  isFunction,
  isNotNil,
  isPlainObject,
  isPromise,
} from "es-toolkit/predicate";
import { isFiniteNumber, isNotBlankString } from "@pangju666/utils/predicate";
import { OCTET_STREAM_MIME_TYPE } from "@pangju666/utils/file";
import { createDiscreteApi, lightTheme } from "naive-ui";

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

/**
 * 判断文本来源是否为空。
 *
 * - 本地 `Blob` / `ArrayBuffer` 视为非空；
 * - 来源对象中 `source` 为 `Blob` / `ArrayBuffer` / 非空字符串，或 `content` 为非空字符串时视为非空，两者都缺才判定为空；
 * - 字符串按非空串判断。
 *
 * @template T 来源对象类型
 * @param source 文本来源（字符串、`Blob`、`ArrayBuffer` 或来源对象）
 * @returns 来源为空时返回 `true`
 */
export function isEmptyTextSource<T extends TextSource>(
  source: string | Blob | ArrayBuffer | T,
) {
  if (isBlob(source) || isArrayBuffer(source)) {
    return false;
  }
  if (isPlainObject(source)) {
    const hasSource =
      isBlob(source.source) ||
      isArrayBuffer(source.source) ||
      isNotBlankString(source.source);
    const hasContent = isNotBlankString(source.content);
    return !hasSource && !hasContent;
  }
  return !isNotBlankString(source);
}

/**
 * 判断二进制来源是否为空。
 *
 * - 本地 `Blob` / `ArrayBuffer` 视为非空；
 * - 来源对象中 `source` 为 `Blob` / `ArrayBuffer` / 非空字符串时视为非空，三者都缺才判定为空；
 * - 字符串按非空串判断。
 *
 * @template T 来源对象类型
 * @param source 二进制来源（字符串、`Blob`、`ArrayBuffer` 或来源对象）
 * @returns 来源为空时返回 `true`
 */
export function isEmptyBinarySource<T extends BinarySource>(
  source: string | Blob | ArrayBuffer | T,
) {
  if (isBlob(source) || isArrayBuffer(source)) {
    return false;
  }
  if (isPlainObject(source)) {
    return (
      !isNotBlankString(source?.source) &&
      !isBlob(source?.source) &&
      !isArrayBuffer(source?.source)
    );
  }
  return !isNotBlankString(source);
}

/**
 * 计算已处理字节占总字节的百分比（`0–100`，向下取整并封顶 `100`）。
 *
 * @param processedSize 已处理字节数
 * @param totalSize 总字节数；非有限正数时无法计算进度
 * @returns 进度百分比；总大小不可用时返回 `NaN`，调用方需用 `Number.isNaN` 判断
 */
export function getProgressPercentage(
  processedSize: number,
  totalSize: number,
) {
  if (isFiniteNumber(totalSize) && totalSize > 0) {
    const percentage = (processedSize / totalSize) * 100;
    return Math.min(Math.floor(percentage), 100);
  }
  return NaN;
}

/**
 * 按分隔符解析单行 CSV 为字段数组：引号内的分隔符不作为分隔，连续两个双引号 `""` 转义为字面双引号。
 *
 * @param line 单行 CSV 文本（已按行拆分，不含换行符）
 * @param separator 字段分隔符（单字符，如 `","`、`"\t"`、`";"`）
 * @returns 解析后的字段数组，已剥离包裹引号并还原转义双引号
 */
export function parseCsvLine(line: string, separator: string): string[] {
  const fields: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;
  const length = line.length;

  while (i < length) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += char;
      i += 1;
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }

    if (char === separator) {
      fields.push(field);
      field = "";
      i += 1;
      continue;
    }

    field += char;
    i += 1;
  }

  fields.push(field);
  return fields;
}

export const { message } = createDiscreteApi(["message"], {
  configProviderProps: {
    theme: lightTheme,
  },
});
