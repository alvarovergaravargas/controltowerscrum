import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import netlify from "@netlify/vite-plugin";

export default defineConfig({
  plugins: [
    // React fast refresh + JSX
    react(),
    // Netlify platform emulation (functions, redirects, etc.)
    netlify(),
  ],
});
