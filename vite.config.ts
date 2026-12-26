import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [cloudflare({ viteEnvironment: { name: "ssr" } }), reactRouter()],
  resolve: { tsconfigPaths: true },
  // Inlined assets become data: URLs, which the Content-Security-Policy blocks for fonts.
  build: { assetsInlineLimit: 0 },
  environments: { ssr: { build: { sourcemap: true } } },
});
