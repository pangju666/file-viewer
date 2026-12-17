import type { FileItem } from "@/types/common.ts";

export const modelFixtures: FileItem[] = [
  {
    name: "sample-model-high-poly-binary",
    originalName: "sample-model-high-poly-binary.stl",
    mimeType: "model/stl",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/stl/sample-model-high-poly-binary.stl",
    size: 26214484,
  },
  {
    name: "sample-model-positions-only",
    originalName: "sample-model-positions-only.obj",
    mimeType: "model/obj",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/obj/sample-model-positions-only.obj",
    size: 1729421,
  },
  {
    name: "sample-model-embedded",
    originalName: "sample-model-embedded.gltf",
    mimeType: "model/gltf+json",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/gltf/sample-model-embedded.gltf",
    size: 177797,
  },
  {
    name: "sample-medium-poly",
    originalName: "sample-medium-poly.glb",
    mimeType: "model/gltf-binary",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/glb/sample-medium-poly.glb",
    size: 922752,
  },
  {
    name: "sample-point-cloud-100k-binary",
    originalName: "sample-point-cloud-100k-binary.ply",
    mimeType: "application/octet-stream",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/ply/sample-point-cloud-100k-binary.ply",
    size: 2700329,
  },
  {
    name: "sample-multi-object-colors",
    originalName: "sample-multi-object-colors.3mf",
    mimeType: "model/3mf",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/3mf/sample-multi-object-colors.3mf",
    size: 22754,
  },
  {
    name: "ssample-model-ascii-usda",
    originalName: "sample-model-ascii-usda.usdz",
    mimeType: "model/vnd.usdz+zip",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/usdz/sample-model-ascii-usda.usdz",
    size: 304025,
  },
  {
    name: "sample-model",
    originalName: "sample-model.dae",
    mimeType: "model/vnd.collada+xml",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/dae/sample-model.dae",
    size: 314531,
  },
  {
    name: "sample-model",
    originalName: "sample-model.off",
    mimeType: "application/octet-stream",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/off/sample-model.off",
    size: 28072,
  },
  {
    name: "sample-model-ascii",
    originalName: "sample-model-ascii.fbx",
    mimeType: "application/octet-stream",
    source:
      "https://pnb-freetoolsforweb.s3.us-east-2.amazonaws.com/samples/3d/fbx/sample-model-ascii.fbx",
    size: 686230,
  },
];
