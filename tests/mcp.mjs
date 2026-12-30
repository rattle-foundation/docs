// A real MCP client against the built Worker: the tools, wrong input, very long input and unknown pages.
import assert from 'node:assert/strict';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { withServer } from './server.mjs';

await withServer(async (base) => {
  for (const era of ['auto', 'legacy']) {
    const client = new Client({ name: 'smoke', version: '1.0.0' }, era === 'auto' ? { versionNegotiation: { mode: 'auto' } } : {});
    await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`)));
    const call = async (name, args) => {
      const result = await client.callTool({ name, arguments: args });
      return { text: result.content.map((c) => c.text).join(''), isError: result.isError === true };
    };
    const refused = async (name, args) => {
      try {
        const result = await call(name, args);
        assert.equal(result.isError, true, `${name} ${JSON.stringify(args).slice(0, 80)} was accepted: ${result.text.slice(0, 200)}`);
      } catch (error) {
        if (error instanceof assert.AssertionError) throw error;
      }
    };

    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), ['get_page', 'list_pages', 'search']);
    assert.ok(tools.every((t) => t.annotations?.readOnlyHint));

    assert.match((await call('list_pages', {})).text, /^first-proof — Your first proof \(Start\)/m);
    const found = JSON.parse((await call('search', { query: 'loop invariant', limit: 3 })).text);
    assert.equal(found.length, 3);
    assert.ok(found.some((f) => f.page === 'language/loops'), JSON.stringify(found.map((f) => f.page)));
    // `an` has an excerpt that would end inside a character, `elim` one that would begin inside one.
    for (const query of ['an', 'elim'])
      for (const { excerpt } of JSON.parse((await call('search', { query, limit: 10 })).text))
        assert.ok(excerpt.isWellFormed(), `an excerpt is cut inside a character: ${excerpt}`);
    assert.match((await call('search', { query: 'zzqqxxyy' })).text, /Nothing matches/);
    const page = await call('get_page', { page: 'language/loops' });
    assert.match(page.text, /^# /);
    const same = await call('get_page', { page: '/docs/language/loops/' });
    assert.equal(same.text, page.text);
    const section = await call('get_page', { page: found[0].page, section: found.find((f) => f.section)?.section });
    assert.equal(section.isError, false);
    assert.ok(section.text.length > 20);
    const long = await call('get_page', { page: 'antt/primer' });
    assert.ok(long.text.length < 50_000, `a long page came in one piece: ${long.text.length}`);
    assert.match(long.text, /Ask for one section/);

    for (const name of ['nope', '../../wrangler.jsonc', '..%2f..%2fetc', 'language/loops.md/../../404.html', 'x'.repeat(200)])
      assert.equal((await call('get_page', { page: name })).isError, true, name);
    assert.equal((await call('get_page', { page: 'language/loops', section: 'no-such-section' })).isError, true);
    await refused('get_page', { page: 'x'.repeat(5000) });
    await refused('get_page', {});
    await refused('get_page', { page: 7 });
    await refused('search', { query: '' });
    await refused('search', { query: 'a '.repeat(150) });
    await refused('search', { query: 'loop', limit: 1000 });
    await refused('search', {});
    await refused('no_such_tool', {});
    const worst = await call('search', { query: 'a e i o u t s r n l d c'.padEnd(200, ' z') , limit: 10 });
    assert.equal(worst.isError, false);
    console.log(`mcp: ${era} client, protocol ${client.getNegotiatedProtocolVersion()}: ok`);
    await client.close();
  }

  // Raw requests that no client would send.
  const post = (body, headers = {}) =>
    fetch(`${base}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }, body });
  assert.equal((await post('x'.repeat(100_000))).status, 413);
  assert.equal((await post('{not json')).status, 400);
  assert.equal((await fetch(`${base}/mcp`)).status, 405);
  assert.equal((await fetch(`${base}/mcp`, { method: 'DELETE' })).status, 405);
  const listen = await post(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'subscriptions/listen', params: { notifications: { toolsListChanged: true }, _meta: { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} } } }), { 'mcp-protocol-version': '2026-07-28', 'mcp-method': 'subscriptions/listen' });
  assert.match(await listen.text(), /"error"/, 'a stream stays open');
  console.log('mcp: raw requests: ok');
});
