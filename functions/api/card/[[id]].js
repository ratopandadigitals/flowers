/* Keeps cards for short links. Runs on Cloudflare Pages with a D1 database
   bound as DB. A card arrives already locked by the sender's browser (link.js),
   and the key is only in the link, so nothing here can be read. */
const ID = /^[\w-]{16}$/, DATA = /^[\w-]{20,9000}$/;
const reply = (status, body = '', more = {}) => new Response(body, {
  status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...more }
});

export async function onRequestPost({ request, env }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return reply(403);
  if (+request.headers.get('content-length') > 10000) return reply(413);
  const [id, data, extra] = (await request.text()).split('\n');
  if (extra !== undefined || !ID.test(id) || !DATA.test(data || '')) return reply(400);
  const day = new Date().toISOString().slice(0, 10);
  const save = () => env.DB.prepare('INSERT INTO cards (id, data, day) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING').bind(id, data, day).run();
  let done;
  try { done = await save(); }
  catch (e) { // the first card ever: make the table
    if (!/no such table/i.test(e.message)) throw e;
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS cards (id TEXT PRIMARY KEY, data TEXT NOT NULL, day TEXT NOT NULL) WITHOUT ROWID').run();
    done = await save();
  }
  return done.meta.changes ? reply(201) : reply(409);
}

export async function onRequestGet({ params, env }) {
  const id = [].concat(params.id || '').join('/');
  if (!ID.test(id)) return reply(404);
  let row = null;
  try { row = await env.DB.prepare('SELECT data FROM cards WHERE id = ?').bind(id).first(); }
  catch (e) { if (!/no such table/i.test(e.message)) throw e; }
  return row ? reply(200, row.data, { 'cache-control': 'private, max-age=86400' }) : reply(404);
}
