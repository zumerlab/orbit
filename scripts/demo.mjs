import { createServer } from 'node:http';
import { access, readFile, realpath, stat } from 'node:fs/promises';
import { dirname, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 5174);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

for (const file of ['dist/orbit.css', 'dist/orbit.js']) {
  try {
    await access(join(root, file));
  } catch {
    throw new Error(`Missing ${file}. Run npm run compile, or use npm run demo to compile and start.`);
  }
}

// The docs site is served from docs/. Its orbit/ folder is replaced by the
// live build in dist/, and kit/src/ by a sibling orbit-kit checkout when there
// is one, so you always see your latest changes. The Lab keeps the build in
// docs/lab/orbit/. sketches/ is the examples/ folder.
const exists = async (path) => access(path).then(() => true, () => false);
const kitSource = join(root, '..', 'orbit-kit', 'src');
const mounts = [
  ['/orbit/', join(root, 'dist')],
  ['/kit/src/', (await exists(kitSource)) ? kitSource : join(root, 'docs', 'kit', 'src')],
  ['/sketches/', join(root, 'examples')],
  ['/', join(root, 'docs')],
];
for (const mount of mounts) mount[1] = await realpath(mount[1]);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const fail = (status, message) => {
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : message);
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return fail(405, 'Method not allowed');
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, `http://${host}:${port}`).pathname);
  } catch {
    return fail(400, 'Invalid URL');
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const parts = pathname.split('/');
  const [prefix, base] = mounts.find(([p]) => pathname.startsWith(p));
  if (pathname.includes('\\') || pathname.includes('\0') || parts.some((part) => part === '..' || part.startsWith('.'))) {
    return fail(404, 'Not found');
  }

  try {
    const file = await realpath(join(base, ...pathname.slice(prefix.length).split('/')));
    const local = relative(base, file);
    if (!local || local.startsWith(`..${sep}`) || local === '..' || !(await stat(file)).isFile()) {
      return fail(404, 'Not found');
    }
    const type = mime[extname(file)] ?? 'application/octet-stream';
    // Match the public static host for modules and fonts in opaque sandbox frames.
    if (/^\/(?:kit\/src\/.*\.js|assets\/fonts\/.*\.woff2)$/.test(pathname)) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    let body = await readFile(file);
    if (extname(file) === '.html') {
      body = Buffer.from(body.toString('utf8').replaceAll('https://unpkg.com/@zumer/orbit@latest/dist/', '/orbit/'));
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return fail(404, 'Not found');
    console.error('Unable to serve demo asset:', error.message);
    fail(500, 'Unable to read demo asset');
  }
});

server.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE'
    ? `Port ${port} is in use. Try PORT=${port + 1} npm run demo.`
    : error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log(`Orbit docs: http://${host}:${port}  (the repo examples/ folder is at /sketches/)`);
  console.log('Serving the local build. Press Ctrl+C to stop.');
});
