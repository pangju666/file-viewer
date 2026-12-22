import type { FileItem } from "@/types/common.ts";
import Dwg1 from "../assets/dwg/gear_pump_subassy.dwg?url";
import Dwg2 from "../assets/dwg/robot_handling_cell.dwg?url";

export const dwgFixtures: FileItem[] = [
  {
    name: "齿轮泵子部件",
    originalName: "gear_pump_subassy.dwg",
    mimeType: "image/vnd.dwg",
    source: Dwg1,
  },
  {
    name: "机器人处理单元",
    originalName: "robot_handling_cell.dwg",
    mimeType: "image/vnd.dwg",
    source: Dwg2,
  },
];
