// Minimal static file server for local runs (no dependencies).
// Hardened after the agentic review (F1, F2, F3, F8): only an allowlist of app files is served,
// malformed URLs get 400 instead of crashing, and security headers are sent on every response.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, relative, resolve, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PUBLIC = ['index.html', 'src', 'shared'];
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8' };
const security = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer',
};

/** Maps a request path to a file inside the allowlist, or null. */
export function resolvePublic(urlPath) {
  const rel = relative(root, resolve(join(root, urlPath === '/' ? 'index.html' : urlPath)));
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) return null; // F2: real containment check
  const top = rel.split(sep)[0];
  if (!PUBLIC.includes(top) || rel.split(sep).some((p) => p.startsWith('.'))) return null; // F3: allowlist, no dotfiles
  return join(root, rel);
}

export async function handle(req, res) {
  const send = (code, body, type = 'text/plain; charset=utf-8') => res.writeHead(code, { ...security, 'Content-Type': type }).end(body);
  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); // F1: inside try
  } catch {
    return send(400, 'Bad request');
  }
  const file = resolvePublic(urlPath);
  if (!file) return send(404, 'Not found');
  try {
    send(200, await readFile(file), types[extname(file)] || 'application/octet-stream');
  } catch {
    send(404, 'Not found');
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8080);
  createServer((req, res) => { handle(req, res).catch(() => { if (!res.headersSent) res.writeHead(500).end(); }); })
    .listen(port, '127.0.0.1', () => console.log(`Serving ${root} on http://127.0.0.1:${port}`));
}
