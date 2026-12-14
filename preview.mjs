// Local preview only. Production can serve the site as static files.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname } from 'node:path';

const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt; charset=utf-8',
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
    const url = new URL('.' + path, import.meta.url);
    const {size} = await stat(url);
    let start = 0, end = size - 1;
    const range = req.method === 'GET' && req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
    if (range && (range[1] || range[2])) {
      if (range[1]) {
        start = Number(range[1]);
        if (range[2]) end = Math.min(end, Number(range[2]));
      } else {
        start = Math.max(0, size - Number(range[2]));
      }
      if (start > end) return res.writeHead(416, {'Content-Range': 'bytes */' + size}).end();
      res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
    }
    res.writeHead(res.hasHeader('Content-Range') ? 206 : 200, {
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    if (req.method === 'HEAD' || !size) return res.end();
    const stream = createReadStream(url, {start, end});
    res.on('close', () => stream.destroy());
    stream.on('error', () => res.destroy()).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('Odd Tuple preview at http://127.0.0.1:' + port));
