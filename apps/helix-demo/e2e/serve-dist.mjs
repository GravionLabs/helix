// Serves the built demo for the end-to-end tests: `DEMO_DIST=<folder> node serve-dist.mjs`, on the port of
// `DEMO_URL` (default 4200).
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const TYPES = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const isFile = async (path) => (await stat(path).catch(() => null))?.isFile() ?? false;

/** A static server of `folder`; a page load of an unknown path (a deep link) gets `index.html`. */
export function createDemoServer(folder) {
  const root = resolve(folder);
  return createServer(async (request, response) => {
    let file = join(root, new URL(request.url, 'http://localhost').pathname);
    const found = file.startsWith(root + sep) && (await isFile(file));
    // only a page load falls back: a missing asset stays a 404 and shows up as a console error
    if (!found && !request.headers.accept?.includes('text/html')) {
      response.writeHead(404).end();
      return;
    }
    if (!found) file = join(root, 'index.html');
    response.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    });
    response.end(await readFile(file));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = process.env.DEMO_DIST;
  if (!folder || !(await isFile(join(folder, 'index.html')))) {
    console.error(`DEMO_DIST has no index.html: ${folder}`);
    process.exit(1);
  }
  const url = new URL(process.env.DEMO_URL ?? 'http://localhost:4200');
  createDemoServer(folder).listen(Number(url.port || 80));
}
