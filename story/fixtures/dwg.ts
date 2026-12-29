import type { FileItem } from "@/types/common.ts";
import dwgFile1 from "../assets/dwg/gear_pump_subassy.dwg?url";
import dwgFile2 from "../assets/dwg/robot_handling_cell.dwg?url";
import dwgFile3 from "../assets/dwg/tablet.dwg?url";
import dwgFile4 from "../assets/dwg/visualization_-_conference_room.dwg?url";

export const dwgFixtures: FileItem[] = [
  {
    name: "齿轮泵子部件（AutoCAD Mechanical 2023样例文件）",
    originalName: "gear_pump_subassy.dwg",
    mimeType: "image/vnd.dwg",
    source: dwgFile1,
  },
  {
    name: "机器人处理单元（AutoCAD Mechanical 2023样例文件）",
    originalName: "robot_handling_cell.dwg",
    mimeType: "image/vnd.dwg",
    source: dwgFile2,
  },
  {
    name: "数字化仪（适用于AutoCAD 2010及更高版本）",
    originalName: "tablet.dwg",
    mimeType: "image/vnd.dwg",
    source: dwgFile3,
  },
  {
    name: "可视化 — 会议室（适用于AutoCAD 2010及更高版本）",
    originalName: "visualization_-_conference_room.dwg",
    mimeType: "image/vnd.dwg",
    source: dwgFile4,
  },
];
