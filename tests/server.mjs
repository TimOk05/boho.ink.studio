import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('../docs/', import.meta.url);
const base = '/boho.ink.studio/';
const MIME = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  webp: 'image/webp'
};

http.createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/' || path === base.slice(0, -1)) {
      response.writeHead(302, { Location: base }).end();
      return;
    }
    if (!path.startsWith(base)) {
      response.writeHead(404).end();
      return;
    }
    const relative = path.slice(base.length) || 'index.html';
    if (!/^(?:assets\/)?[a-z0-9.-]+\.[a-z0-9]+$/i.test(relative)) {
      response.writeHead(404).end();
      return;
    }
    const file = await readFile(new URL(join(relative).replaceAll('\\','/'), root));
    response.writeHead(200, {
      'Content-Type': MIME[relative.split('.').at(-1)] ?? 'text/plain; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow'
    }).end(file);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(Number(process.env.PORT ?? 4193), '127.0.0.1');
