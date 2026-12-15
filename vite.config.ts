import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import dts from "unplugin-dts/vite";
import { HstVue } from "@histoire/plugin-vue";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const packageConfig = createRequire(import.meta.url)("./package.json") as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const optionalRuntimePackages = [
  "@babylonjs/viewer",
  "@babylonjs/core",
  "@babylonjs/loaders",
  "@babylonjs/lite",
  "three",
  "@onlyoffice/document-editor-vue",
  "md-editor-v3",
  "vue3-json-viewer",
  "dxf-viewer",
  "viewerjs",
  "@videojs/html",
];

const externalPackages = [
  ...Object.keys(packageConfig.dependencies ?? {}),
  ...Object.keys(packageConfig.peerDependencies ?? {}),
  ...optionalRuntimePackages,
];

const external = (id: string) => {
  if (/^node:/.test(id)) return true;
  if (externalPackages.some((p) => id === p || id.startsWith(`${p}/`)))
    return true;
  if (/\.css$/.test(id)) return false;
  return false;
};

const customElements = new Set([
  "video-player",
  "video-neutral-skin",
  "audio-player",
  "audio-skin",
  "media-i18n",
  "hls-audio",
  "hls-video",
  "babylon-viewer",
]);

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
    },
  },
  css: {
    preprocessorOptions: {
      less: {
        javascriptEnabled: true,
        math: "always",
      },
    },
  },
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => customElements.has(tag),
        },
      },
    }),
    ...(process.env.HISTOIRE === "true"
      ? []
      : [
          dts({
            tsconfigPath: "./tsconfig.build.json",
            include: ["src"],
            exclude: ["src/**/*.story.vue"],
            processor: "vue",
            entryRoot: "src",
            outDirs: "dist/types",
          }),
        ]),
  ],
  build: {
    target: "esnext",
    outDir: "dist",
    emptyOutDir: true,
    lib: {
      entry: path("./src/index.ts"),
      fileName: (format) => (format === "es" ? "index.js" : "index.cjs"),
      formats: ["es", "cjs"],
      cssFileName: "file-viewer",
    },
    rolldownOptions: {
      external,
      output: {
        exports: "named",
        dynamicImportInCjs: false,
        codeSplitting: false,
      },
    },
    minify: false,
    sourcemap: false,
  },
  histoire: {
    plugins: [HstVue()],
    routerMode: "hash",
    theme: {
      title: "file-viewer 示例",
    },
    viteNodeInlineDeps: [/naive-ui/, /vueuc/, /@vicons\/ionicons5/],
    vite: {
      base: "/file-viewer",
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    include: ["test/**/*.test.ts"],
    setupFiles: ["test/setup.ts"],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,vue}"],
      exclude: [
        "src/**/*.story.vue",
        "src/**/*.d.ts",
        "src/**/index.ts",
        "src/types/**",
      ],
      reporter: ["text", "html"],
    },
  },
});
