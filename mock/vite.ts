/* Serves the mock API from the Vite dev and preview servers. */
import type { Plugin, Connect } from "vite"
import { createMockApi } from "./handler.ts"
import { answer } from "./node.ts"

export function mockApi(): Plugin {
  const handle = createMockApi()
  const use: Connect.NextHandleFunction = (req, res, next) => {
    if (!req.url?.startsWith("/api/v1")) return next()
    answer(handle, req, res).catch(next)
  }
  return {
    name: "fuelwise-mock-api",
    configureServer(server) { server.middlewares.use(use) },
    configurePreviewServer(server) { server.middlewares.use(use) },
  }
}
