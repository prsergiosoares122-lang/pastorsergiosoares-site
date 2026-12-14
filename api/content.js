// GET /api/content?pagina=<chave>  -> conteúdo mais recente da página (direto do GitHub) e a versão (sha).
// GET /api/content                 -> só verifica se a sessão está ativa.
const { send, guard, getFile, PAGE_KEY } = require('./_lib');

module.exports = async (req, res) => {
  if (!guard(req, res, 'GET')) return;
  const key = String((req.query && req.query.pagina) || '');
  if (!key) return send(res, 200, { ok: true });
  if (!PAGE_KEY.test(key)) return send(res, 400, { erro: 'Página inválida.' });
  try {
    const f = await getFile(`content/${key}.json`);
    return send(res, 200, { sha: f.sha, conteudo: JSON.parse(f.text) });
  } catch (e) {
    return send(res, e.status === 404 ? 404 : 502, { erro: 'Não foi possível ler o conteúdo: ' + e.message });
  }
};
