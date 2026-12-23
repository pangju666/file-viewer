import { mimeTypeExtensionMap } from "@/utils/constants";
import type {
  DataSource,
  FileSource,
  ProgressCallback,
  UrlSource,
} from "@/types/common.ts";
import { isBlob, isFunction, isNil, isNotNil, isPromise } from "es-toolkit/predicate";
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

/**
 * 读取二进制来源为独立的 `ArrayBuffer`。
 *
 * - `Blob`：直接通过 `arrayBuffer()` 读取，不触发进度回调；
 * - 字符串地址：经 `fetch` 流式下载，按分块累计触发 `onProgress` 上报进度。
 *
 * 不做来源为空的判断，空源校验由调用方加载骨架负责；响应状态非 `ok` 或响应体不可读时，
 * 抛出 {@link FetchResponseError} 形态的 `{ status, text }`。
 *
 * @param source 文件来源，本地 `Blob` 或资源地址字符串
 * @param signal 可选中断信号，用于切换来源或组件卸载时取消在途请求
 * @param onProgress 可选下载进度回调，仅远程地址读取时触发；`processedSize` 为已读字节数，`totalSize` 为总字节数（响应未返回 `Content-Length` 时为 `NaN`）
 * @returns 与响应内部缓冲解耦的独立字节缓冲，可安全持有或结构化克隆
 */
export async function readSourceBytes(
  source: FileSource,
  signal?: AbortSignal,
  onProgress?: ProgressCallback,
): Promise<ArrayBuffer> {
  if (isBlob(source)) {
    return source.arrayBuffer();
  }

  const response = await fetch(source, { redirect: "error", signal });
  if (!response.ok) {
    throw { status: response.status, text: await response.text() };
  }

  const bytes = await readResponseBytesWithProgress(response, onProgress);
  if (isNil(bytes)) {
    throw { status: response.status, text: "无法读取响应内容" };
  }

  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  );
}
