import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { join, extname, normalize, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'dist')
const PORT = process.env.PORT || 8080

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
}

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent((req.url || '/').split('?')[0])
    let filePath = normalize(join(ROOT, path))
    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403)
      return res.end('forbidden')
    }
    let s = await stat(filePath).catch(() => null)
    if (s && s.isDirectory()) {
      filePath = join(filePath, 'index.html')
      s = await stat(filePath).catch(() => null)
    }
    // SPA fallback: unknown routes serve index.html
    if (!s) filePath = join(ROOT, 'index.html')
    const body = await readFile(filePath)
    res.writeHead(200, { 'Content-Type': TYPES[extname(filePath)] || 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(500)
    res.end('server error')
  }
}).listen(PORT, () => console.log(`serving ./dist on :${PORT}`))
