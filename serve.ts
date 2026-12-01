// Emberfall Vale — a tiny static server for local play (Node 22, standard
// library only). Serves game/ on http://localhost:8080 by default:
//
//   node serve.ts [--port 8080]
//
// It only ever answers paths inside game/, with the MIME types a browser
// game needs. This is a development convenience, not a public server.
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const requested = Number(process.argv[process.argv.indexOf('--port') + 1]);
const port = Number.isInteger(requested) && requested > 0 && requested < 65536 ? requested : 8080;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

createServer((request, response) => {
  const rawPath = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  const target = resolve(join(root, normalize(rawPath).replace(/^(\.\.[/\\])+/, '')));
  if (!target.startsWith(root + sep) && target !== root) {
    response.writeHead(403);
    response.end('forbidden');
    return;
  }
  const file = target === root ? join(root, 'index.html') : target;
  let stat;
  try {
    stat = statSync(file);
  } catch {
    response.writeHead(404);
    response.end('not found');
    return;
  }
  if (!stat.isFile()) {
    response.writeHead(404);
    response.end('not found');
    return;
  }
  response.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
}).listen(port, () => {
  console.log(`Emberfall Vale at http://localhost:${port}`);
});
