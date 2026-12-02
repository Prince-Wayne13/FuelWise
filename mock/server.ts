/* Stand-alone mock API:  npm run api   then set VITE_API_URL=http://localhost:8787/api/v1 */
import { createServer } from "node:http"
import { createMockApi } from "./handler.ts"
import { answer } from "./node.ts"

const handle = createMockApi()
const port = Number(process.env.PORT ?? 8787)
const origin = process.env.APP_ORIGIN ?? "http://localhost:5173"

createServer((req, res) => {
  res.setHeader("access-control-allow-origin", origin)
  res.setHeader("access-control-allow-methods", "GET, POST, PATCH")
  res.setHeader("access-control-allow-headers", "content-type")
  if (req.method === "OPTIONS") { res.statusCode = 204; return res.end() }
  answer(handle, req, res).catch(() => { res.statusCode = 500; res.end() })
}).listen(port, "127.0.0.1", () => console.log(`Mock API on http://localhost:${port}/api/v1`))
