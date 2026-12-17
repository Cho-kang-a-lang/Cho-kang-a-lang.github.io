// 拍字做工（互動版）全站排行榜 API —— Cloudflare Worker ＋ D1
// 端點：GET /rank（提雙榜前 20 名）、POST /rank（登記成績）
// 綁定：D1 database，變數名 RANK_DB（schema 看 schema.sql）

const ALLOW = [
  'https://cho-kang-a-lang.github.io',
  'http://localhost:8901',
  'http://localhost:8000',
];
const FACES = ['👷', '🧑‍🔧', '🧑‍🏭', '👨‍🌾', '👩‍🌾', '🧒', '👧', '🧓', '🐕', '🦉'];
const TOP = 20;
const MIN_GAP_MS = 10000;   // 仝一个角色兩擺登記上少隔 10 秒

function headers(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOW.indexOf(o) >= 0 ? o : ALLOW[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
}
function json(obj, status, h) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: h });
}
async function tops(db) {
  const coins = await db.prepare(
    'SELECT nm, f, c, w, h, st FROM rank ORDER BY c DESC, w DESC LIMIT ' + TOP).all();
  const houses = await db.prepare(
    'SELECT nm, f, c, w, h, st FROM rank WHERE h > 0 OR st > 0 '
    + 'ORDER BY h DESC, st DESC, c DESC LIMIT ' + TOP).all();
  return { coins: coins.results || [], houses: houses.results || [] };
}
function intIn(v, lo, hi) {
  const n = Number(v);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
}

export default {
  async fetch(req, env) {
    const h = headers(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });

    const url = new URL(req.url);
    if (url.pathname !== '/rank') return json({ err: 'not found' }, 404, h);

    if (req.method === 'GET') {
      return json(await tops(env.RANK_DB), 200, h);
    }

    if (req.method === 'POST') {
      let b;
      try { b = await req.json(); } catch (e) { return json({ err: 'bad json' }, 400, h); }

      const id = String(b.id || '');
      const nm = String(b.nm || '').trim().replace(/[\u0000-\u001f]/g, '').slice(0, 10);
      const f = String(b.f || '');
      const c = intIn(b.c, 0, 2000000);
      const w = intIn(b.w, 0, 10000);
      const hh = intIn(b.h, 0, 999);
      const st = intIn(b.st, 0, 5);
      if (!/^[a-z0-9]{8,40}$/.test(id)) return json({ err: 'bad id' }, 400, h);
      if (!nm) return json({ err: 'bad name' }, 400, h);
      if (FACES.indexOf(f) < 0) return json({ err: 'bad face' }, 400, h);
      if (c === null || w === null || hh === null || st === null) return json({ err: 'bad numbers' }, 400, h);

      const now = Date.now();
      const prev = await env.RANK_DB.prepare('SELECT t FROM rank WHERE id = ?1').bind(id).first();
      if (prev && now - prev.t < MIN_GAP_MS) return json({ err: 'too fast' }, 429, h);

      await env.RANK_DB.prepare(
        'INSERT INTO rank (id, nm, f, c, w, h, st, t) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) '
        + 'ON CONFLICT(id) DO UPDATE SET nm = ?2, f = ?3, c = ?4, w = ?5, h = ?6, st = ?7, t = ?8')
        .bind(id, nm, f, c, w, hh, st, now).run();

      return json(await tops(env.RANK_DB), 200, h);
    }

    return json({ err: 'method not allowed' }, 405, h);
  },
};
