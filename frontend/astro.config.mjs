// @ts-check
import { defineConfig } from "astro/config";

import svelte from "@astrojs/svelte";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { demoVideoAssetsIntegration } from "./src/lib/cms/demo-video-assets-integration.mjs";

// https://astro.build/config
export default defineConfig({
  site: "https://pawelryfiak.is-a.dev",
  base: "/",
  outDir:
    process.env.DEMO_VIDEO_TEST_BUILD === "true"
      ? "./.astro/demo-video-preview"
      : "./dist",
  i18n: {
    defaultLocale: "en",
    locales: ["en", "pl"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    svelte(),
    mdx(),
    demoVideoAssetsIntegration(),
    sitemap({
      i18n: {
        defaultLocale: "en",
        locales: {
          en: "en-GB",
          pl: "pl-PL",
        },
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
