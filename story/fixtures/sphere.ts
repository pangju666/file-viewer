import type { FileItem } from "@/types/common.ts";

export type StoryFileItem = FileItem & {
  extension: string;
};

export const imageFixtures: StoryFileItem[] = [
  {
    name: "全景图 示例文件",
    originalName: "sphere.jpg",
    mimeType: "image/jpeg",
    source: "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg",
    sphere: {
      description: "测试",
    },
    extension: "jpg",
  },
  {
    name: "全景图 Cubemap 示例文件",
    originalName: "sphere.jpg",
    mimeType: "image/jpeg",
    source: "https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg",
    sphere: {
      description: "测试",
      panorama: {
        left: "https://photo-sphere-viewer-data.netlify.app/assets/cubemap/px.jpg",
        front:
          "https://photo-sphere-viewer-data.netlify.app/assets/cubemap/nz.jpg",
        right:
          "https://photo-sphere-viewer-data.netlify.app/assets/cubemap/nx.jpg",
        back: "https://photo-sphere-viewer-data.netlify.app/assets/cubemap/pz.jpg",
        top: "https://photo-sphere-viewer-data.netlify.app/assets/cubemap/py.jpg",
        bottom:
          "https://photo-sphere-viewer-data.netlify.app/assets/cubemap/ny.jpg",
      },
    },
    extension: "jpg",
  },
];
