import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import dts from "unplugin-dts/vite";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { playwright } from "@vitest/browser-playwright";

const packageConfig = createRequire(import.meta.url)("./package.json") as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const externalPackages = [
  ...Object.keys(packageConfig.dependencies ?? {}),
  ...Object.keys(packageConfig.peerDependencies ?? {}),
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
  "pdfjs-viewer-element",
]);

const browserProject = (
  name: string,
  browser: "chromium" | "firefox" | "webkit",
  headless: boolean = true,
) => ({
  test: {
    name,
    include: ["test/browser/**/*.test.ts"],
    browser: {
      enabled: true,
      headless: headless,
      provider: playwright({}),
      instances: [{ browser, name: browser }],
    },
  },
});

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
  test: {
    globals: true,
    clearMocks: true,
    restoreMocks: true,
    projects: [
      {
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["test/unit/**/*.test.ts"],
          exclude: ["test/browser/**"],
          setupFiles: ["test/unit/setup.ts"],
        },
      },
      browserProject("browser-chromium", "chromium"),
      browserProject("browser-firefox", "firefox"),
      browserProject("browser-webkit", "webkit"),
    ],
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
