import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Libraries change less often than the app. In files of their own, the browser
// keeps them when only the app is updated, and downloads them side by side.
const REACT = /node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//;
const DATA = /node_modules\/(axios|zustand|@tanstack)\//;

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (REACT.test(id)) return "react";
          return DATA.test(id) ? "data" : undefined;
        }
      }
    }
  }
});
