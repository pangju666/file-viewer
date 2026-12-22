import type { FileItem } from "@/types/common.ts";
import Dxf2D from "../assets/dxf/2d.DXF?url";
import Dxf3D from "../assets/dxf/3d.DXF?url";
import DemoDXF from "../assets/dxf/demo.DXF?url";
import ApiCw750DetailsDxf from "../assets/dxf/api-cw750-details.dxf?url";

export const dxfFixtures: FileItem[] = [
  {
    name: "DEMO",
    originalName: "demo.dxf",
    mimeType: "image/vnd.dxf",
    source: DemoDXF,
  },
  {
    name: "Api Cw750 Details",
    originalName: "api-cw750-details.dxf",
    mimeType: "image/vnd.dxf",
    source: ApiCw750DetailsDxf,
  },
  {
    name: "2D Demo",
    originalName: "2d.DXF",
    mimeType: "image/vnd.dxf",
    source: Dxf2D,
    size: 1128701,
  },
  {
    name: "3D Demo",
    originalName: "3D.DXF",
    mimeType: "image/vnd.dxf",
    source: Dxf3D,
    size: 331139,
  },
];
