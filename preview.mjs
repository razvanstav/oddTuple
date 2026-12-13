// Local preview only. Production can serve the site as static files.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8'
};
const files = /^\/(?:index\.html|(?:privacy|style)\.css|(?:main|privacy)\.js|(?:games|assets|assets\/fonts|assets\/logos)\/[a-zA-Z0-9_-]+\.[a-z0-9]+)$/;
createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  const raw = req.url.split('?')[0];
  const path = raw === '/' ? '/index.html' : raw;
  const mime = types[extname(path)];
  if (!mime || !files.test(path)) return res.writeHead(404).end();
  try {
    const data = await readFile(new URL('.' + path, import.meta.url));
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': data.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }).end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('Odd Tuple preview at http://127.0.0.1:' + port));
