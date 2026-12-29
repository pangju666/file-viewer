import type { FileItem } from "@/types/common.ts";
import dxfFile1 from "../assets/dxf/Color Trees Plan.dxf?url";
import dxfFile2 from "../assets/dxf/Stationary Ramp With Reception.dxf?url";
import dxfFile3 from "../assets/dxf/Storefront Entrance With Single, Double Doors, And Transom Panels Elevation.dxf?url";
import dxfFile4 from "../assets/dxf/Two landscape rocks on an irregular bed.dxf?url";

export const dxfFixtures: FileItem[] = [
  {
    name: "模块化无障碍坡道 — 部件、平台和支腿",
    originalName: "stationary-ramp-with-reception.dxf",
    mimeType: "image/vnd.dxf",
    source: dxfFile2,
  },
  {
    name: "彩色树木平面 CAD 图块 — 45 个景观符号",
    originalName: "color-trees-plan.dxf",
    mimeType: "image/vnd.dxf",
    source: dxfFile1,
  },
  {
    name: "带有单门、双门和横梁面板的店面入口立面",
    originalName:
      "storefront-entrance-with-single-double-doors-and-transom-panels-elevation.dxf",
    mimeType: "image/vnd.dxf",
    source: dxfFile3,
  },
  {
    name: "不规则景石花坛中的两块岩石平面",
    originalName: "two-landscape-rocks-on-an-irregular-bed.dxf",
    mimeType: "image/vnd.dxf",
    source: dxfFile4,
  },
];
