import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { viteSingleFile } from "vite-plugin-singlefile"
import { mockApi } from "./mock/vite.ts"

// dev and preview: the mock API answers real HTTP requests on /api/v1.
// `--mode preview` makes one HTML file with the mock API running inside the page.
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), tailwindcss(), mockApi(), ...(mode === "preview" ? [viteSingleFile()] : [])],
  build: { outDir: mode === "preview" ? "dist-preview" : "dist" },
}))
