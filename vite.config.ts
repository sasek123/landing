import { defineConfig } from "vite";

// Static single-page site. The page is self-contained in index.html;
// animation libraries live in public/vendor and are copied as-is.
export default defineConfig({
  build: { assetsInlineLimit: 0 },
});
