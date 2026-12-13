import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import dts from "unplugin-dts/vite";
import { HstVue } from "@histoire/plugin-vue";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const pkg = createRequire(import.meta.url)("./package.json") as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const externalPkgs = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
];

const external = (id: string) => {
  if (/^node:/.test(id)) return true;
  if (/\.css$/.test(id)) return false;
  return externalPkgs.some((p) => id === p || id.startsWith(`${p}/`));
};

const videoJsElements = new Set([
  "video-player",
  "video-neutral-skin",
  "audio-player",
  "audio-skin",
  "media-i18n",
  "hls-audio",
  "hls-video",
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
          isCustomElement: (tag) =>
            videoJsElements.has(tag) || tag.startsWith("babylon-"),
        },
      },
    }),
    dts({
      tsconfigPath: "./tsconfig.build.json",
      include: ["src"],
      exclude: ["src/**/*.story.vue"],
      processor: "vue",
      entryRoot: "src",
      outDirs: "dist/types",
    }),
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
      },
    },
    minify: false,
    sourcemap: true,
  },
  histoire: {
    plugins: [HstVue()],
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
