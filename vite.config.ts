import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon_logo.png", "logo.jpeg"],
      manifest: {
        name: "Memoir",
        short_name: "Memoir",
        description:
          "Every guest is a storyteller. A shared space for event memories.",
        theme_color: "#0a0a09",
        background_color: "#0a0a09",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/icon_logo.png",
            sizes: "103x122",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icon_logo.png",
            sizes: "103x122",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,ico,png,jpeg,jpg,woff2}"],
        navigateFallback: "/index.html",
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/picsum\.photos\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "demo-images",
              expiration: {
                maxEntries: 400,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    host: true,
  },
});