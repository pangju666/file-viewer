import type { FileItem } from "@/types/common.ts";
import glb from "../assets/model/sample-medium-poly.glb?url";
import dae from "../assets/model/sample-model.dae?url";
import off from "../assets/model/sample-model.off?url";
import fbx from "../assets/model/sample-model-ascii.fbx?url";
import usdz from "../assets/model/sample-model-ascii-usda.usdz?url";
import gltf from "../assets/model/sample-model-embedded.gltf?url";
import stl from "../assets/model/sample-model-high-poly-binary.stl?url";
import obj from "../assets/model/sample-model-positions-only.obj?url";
import fm3 from "../assets/model/sample-multi-object-colors.3mf?url";
import ply from "../assets/model/sample-point-cloud-100k-binary.ply?url";

export const modelFixtures: FileItem[] = [
  {
    name: "sample-model-high-poly-binary",
    originalName: "sample-model-high-poly-binary.stl",
    mimeType: "model/stl",
    source: stl,
    size: 26214484,
  },
  {
    name: "sample-model-positions-only",
    originalName: "sample-model-positions-only.obj",
    mimeType: "model/obj",
    source: obj,
    size: 1729421,
  },
  {
    name: "sample-model-embedded",
    originalName: "sample-model-embedded.gltf",
    mimeType: "model/gltf+json",
    source: gltf,
    size: 177797,
  },
  {
    name: "sample-medium-poly",
    originalName: "sample-medium-poly.glb",
    mimeType: "model/gltf-binary",
    source: glb,
    size: 922752,
  },
  {
    name: "sample-point-cloud-100k-binary",
    originalName: "sample-point-cloud-100k-binary.ply",
    mimeType: "application/octet-stream",
    source: ply,
    size: 2700329,
  },
  {
    name: "sample-multi-object-colors",
    originalName: "sample-multi-object-colors.3mf",
    mimeType: "model/3mf",
    source: fm3,
    size: 22754,
  },
  {
    name: "ssample-model-ascii-usda",
    originalName: "sample-model-ascii-usda.usdz",
    mimeType: "model/vnd.usdz+zip",
    source: usdz,
    size: 304025,
  },
  {
    name: "sample-model",
    originalName: "sample-model.dae",
    mimeType: "model/vnd.collada+xml",
    source: dae,
    size: 314531,
  },
  {
    name: "sample-model",
    originalName: "sample-model.off",
    mimeType: "application/octet-stream",
    source: off,
    size: 28072,
  },
  {
    name: "sample-model-ascii",
    originalName: "sample-model-ascii.fbx",
    mimeType: "application/octet-stream",
    source: fbx,
    size: 686230,
  },
];
