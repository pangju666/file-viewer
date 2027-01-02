import { HstVue } from "@histoire/plugin-vue";
import { defineConfig } from "histoire";
import { pdfjsViewerData } from "@missing-elements/pdfjs-viewer/vite";

export default defineConfig({
  routerMode: "hash",
  theme: {
    title: "file-viewer 示例",
  },
  viteNodeInlineDeps: [/naive-ui/, /vueuc/, /@vicons\/ionicons5/],
  vite: {
    base: "/file-viewer/",
    resolve: {
      dedupe: ["three"],
    },
    plugins: [pdfjsViewerData()],
    optimizeDeps: {
      include: [
        "three",
        "dxf-viewer",
        "xmind-embed-viewer",
        "@mlightcad/libredwg-web",
        "@babylonjs/core",
        "@babylonjs/loaders",
        "@babylonjs/viewer",
        "viewerjs",
        "@photo-sphere-viewer/core",
        "@videojs/html/i18n",
        "@videojs/html/audio/player",
        "@videojs/html/audio/skin",
        "@videojs/html/media/hls-audio",
        "@videojs/html/video/player",
        "@videojs/html/video/neutral-skin",
        "@videojs/html/media/hls-video",
        "@onlyoffice/document-editor-vue",
        "md-editor-v3",
        "json5",
        "libarchive.js",
        "@file-type/cfbf",
        "@file-type/xml",
        "highlight.js",
        "@photo-sphere-viewer/cubemap-adapter",
        "@missing-elements/pdfjs-viewer",
      ],
    },
  },
  tree: {
    groups: [
      {
        id: "media",
        title: "多媒体",
      },
      {
        id: "text",
        title: "文本",
      },
      {
        id: "document",
        title: "文档",
      },
      {
        id: "cad",
        title: "CAD 图纸",
      },
      {
        id: "compression",
        title: "压缩文件",
      },
      {
        id: "data",
        title: "数据",
      },
      {
        id: "other",
        title: "其他",
      },
    ],
  },
  plugins: [HstVue()],
});
