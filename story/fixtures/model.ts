import type { FileItem } from "@/types/common.ts";

export type StoryFileItem = FileItem & {
  extension: string;
};

export const modelFixtures: StoryFileItem[] = [
  {
    name: "51,200 个三角形 • 二进制 • 环面结 66 × 69 × 32 mm • 2.6 MB",
    originalName: "sample-model-medium-poly-binary.stl",
    mimeType: "model/stl",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/stl/sample-model-high-poly-binary.stl",
    size: 2560084,
    extension: "stl",
  },
  {
    name: "1,024 个三角形 • ASCII • 环面结 65 × 68 × 32 mm • 259 KB",
    originalName: "sample-model-low-poly-ascii.stl",
    mimeType: "model/stl",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/stl/sample-model-low-poly-ascii.stl",
    size: 258568,
    extension: "stl",
  },
  {
    name: "51,200 个三角形 • 仅顶点位置（无法线、无 UV） • 1.7 MB",
    originalName: "sample-model-positions-only.obj",
    mimeType: "model/obj",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/obj/sample-model-positions-only.obj",
    size: 1729421,
    extension: "obj",
  },
  {
    name: "单文件，base64 内嵌缓冲区 + PNG • 4,096 个三角形 • 178 KB",
    originalName: "sample-model-embedded.gltf",
    mimeType: "model/gltf+json",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/gltf/sample-model-embedded.gltf",
    size: 177797,
    extension: "gltf",
  },
  {
    name: "51,200 个三角形 • 未压缩（可与 Draco 文件对比） • 923 KB",
    originalName: "sample-medium-poly.glb",
    mimeType: "model/gltf-binary",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/glb/sample-medium-poly.glb",
    size: 922752,
    extension: "glb",
  },
  {
    name: "点云：100,000 个点 • 二进制 • XYZ + 法线 + RGB • 2.7 MB",
    originalName: "sample-point-cloud-100k-binary.ply",
    mimeType: "application/octet-stream",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/ply/sample-point-cloud-100k-binary.ply",
    size: 2700329,
    extension: "ply",
  },
  {
    name: "点云：10,000 个点 • ASCII • XYZ + 法线 + RGB • 680 KB",
    originalName: "sample-point-cloud-10k-ascii.ply",
    mimeType: "application/octet-stream",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/ply/sample-point-cloud-10k-ascii.ply",
    size: 680239,
    extension: "ply",
  },
  {
    name: "3 个对象、3 种颜色（basematerials） • 2,248 个三角形 • 23 KB",
    originalName: "sample-multi-object-colors.3mf",
    mimeType: "model/3mf",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/3mf/sample-multi-object-colors.3mf",
    size: 22754,
    extension: "3mf",
  },
  {
    name: "文本 USD（usda）+ PNG 纹理 • 4,096 个三角形 • 可在 three.js USDZLoader 中打开 • 304 KB",
    originalName: "sample-model-ascii-usda.usdz",
    mimeType: "model/vnd.usdz+zip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/usdz/sample-model-ascii-usda.usdz",
    size: 304025,
    extension: "usdz",
  },
  {
    name: "二进制 USD（usdc）+ PNG 纹理 • 4,096 个三角形 • 110 KB",
    originalName: "sample-model-textured.usdz",
    mimeType: "model/vnd.usdz+zip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/usdz/sample-model-textured.usdz",
    size: 109546,
    extension: "usdz",
  },
  {
    name: "4,096 个三角形 • 法线 + UV • Phong 材质 • COLLADA 1.4.1 • 315 KB",
    originalName: "sample-model.dae",
    mimeType: "model/vnd.collada+xml",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/dae/sample-model.dae",
    size: 314531,
    extension: "dae",
  },
  {
    name: "1,024 个三角形 • 三角面 • 28 KB",
    originalName: "sample-model.off",
    mimeType: "application/octet-stream",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/off/sample-model.off",
    size: 28072,
    extension: "off",
  },
  {
    name: "4,096 个三角形 • ASCII FBX 7.4 • 法线、UV、Phong 材质 • 686 KB",
    originalName: "sample-model-ascii.fbx",
    mimeType: "application/octet-stream",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/fbx/sample-model-ascii.fbx",
    size: 686230,
    extension: "fbx",
  },
  {
    name: "4,096 个三角形 • 二进制 FBX 7.4 • 法线、UV、Phong 材质 • 482 KB",
    originalName: "sample-model-binary.fbx",
    mimeType: "application/octet-stream",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/fbx/sample-model-binary.fbx",
    size: 481644,
    extension: "fbx",
  },
];
