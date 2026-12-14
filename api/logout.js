const { send, COOKIE } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`);
  return send(res, 200, { ok: true });
};
