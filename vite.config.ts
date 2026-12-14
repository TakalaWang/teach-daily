import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      manifest: false,
      injectRegister: "inline",
      workbox: {
        clientsClaim: true,
        // Activate the new cache without forcing an open exam to reload.
        skipWaiting: true,
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        globPatterns: [
          "index.html",
          "assets/*.{css,js}",
          "bank.json",
          "explanations.json",
          "*.png",
          "logo.svg",
          "manifest.webmanifest",
        ],
        navigateFallbackAllowlist: [/^\/(?:\?.*)?$/],
        runtimeCaching: [
          {
            urlPattern: ({ sameOrigin, url }) =>
              sameOrigin && url.pathname.startsWith("/original/"),
            handler: "CacheFirst",
            options: {
              cacheName: "exam-pages",
              expiration: { maxEntries: 100 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
});
