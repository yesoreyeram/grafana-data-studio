import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: "src/module.tsx",
      formats: ["umd"],
      name: "GrafanaDataStudio",
      fileName: () => "module.js",
    },
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: {
      external: [/^@grafana\/data$/, /^react($|\/)/],
      output: {
        globals: {
          "@grafana/data": "grafana-data",
          react: "React",
          "react/jsx-runtime": "ReactJSXRuntime",
        },
      },
    },
  },
});
