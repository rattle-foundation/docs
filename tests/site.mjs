// The built site as Cloudflare serves it: headers, redirects, the 404 page and the files for programs.
import assert from 'node:assert/strict';
import { withServer } from './server.mjs';

await withServer(async (base) => {
  const get = (path) => fetch(base + path, { redirect: 'manual' });
  const start = '/docs/what-is-rattle';
  const home = await get(start);
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
  assert.match(await home.text(), /<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'sha256-/);
  const missing = await get('/docs/no-such-page');
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Page not found/);
  for (const path of ['/', '/docs/', '/docs']) {
    const moved = await get(path);
    assert.equal(moved.status, 302, path);
    assert.equal(moved.headers.get('location'), start, path);
  }
  assert.equal((await get('/docs/language/loops')).status, 200);
  const slashed = await get('/docs/language/loops/');
  assert.equal(slashed.status, 307);
  assert.equal(slashed.headers.get('location'), '/docs/language/loops');
  const markdown = await get('/docs/language/loops.md');
  assert.match(markdown.headers.get('content-type'), /^text\/markdown/);
  assert.match(await markdown.text(), /^# /);
  // A page with drawings has a plain form for programs: no tags, and the code and outputs in it.
  const plain = await (await get('/docs/first-proof.md')).text();
  assert.doesNotMatch(plain, /<(Contract|Counterexample|Try|Note|Invariant|Systems?|Path|Compare|Side|InputSquare)\b/);
  assert.match(plain, /fn midpoint/);
  assert.match(plain, /Proved `mid`/);
  assert.match(await (await get('/llms-full.txt')).text(), /# When a proof fails/);
  const list = await (await get('/llms.txt')).text();
  assert.match(list, /^## Learn$/m);
  assert.match(list, /\/docs\/learn\/loops\.md\): ./);
  assert.doesNotMatch(list, /object Object/);
  for (const path of ['/llms.txt', '/llms-full.txt', '/sitemap.xml', '/search-index.json', '/social.png', '/favicon.svg'])
    assert.equal((await get(path)).status, 200, path);
  console.log('site: headers, redirects, 404 and files: ok');
});
