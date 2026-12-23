import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDemoServer } from '../../apps/helix-demo/e2e/serve-dist.mjs';

describe('serve-dist', () => {
  let server: Server;
  let base: string;

  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), 'serve-dist-'));
    const root = join(dir, 'browser');
    mkdirSync(root);
    writeFileSync(join(dir, 'secret.txt'), 'secret');
    writeFileSync(join(root, 'index.html'), '<app-root></app-root>');
    writeFileSync(join(root, 'main.js'), 'export {};');
    server = createDemoServer(root);
    await new Promise<void>((done) => server.listen(0, done));
    base = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => server.close());

  const get = (path: string, accept = '*/*') => fetch(base + path, { headers: { accept } });

  it('serves a file with its content type', async () => {
    const response = await get('/main.js');
    expect(response.headers.get('content-type')).toBe('text/javascript');
    expect(await response.text()).toBe('export {};');
  });

  it.each(['/', '/uikit/input'])('answers the page load of %s with index.html', async (path) => {
    const response = await get(path, 'text/html,application/xhtml+xml');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('<app-root></app-root>');
  });

  it('answers a missing asset with 404', async () => {
    expect((await get('/chunk-missing.js')).status).toBe(404);
  });

  it('serves nothing outside its folder', async () => {
    expect((await get('/..%2fsecret.txt')).status).toBe(404);
  });
});
