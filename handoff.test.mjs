import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { diff } from './diff.mjs';

const pair = JSON.parse(readFileSync(new URL('./train.json', import.meta.url)));
const run = (script, args, input) => spawnSync(process.execPath, [script, ...args],
  { cwd: new URL('.', import.meta.url), input, encoding: 'utf8' });

test('train example preserves both directions', () => {
  assert.deepEqual(diff(pair).changes, [
    { id: 'keep-friday', kind: 'missing' },
    { id: 'thursday', kind: 'owner', from: 'Alex', to: 'Sam' },
    { id: 'thursday', kind: 'evidence', removed: ['waitlist'], added: [] },
    { id: 'thursday', kind: 'permissions', removed: [], added: ['cancel'] }
  ]);
  assert.equal(diff({ before: pair.after, after: pair.before }).changes[0].kind, 'new');
});
test('array order has no meaning', () => {
  const after = structuredClone(pair.before).reverse();
  after[0].evidence.reverse();
  assert.deepEqual(diff({ before: pair.before, after }).changes, []);
});
test('explicit removal of owner', () => {
  const before = pair.after;
  assert.equal(diff({ before, after: [{ ...before[0], owner: null }] }).changes[0].to, null);
});
test('ambiguous or malformed records are rejected', () => {
  const r = pair.after[0];
  for (const before of [[r,r], [null], [{...r, extra: 1}], [{...r, permissions: ['x','x']}],
    [{...r, id:'two words'}], [{...r, owner:9}], Array(501).fill(r)]) {
    assert.throws(() => diff({before, after: []}), TypeError);
  }
});
test('CLI exit codes and stdin', () => {
  assert.equal(run('cli.mjs', ['train.json'], '').status, 0);
  assert.equal(run('cli.mjs', ['-', '--check'], JSON.stringify(pair)).status, 1);
  assert.equal(run('cli.mjs', ['-'], '{').status, 2);
});
test('MCP stdio lifecycle, errors and report parity', () => {
  const input = [
    {id:0, method:'tools/list'},
    {id:1, method:'initialize', params:{protocolVersion:'2025-06-18', capabilities:{}, clientInfo:{name:'test',version:'1'}}},
    {method:'notifications/initialized'},
    {id:2, method:'tools/list'},
    {id:3, method:'tools/call', params:{name:'compare_handoffs', arguments:pair}},
    {id:4, method:'tools/call', params:{name:'compare_handoffs', arguments:{}}}
  ].map(m => JSON.stringify({jsonrpc:'2.0', ...m})).join('\n');
  const r = run('mcp.mjs', [], input);
  assert.equal(r.status, 0, r.stderr);
  const rows = r.stdout.trim().split('\n').map(s => JSON.parse(s));
  assert.equal(rows.length, 5);
  assert.equal(rows[0].error.code, -32002);
  assert.equal(rows[1].result.protocolVersion, '2025-06-18');
  assert.equal(rows[2].result.tools[0].name, 'compare_handoffs');
  assert.deepEqual(JSON.parse(rows[3].result.content[0].text), diff(pair));
  assert.equal(rows[4].error.code, -32602);
});
