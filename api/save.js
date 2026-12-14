// POST /api/save  { pagina, sha, conteudo }  -> grava content/<pagina>.json no GitHub; o Vercel publica sozinho.
const { send, guard, getFile, putFile, PAGE_KEY } = require('./_lib');

const URL_OK = /^(https?:\/\/|mailto:|tel:|\/|#)/i;

function ids(list) { return (list || []).map((x) => x.id).join(','); }

function validate(oldC, newC) {
  if (!newC || typeof newC !== 'object') return 'Conteúdo inválido.';
  // A estrutura (quais campos existem) não pode mudar pelo painel — só os valores.
  const oldT = (oldC.secoes || []).flatMap((s) => s.textos.map((t) => t.id)).join(',');
  const newT = (newC.secoes || []).flatMap((s) => (s.textos || []).map((t) => t.id)).join(',');
  if (oldT !== newT) return 'A lista de textos mudou de estrutura. Recarregue a página do painel.';
  for (const k of ['imagens', 'videos', 'links']) if (ids(oldC[k]) !== ids(newC[k])) return `A lista de ${k} mudou de estrutura.`;
  for (const s of newC.secoes) for (const t of s.textos) if (typeof t.texto !== 'string' || t.texto.length > 5000) return 'Texto inválido.';
  for (const i of newC.imagens || []) if (typeof i.arquivo !== 'string' || !i.arquivo.startsWith('/')) return 'Imagem inválida.';
  for (const l of [...(newC.links || []), ...(newC.videos || [])]) if (typeof l.url !== 'string' || !URL_OK.test(l.url.trim())) return `Link inválido: ${l.url}`;
  if (!newC.seo || typeof newC.seo.titulo !== 'string') return 'SEO inválido.';
  return null;
}

module.exports = async (req, res) => {
  if (!guard(req, res, 'POST')) return;
  const { pagina, sha, conteudo } = req.body || {};
  if (!PAGE_KEY.test(String(pagina || ''))) return send(res, 400, { erro: 'Página inválida.' });
  try {
    const cur = await getFile(`content/${pagina}.json`);
    if (sha && cur.sha !== sha) return send(res, 409, { erro: 'Esta página foi alterada em outro lugar depois que você abriu. Recarregue antes de publicar.' });
    const err = validate(JSON.parse(cur.text), conteudo);
    if (err) return send(res, 400, { erro: err });
    const body = Buffer.from(JSON.stringify(conteudo, null, 2) + '\n', 'utf8').toString('base64');
    const r = await putFile(`content/${pagina}.json`, body, `Painel: atualiza ${conteudo.pagina || pagina}`, cur.sha);
    return send(res, 200, { ok: true, sha: r.content.sha });
  } catch (e) {
    return send(res, 502, { erro: 'Não foi possível publicar: ' + e.message });
  }
};
