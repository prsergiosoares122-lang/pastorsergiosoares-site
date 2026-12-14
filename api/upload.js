// POST /api/upload  { pagina, tipo: 'webp'|'jpg'|'png'|'gif'|'svg', dados: base64 }  -> /img/<pagina>/<arquivo>
const crypto = require('crypto');
const { send, guard, putFile, PAGE_KEY } = require('./_lib');

const TYPES = { webp: 1, jpg: 1, png: 1, gif: 1, svg: 1 };

module.exports = async (req, res) => {
  if (!guard(req, res, 'POST')) return;
  const { pagina, tipo, dados } = req.body || {};
  if (!PAGE_KEY.test(String(pagina || ''))) return send(res, 400, { erro: 'Página inválida.' });
  if (!TYPES[tipo]) return send(res, 400, { erro: 'Formato de imagem não aceito.' });
  if (typeof dados !== 'string' || dados.length > 4 * 1024 * 1024) return send(res, 413, { erro: 'Imagem grande demais (máximo de cerca de 3 MB).' });
  const nome = `upload-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${tipo}`;
  try {
    await putFile(`public/img/${pagina}/${nome}`, dados, `Painel: nova imagem em ${pagina}`);
    return send(res, 200, { ok: true, arquivo: `/img/${pagina}/${nome}` });
  } catch (e) {
    return send(res, 502, { erro: 'Não foi possível enviar a imagem: ' + e.message });
  }
};
