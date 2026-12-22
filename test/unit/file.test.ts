import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { getMimeType } from "@pangju666/utils/file";
import { officeFixtures } from "../fixtures/office.ts";

/** 本地样本所在目录；远程 m3u8 无本地磁盘文件，不参与内容嗅探。 */
const DIR = resolve(process.cwd(), "test/assets/office");

// 仅保留本地二进制样本：`?url` 导入的资源为根相对路径，远程地址为完整 https URL
const localAudioFixtures = officeFixtures.filter(
  (f) => typeof f.source === "string" && f.source.startsWith("/test/assets"),
);

describe("样本 file-type 内容嗅探", () => {
  it.each(localAudioFixtures)(
    "$originalName：按文件头识别出规范 MIME",
    async ({ source, mimeType }) => {
      const fileName = (source as string).split("/").pop() ?? "";
      const buffer = await readFile(resolve(DIR, fileName));
      const bytes = new Uint8Array(buffer);
      const actualMime = await getMimeType(bytes);

      // 旧版二进制 Office（doc / xls / ppt）同为 CFB 复合文档，文件头魔数一致，
      // file-type 只能识别到通用的 `application/x-cfb`，无法进一步区分族类；
      // OOXML（docx / xlsx / pptx）为 zip 容器，可精确识别到规范 MIME。
      const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
      const cfbExtensions = ["doc", "xls", "ppt"];
      expect(actualMime).toBe(
        cfbExtensions.includes(extension) ? "application/x-cfb" : mimeType,
      );
    },
  );
});
