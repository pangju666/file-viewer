<script setup lang="ts">
import { logEvent } from "histoire/client";
import ImageViewer from "@/components/viewer/ImageViewer.vue";

// 无效地址，用于演示 error 分支
const brokenImage = "https://example.invalid/broken.png";

const imageFixtures = [
  {
    name: "Monalisa 1200x1200",
    type: "图像",
    filename: "monalisa-1200x1200.jpg",
    mimeType: "image/jpeg",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    source: "https://disk.sample.cat/samples/jpg/monalisa-1200x1200.jpg",
    createTime: new Date(),
    size: 10000000,
    descriptions: [
      {
        name: "描述",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      {
        name: "描述2",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
  },
  {
    name: "Monalisa 1200x1200",
    type: "图像",
    filename: "monalisa-1200x1200.png",
    mimeType: "image/png",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    source: "https://disk.sample.cat/samples/png/monalisa-1200x1200.png",
    createTime: new Date(),
    size: 10000000,
    descriptions: [
      {
        name: "描述",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      {
        name: "描述2",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
  },
  {
    name: "Animated Earth",
    type: "图像",
    filename: "earth.gif",
    mimeType: "image/gif",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    source: "https://disk.sample.cat/samples/gif/earth.gif",
    createTime: new Date(),
    size: 10000000,
    descriptions: [
      {
        name: "描述",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      {
        name: "描述2",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
  },
  {
    name: "Hugging Face",
    type: "图像",
    filename: "hugging-face.svg",
    mimeType: "image/svg+xml",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    source: "https://disk.sample.cat/samples/svg/hugging-face.svg",
    createTime: new Date(),
    size: 10000000,
    descriptions: [
      {
        name: "描述",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      {
        name: "描述2",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
  },
  {
    name: "Monalisa 1200x1200",
    type: "图像",
    filename: "monalisa-1200x1200.webp",
    mimeType: "image/webp",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    source: "https://disk.sample.cat/samples/webp/monalisa-1200x1200.webp",
    createTime: new Date(),
    size: 10000000,
    descriptions: [
      {
        name: "描述",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      {
        name: "描述2",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
  },
  {
    name: "Monalisa 1200x1200",
    type: "图像",
    filename: "monalisa-1200x1200.tiff",
    mimeType: "image/tiff",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    source: "https://disk.sample.cat/samples/tiff/monalisa-1200x1200.tiff",
    createTime: new Date(),
    size: 10000000,
    descriptions: [
      {
        name: "描述",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      {
        name: "描述2",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
  },
  {
    name: "sample-image-1280x720",
    type: "图像",
    filename: "sample-image-1280x720.bmp",
    mimeType: "image/bmp",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/bmp/sample-image-1280x720.bmp",
    createTime: new Date(),
    size: 10000000,
    descriptions: [
      {
        name: "描述",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      {
        name: "描述2",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
  },
  {
    name: "sample-image-1920x1080",
    type: "图像",
    filename: "sample-image-1920x1080.avif",
    mimeType: "image/avif",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/avif/sample-image-1920x1080.avif",
    createTime: new Date(),
    size: 10000000,
    descriptions: [
      {
        name: "描述",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      {
        name: "描述2",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
  },
  {
    name: "sample-icon-multi-size",
    type: "图像",
    filename: "sample-icon-multi-size.ico",
    mimeType: "image/x-icon",
    cover: "https://07akioni.oss-cn-beijing.aliyuncs.com/07akioni.jpeg",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/images/ico/sample-icon-multi-size.ico",
    createTime: new Date(),
    size: 10000000,
    descriptions: [
      {
        name: "描述",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
      {
        name: "描述2",
        value: "测试用文件aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      },
    ],
  },
];

const onReady = (): void => logEvent("ready", undefined);
const onError = (error: Error | undefined): void => logEvent("error", error);
</script>

<template>
  <Story title="ImageViewer 图片预览">
    <Variant
      v-for="item in imageFixtures"
      :key="item.filename"
      :title="`${item.filename} · ${item.mimeType}`"
    >
      <div style="height: 420px">
        <image-viewer
          class="pangju-wh-100"
          :src="item.source"
          :title="item.name"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="无标题预览">
      <div style="height: 420px">
        <image-viewer
          class="pangju-wh-100"
          :src="imageFixtures[0].source"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>

    <Variant title="地址不可用（error 事件）">
      <div style="height: 420px">
        <image-viewer
          class="pangju-wh-100"
          :src="brokenImage"
          @ready="onReady"
          @error="onError"
        />
      </div>
    </Variant>
  </Story>
</template>
