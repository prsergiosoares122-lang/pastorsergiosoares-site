// Funções compartilhadas do painel /admin (rodam no Vercel, nunca no navegador).
// Variáveis de ambiente no Vercel:
//   ADMIN_PASSWORD   senha do administrador (mínimo 12 caracteres)
//   SESSION_SECRET   texto aleatório longo, usado para assinar a sessão
//   GITHUB_TOKEN     token do GitHub com permissão de escrita só neste repositório
//   GITHUB_REPO      ex.: prsergiosoares122-lang/pastorsergiosoares-site
//   GITHUB_BRANCH    opcional, padrão: main
const crypto = require('crypto');

const SESSION_HOURS = 8;
const COOKIE = 'pss_admin';

function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

function sign(value) {
  return crypto.createHmac('sha256', process.env.SESSION_SECRET || '').update(value).digest('base64url');
}

function makeSession() {
  const exp = Date.now() + SESSION_HOURS * 3600 * 1000;
  const v = `admin.${exp}`;
  return `${v}.${sign(v)}`;
}

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

function isAuthed(req) {
  if (!process.env.SESSION_SECRET) return false;
  const c = readCookie(req, COOKIE);
  if (!c) return false;
  const i = c.lastIndexOf('.');
  const v = c.slice(0, i), sig = c.slice(i + 1);
  const good = sign(v);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  const exp = Number(v.split('.')[1]);
  return Number.isFinite(exp) && exp > Date.now();
}

function sameOrigin(req) {
  // Bloqueia envios vindos de outros sites (proteção CSRF).
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch (e) { return false; }
}

function guard(req, res, method) {
  if (req.method !== method) { send(res, 405, { erro: 'Método não permitido' }); return false; }
  if (method !== 'GET' && !sameOrigin(req)) { send(res, 403, { erro: 'Origem não permitida' }); return false; }
  if (!isAuthed(req)) { send(res, 401, { erro: 'Sessão expirada. Entre novamente.' }); return false; }
  return true;
}

async function gh(path, opts = {}) {
  const repo = process.env.GITHUB_REPO;
  const r = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'pss-admin',
      ...(opts.headers || {}),
    },
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = { message: text }; }
  if (!r.ok) {
    const err = new Error((data && data.message) || `GitHub ${r.status}`);
    err.status = r.status;
    throw err;
  }
  return data;
}

const branch = () => process.env.GITHUB_BRANCH || 'main';

async function getFile(path) {
  if (process.env.GH_MOCK_DIR) { const fs = require('fs'), p = require('path'); const f = p.join(process.env.GH_MOCK_DIR, path); const t = fs.readFileSync(f, 'utf8'); return { sha: crypto.createHash('sha1').update(t).digest('hex'), text: t }; }
  const d = await gh(`contents/${encodeURI(path)}?ref=${branch()}`);
  return { sha: d.sha, text: Buffer.from(d.content, 'base64').toString('utf8') };
}

async function putFile(path, base64, message, sha) {
  if (process.env.GH_MOCK_DIR) { const fs = require('fs'), p = require('path'); const f = p.join(process.env.GH_MOCK_DIR, path); fs.mkdirSync(p.dirname(f), { recursive: true }); const buf = Buffer.from(base64, 'base64'); fs.writeFileSync(f, buf); return { content: { sha: crypto.createHash('sha1').update(buf.toString('utf8')).digest('hex') } }; }
  return gh(`contents/${encodeURI(path)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: base64, branch: branch(), ...(sha ? { sha } : {}) }),
  });
}

const PAGE_KEY = /^[a-z0-9-]{1,60}$/;

module.exports = { send, makeSession, isAuthed, guard, sameOrigin, getFile, putFile, COOKIE, SESSION_HOURS, PAGE_KEY };
