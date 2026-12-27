import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';

const MIME_TYPES = {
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
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

function runBuild() {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['scripts/build.mjs'], {
      cwd: ROOT,
      stdio: 'inherit',
    });
    child.on('exit', (code) => resolve(code === 0));
    child.on('error', (error) => {
      console.error(`无法启动构建脚本：${error.message}`);
      resolve(false);
    });
  });
}

async function sendFile(res, filePath, statusCode = 200) {
  const stat = await fsp.stat(filePath);
  const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  res.writeHead(statusCode, {
    'Content-Type': type,
    'Content-Length': stat.size,
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
    res.end('Method Not Allowed');
    return;
  }

  try {
    const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let pathname;
    try {
      pathname = decodeURIComponent(requestUrl.pathname);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    if (pathname.endsWith('/')) pathname += 'index.html';
    const relative = pathname.replace(/^\/+/, '');
    const target = path.resolve(DIST, relative);

    if (target !== DIST && !target.startsWith(DIST + path.sep)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }

    let filePath = target;
    try {
      const stat = await fsp.stat(filePath);
      if (stat.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
    } catch {
      /* resolved below */
    }

    try {
      await fsp.access(filePath);
      if (req.method === 'HEAD') {
        const stat = await fsp.stat(filePath);
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
          'Content-Length': stat.size,
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        });
        res.end();
        return;
      }
      await sendFile(res, filePath);
    } catch {
      const notFound = path.join(DIST, '404.html');
      if (fs.existsSync(notFound)) {
        await sendFile(res, notFound, 404);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
      }
    }
  } catch (error) {
    console.error(error);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    }
    res.end('Internal Server Error');
  }
});

let building = false;
let rebuildQueued = false;
let rebuildTimer = null;

async function rebuild() {
  if (building) {
    rebuildQueued = true;
    return;
  }
  building = true;
  console.log('\n检测到内容变化，正在重新构建…');
  const ok = await runBuild();
  building = false;
  if (!ok) console.error('重新构建失败，请查看上面的错误信息。');
  if (rebuildQueued) {
    rebuildQueued = false;
    await rebuild();
  }
}

function scheduleRebuild() {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(rebuild, 180);
}

const watchers = [];

function watchPath(target) {
  if (!fs.existsSync(target)) return;
  try {
    const watcher = fs.watch(target, { recursive: true }, () => scheduleRebuild());
    watcher.on('error', () => {});
    watchers.push(watcher);
  } catch {
    try {
      const watcher = fs.watch(target, () => scheduleRebuild());
      watcher.on('error', () => {});
      watchers.push(watcher);
    } catch {
      /* watching is best-effort */
    }
  }
}

async function main() {
  const ok = await runBuild();
  if (!ok) process.exit(1);

  for (const target of [
    path.join(ROOT, 'posts'),
    path.join(ROOT, 'pages'),
    path.join(ROOT, 'assets'),
    path.join(ROOT, 'src'),
  ]) {
    watchPath(target);
  }
  watchPath(path.join(ROOT, 'site.config.json'));
  watchPath(path.join(ROOT, 'scripts', 'build.mjs'));

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`端口 ${PORT} 已被占用。可以换一个端口，例如：PORT=4174 npm run dev`);
    } else {
      console.error(error);
    }
    process.exit(1);
  });

  server.listen(PORT, HOST, () => {
    console.log(`本地预览已启动：http://${HOST}:${PORT}`);
    console.log('修改 posts/、pages/、assets/ 或 site.config.json 后会自动重新构建，刷新浏览器即可看到变化。');
    console.log('按 Ctrl+C 结束。\n');
  });

  const shutdown = () => {
    watchers.forEach((watcher) => watcher.close());
    clearTimeout(rebuildTimer);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 800).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main();
