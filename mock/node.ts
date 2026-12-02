/* Node request/response <-> the Fetch-style mock handler. */
import type { IncomingMessage, ServerResponse } from "node:http"

export async function answer(handle: (r: Request) => Promise<Response>, req: IncomingMessage, res: ServerResponse) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const c of req) {
    size += (c as Buffer).length
    if (size > 10_000) { res.statusCode = 413; return res.end() }
    chunks.push(c as Buffer)
  }
  const body = chunks.length ? Buffer.concat(chunks).toString("utf8") : undefined
  const method = req.method ?? "GET"
  const out = await handle(new Request(`http://mock${req.url}`, { method, body: method === "GET" || method === "HEAD" ? undefined : body }))
  res.statusCode = out.status
  out.headers.forEach((v, k) => res.setHeader(k, v))
  res.end(await out.text())
}
