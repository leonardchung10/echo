// Vercel serverless function: shared store for game responses using Vercel Blob.
// Needs env BLOB_READ_WRITE_TOKEN (created by `vercel blob create-store` / dashboard Storage > Blob).
const { put, list } = require('@vercel/blob');
async function load(KEY) {
  const { blobs } = await list({ prefix: KEY, limit: 1 });
  if (!blobs.length) return [];
  const r = await fetch(blobs[0].url + '?t=' + Date.now(), { cache: 'no-store' });
  return r.ok ? await r.json() : [];
}
module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  const dollars = (req.query && req.query.game) === 'dollars';
  const KEY = dollars ? 'dollars.json' : 'responses.json';
  try {
    if (req.method === 'GET') return res.status(200).json({ rows: await load(KEY) });
    if (req.method === 'POST') {
      const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const base = b && Number.isInteger(b.age) && b.age >= 0 && b.age < 6 && Number.isInteger(b.sex) && b.sex >= 0 && b.sex < 3 && Number.isInteger(b.reg) && b.reg >= 0 && b.reg < 6;
      if (dollars) {
        const okd = base && Number.isInteger(b.sc) && b.sc >= 0 && b.sc < 4 && Array.isArray(b.al) && b.al.length === 5 &&
          b.al.every(x => Number.isInteger(x) && x >= 0 && x <= 20) && b.al.reduce((x, y) => x + y, 0) === 20;
        if (!okd) return res.status(400).json({ error: 'bad response' });
        const cd = { id: String(b.id || '').slice(0, 24) || 'd' + Date.now(), ts: Date.now(), age: b.age, sex: b.sex, reg: b.reg,
          pc: String(b.pc || '').replace(/\D/g, '').slice(0, 3), sc: b.sc, al: b.al };
        const rows = await load(KEY);
        if (rows.length > 5000) return res.status(429).json({ error: 'full' });
        if (!rows.find(r => r.id === cd.id)) rows.push(cd);
        await put(KEY, JSON.stringify(rows), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
        return res.status(200).json({ ok: true });
      }
      const ok = b && Number.isInteger(b.age) && b.age >= 0 && b.age < 6 && Number.isInteger(b.sex) && b.sex >= 0 && b.sex < 3 &&
        Number.isInteger(b.reg) && b.reg >= 0 && b.reg < 6 && Number.isInteger(b.stated) && b.stated >= 1 && b.stated <= 5 &&
        typeof b.sw === 'string' && /^[01]{10}$/.test(b.sw);
      if (!ok) return res.status(400).json({ error: 'bad response' });
      const clean = { id: String(b.id || '').slice(0, 24) || 'r' + Date.now(), ts: Date.now(), age: b.age, sex: b.sex, reg: b.reg,
        pc: String(b.pc || '').replace(/\D/g, '').slice(0, 3), stated: b.stated, sw: b.sw, rt: Math.min(60000, +b.rt || 0),
        comment: String(b.comment || '').slice(0, 280) };
      const rows = await load(KEY);
      if (rows.length > 5000) return res.status(429).json({ error: 'full' });
      if (!rows.find(r => r.id === clean.id)) rows.push(clean);
      await put(KEY, JSON.stringify(rows), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
      return res.status(200).json({ ok: true });
    }
    res.status(405).end();
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
};
