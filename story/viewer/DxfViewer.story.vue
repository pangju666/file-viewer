<script setup lang="ts">
import { logEvent } from "histoire/client";
import DxfViewer from "@/components/viewer/DxfViewer.vue";
import TestDxfFile2D from "../test/fixtures/2d.DXF?url";
import TestDxfFile3D from "../test/fixtures/3D.DXF?url";
import RobotoLightItalic from "../test/fixtures/fonts/Roboto-LightItalic.ttf?url";
import NotoSansDisplay from "../test/fixtures/fonts/NotoSansDisplay-SemiCondensedLightItalic.ttf?url";
import HanaMinA from "../test/fixtures/fonts/HanaMinA.ttf?url";
import NanumGothic from "../test/fixtures/fonts/NanumGothic-Regular.ttf?url";

// 无效地址，用于演示 error 分支
const brokenDxf = "https://example.invalid/broken.dxf";

// 远程矢量图样本，与 test/viewer/dxf-viewer.test.ts 里的 remoteSamples 保持一致
const remoteSamples = [
  {
    name: "DEMO",
    filename: "demo.dxf",
    source:
      "https://raw.githubusercontent.com/gdsestimating/three-dxf/refs/heads/master/sample/data/demo.dxf",
  },
  {
    name: "Api Cw750 Details",
    filename: "api-cw750-details.dxf",
    source:
      "https://raw.githubusercontent.com/gdsestimating/dxf-parser/refs/heads/master/samples/data/api-cw750-details.dxf",
  },
];

// dxf-viewer 从字体文件的 name table 读取字体名，按 DXF 文本样式里的字体名匹配；
// 中文、韩文图纸需要对应字体，缺字时画布上的文字会退化成占位字符
const fonts: string[] = [
  RobotoLightItalic,
  NotoSansDisplay,
  HanaMinA,
  NanumGothic,
];

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error): void => logEvent("error", error);
const onProgress = (
  phase: "font" | "fetch" | "parse" | "prepare",
  processedSize: number,
  totalSize: number,
): void => logEvent("progress", { phase, processedSize, totalSize });
</script>

<template>
  <Story title="DxfViewer 图纸预览">
    <Variant title="二维图纸（图层列表 + 进度条）">
      <dxf-viewer
        :src="TestDxfFile2D"
        :fonts="fonts"
        style="height: 480px"
        @ready="onReady"
        @error="onError"
        @progress="onProgress"
      />
    </Variant>

    <Variant title="三维图纸">
      <dxf-viewer
        :src="TestDxfFile3D"
        :fonts="fonts"
        style="height: 480px"
        @ready="onReady"
        @error="onError"
        @progress="onProgress"
      />
    </Variant>

    <Variant title="仅图纸（隐藏图层列表）">
      <dxf-viewer
        :src="TestDxfFile2D"
        :fonts="fonts"
        :show-layer-list="false"
        style="height: 480px"
        @ready="onReady"
        @error="onError"
        @progress="onProgress"
      />
    </Variant>

    <Variant title="隐藏进度条">
      <dxf-viewer
        :src="TestDxfFile2D"
        :fonts="fonts"
        :show-progress-bar="false"
        style="height: 480px"
        @ready="onReady"
        @error="onError"
        @progress="onProgress"
      />
    </Variant>

    <Variant title="自定义图层侧栏宽度">
      <dxf-viewer
        :src="TestDxfFile2D"
        :fonts="fonts"
        :layer-list-width="400"
        style="height: 480px"
        @ready="onReady"
        @error="onError"
        @progress="onProgress"
      />
    </Variant>

    <Variant
      v-for="sample in remoteSamples"
      :key="sample.filename"
      :title="`远程图纸 ${sample.name}（${sample.filename}）`"
    >
      <dxf-viewer
        :src="sample.source"
        style="height: 480px"
        @ready="onReady"
        @error="onError"
        @progress="onProgress"
      />
    </Variant>

    <Variant title="加载失败（error 事件）">
      <dxf-viewer
        :src="brokenDxf"
        :fonts="fonts"
        style="height: 480px"
        @ready="onReady"
        @error="onError"
        @progress="onProgress"
      />
    </Variant>
  </Story>
</template>
