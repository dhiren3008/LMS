import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const port = Number(process.env.PORT || 3001);
const apiPort = Number(process.env.API_PORT || (port === 3002 ? 3003 : 3002));
const jsonServerBin = path.resolve(
  __dirname,
  'node_modules/json-server/lib/bin.js',
);

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function waitForPort(targetPort, host = '127.0.0.1', timeoutMs = 15000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.createConnection({ port: targetPort, host });
      socket.once('connect', () => {
        socket.end();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - startedAt >= timeoutMs) {
          reject(new Error(`Timed out waiting for json-server on port ${targetPort}`));
          return;
        }
        setTimeout(attempt, 100);
      });
    };
    attempt();
  });
}

function proxyToApi(req, res) {
  const rawUrl = req.url || '/api';
  const strippedUrl = rawUrl.replace(/^\/api(?=\/|\?|$)/, '') || '/';
  const headers = { ...req.headers, host: `127.0.0.1:${apiPort}` };

  const proxyReq = http.request(
    {
      hostname: '127.0.0.1',
      port: apiPort,
      path: strippedUrl,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    },
  );

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ error: 'API proxy error', details: err.message }));
  });

  req.pipe(proxyReq);
}

function serveStaticOrSpa(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(req.url || '/', 'http://localhost').pathname,
    );
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }
  const candidate = path.resolve(distDir, `.${pathname}`);
  const isInsideDist =
    candidate === distDir || candidate.startsWith(distDir + path.sep);

  let targetFile = path.join(distDir, 'index.html');
  let isAsset = false;

  if (isInsideDist && existsSync(candidate) && statSync(candidate).isFile()) {
    targetFile = candidate;
    isAsset = pathname.startsWith('/assets/');
  }

  if (!existsSync(targetFile)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Build output not found. Run "npm run build" first.');
    return;
  }

  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = isAsset
    ? 'public, max-age=31536000, immutable'
    : 'no-cache';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  createReadStream(targetFile).pipe(res);
}

const jsonServerProc = spawn(
  process.execPath,
  [jsonServerBin, 'db.json', '--host', '127.0.0.1', '--port', String(apiPort)],
  {
    cwd: __dirname,
    stdio: 'inherit',
    env: {
      ...process.env,
      PORT: String(apiPort),
      HOST: '127.0.0.1',
    },
  },
);

jsonServerProc.on('exit', (code) => {
  process.exit(code ?? 1);
});

const server = http.createServer((req, res) => {
  const pathname = new URL(req.url || '/', 'http://localhost').pathname;
  if (pathname === '/api' || pathname.startsWith('/api/')) {
    proxyToApi(req, res);
    return;
  }
  serveStaticOrSpa(req, res);
});

function shutdown(signal) {
  server.close(() => {
    jsonServerProc.kill(signal);
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

await waitForPort(apiPort);
server.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on http://0.0.0.0:${port} (API on :${apiPort})`);
});
