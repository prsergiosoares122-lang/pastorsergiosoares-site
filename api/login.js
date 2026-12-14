const crypto = require('crypto');
const { send, makeSession, sameOrigin, COOKIE, SESSION_HOURS } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { erro: 'Método não permitido' });
  if (!sameOrigin(req)) return send(res, 403, { erro: 'Origem não permitida' });
  const expected = process.env.ADMIN_PASSWORD || '';
  if (expected.length < 12 || !process.env.SESSION_SECRET) {
    return send(res, 500, { erro: 'Painel não configurado: defina ADMIN_PASSWORD (12+ caracteres) e SESSION_SECRET no Vercel.' });
  }
  // Atraso fixo: torna tentativas em massa lentas.
  await new Promise((r) => setTimeout(r, 900));
  const given = String((req.body && req.body.senha) || '');
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  if (!crypto.timingSafeEqual(a, b)) return send(res, 401, { erro: 'Senha incorreta.' });
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(makeSession())}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`);
  return send(res, 200, { ok: true });
};
