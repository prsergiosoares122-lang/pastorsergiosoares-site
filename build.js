// build.js — gera o site final em dist/ a partir de templates/ + content/ (editado pelo painel Pages CMS).
// Sem dependências: roda com o Node que o Vercel já tem.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name), d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(s, d); }
  }
}

const esc = (v) => String(v == null ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

fs.rmSync(DIST, { recursive: true, force: true });
copyDir(path.join(ROOT, 'static'), DIST);   // páginas travadas e arquivos originais
copyDir(path.join(ROOT, 'public'), DIST);   // imagens gerenciadas pelo painel

const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'pages.json'), 'utf8'));
let erros = 0;
for (const p of pages) {
  const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', p.chave + '.json'), 'utf8'));
  const map = {};
  map['seo.titulo'] = (c.seo || {}).titulo;
  map['seo.descricao'] = (c.seo || {}).descricao;
  for (const s of c.secoes || []) for (const t of s.textos || []) map[t.id] = t.texto;
  for (const i of c.imagens || []) { map[i.id + '.arquivo'] = i.arquivo; map[i.id + '.alt'] = i.alt; }
  for (const v of c.videos || []) map[v.id] = v.url;
  for (const l of c.links || []) map[l.id] = l.url;

  let html = fs.readFileSync(path.join(ROOT, 'templates', p.template), 'utf8');
  html = html.replace(/\{\{([\w.]+)\}\}/g, (m, k) => {
    if (!(k in map)) { erros++; console.error(`[${p.chave}] campo ausente: ${k}`); return ''; }
    return esc(map[k]);
  });
  const out = path.join(DIST, p.saida);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  console.log('ok', p.saida);
}
// Arquivos do painel /admin
copyDir(path.join(ROOT, 'admin'), path.join(DIST, 'admin'));
copyDir(path.join(ROOT, 'templates'), path.join(DIST, '_admin', 'templates'));
fs.copyFileSync(path.join(ROOT, 'pages.json'), path.join(DIST, '_admin', 'pages.json'));

if (erros) { console.error(`${erros} campo(s) ausente(s) — build interrompido para não publicar página quebrada.`); process.exit(1); }
