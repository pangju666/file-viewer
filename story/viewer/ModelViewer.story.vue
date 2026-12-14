<script setup lang="ts">
import { logEvent } from "histoire/client";
import ModelViewer from "@/components/viewer/ModelViewer.vue";

// 与 test/viewer/model-viewer.test.ts 里的 modelFixtures 保持一致
const modelFixtures = [
  {
    name: "Male",
    filename: "male02.obj",
    mimeType: "model/obj",
    source: "https://threejs.org/examples/models/obj/male02/male02.obj",
  },
  {
    name: "Slotted Disk",
    filename: "slotted_disk.stl",
    mimeType: "model/x.stl-binary",
    source: "https://threejs.org/examples/models/stl/ascii/slotted_disk.stl",
  },
  {
    name: "Astronaut",
    filename: "Astronaut.glb",
    mimeType: "model/gltf-binary",
    source: "https://modelviewer.dev/shared-assets/models/Astronaut.glb",
  },
  {
    name: "Reflective Sphere",
    filename: "reflective-sphere.gltf",
    mimeType: "model/gltf+json",
    source:
      "https://modelviewer.dev/shared-assets/models/reflective-sphere.gltf",
  },
  {
    name: "sample-point-cloud-100k-binary",
    filename: "sample-point-cloud-100k-binary.ply",
    extension: "ply",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/ply/sample-point-cloud-100k-binary.ply",
  },
  {
    name: "sample-model-ascii-usda",
    filename: "sample-model-ascii-usda.usdz",
    mimeType: "model/vnd.usdz+zip",
    extension: "usdz",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/usdz/sample-model-ascii-usda.usdz",
  },
  {
    name: "sample-model-ascii",
    filename: "sample-model-ascii.fbx",
    extension: "fbx",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/fbx/sample-model-ascii.fbx",
  },
];

const missingSrc =
  "https://modelviewer.dev/shared-assets/models/not-exists.glb";

const onReady = (): void => logEvent("ready", undefined);
const onProgress = (loadingProgress: number): void =>
  logEvent("progress", loadingProgress);
const onError = (error?: Error, errorMessage?: string): void =>
  logEvent("error", error ?? errorMessage);
</script>

<template>
  <Story title="ModelViewer 3D 模型预览">
    <Variant
      v-for="model in modelFixtures"
      :key="model.filename"
      :title="`${model.name}（${model.filename}，${model?.mimeType ?? model?.extension}）`"
    >
      <model-viewer
        :src="{
          url: model.source,
          mimeType: model.mimeType,
          extension: model?.extension,
        }"
        style="display: block; width: 100%; height: 520px"
        @ready="onReady"
        @progress="onProgress"
        @error="onError"
      />
    </Variant>

    <Variant title="字符串地址（不推断 extension）">
      <model-viewer
        :src="modelFixtures[0].source"
        style="display: block; width: 100%; height: 520px"
        @ready="onReady"
        @progress="onProgress"
        @error="onError"
      />
    </Variant>

    <Variant title="隐藏进度条（showProgressBar = false）">
      <model-viewer
        :src="{
          url: modelFixtures[0].source,
          mimeType: modelFixtures[0]?.mimeType,
        }"
        :show-progress-bar="false"
        style="display: block; width: 100%; height: 520px"
        @ready="onReady"
        @progress="onProgress"
        @error="onError"
      />
    </Variant>

    <Variant title="隐藏工具栏（showToolBar = false）">
      <model-viewer
        :src="{
          url: modelFixtures[0].source,
          mimeType: modelFixtures[0].mimeType,
        }"
        :show-tool-bar="false"
        style="display: block; width: 100%; height: 520px"
        @ready="onReady"
        @progress="onProgress"
        @error="onError"
      />
    </Variant>

    <Variant title="透传 viewerAttributes（自动环绕 + WebGL）">
      <model-viewer
        :src="{
          url: modelFixtures[0].source,
          mimeType: modelFixtures[0].mimeType,
        }"
        :viewer-attributes="{ engine: 'WebGL', cameraAutoOrbit: true }"
        style="display: block; width: 100%; height: 520px"
        @ready="onReady"
        @progress="onProgress"
        @error="onError"
      />
    </Variant>

    <Variant title="地址为空（viewerready 后抛 error）">
      <model-viewer
        src=""
        style="display: block; width: 100%; height: 320px"
        @ready="onReady"
        @progress="onProgress"
        @error="onError"
      />
    </Variant>

    <Variant title="模型加载失败（modelerror）">
      <model-viewer
        :src="missingSrc"
        style="display: block; width: 100%; height: 520px"
        @ready="onReady"
        @progress="onProgress"
        @error="onError"
      />
    </Variant>
  </Story>
</template>
