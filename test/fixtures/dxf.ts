import type { FileItem } from "@/types/common.ts";
import TestDxfFile2D from "./2d.DXF?url";
import TestDxfFile3D from "./3d.DXF?url";

export const dxfFixtures: FileItem[] = [
  {
    name: "DEMO",
    originalName: "demo.dxf",
    mimeType: "image/vnd.dxf",
    source:
      "https://raw.githubusercontent.com/gdsestimating/three-dxf/refs/heads/master/sample/data/demo.dxf",
  },
  {
    name: "Api Cw750 Details",
    originalName: "api-cw750-details.dxf",
    mimeType: "image/vnd.dxf",
    source:
      "https://raw.githubusercontent.com/gdsestimating/dxf-parser/refs/heads/master/samples/data/api-cw750-details.dxf",
  },
  {
    name: "2D Demo",
    originalName: "2d.DXF",
    mimeType: "image/vnd.dxf",
    source: TestDxfFile2D,
    size: 1128701,
  },
  {
    name: "3D Demo",
    originalName: "3D.DXF",
    mimeType: "image/vnd.dxf",
    source: TestDxfFile3D,
    size: 331139,
  },
];
