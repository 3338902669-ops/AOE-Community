// Exhaustive single-record fixture, not a performance or reliability benchmark.
import assert from 'node:assert/strict';
import { diff } from './diff.mjs';

const variants = [null];
for (const owner of ['Alex', 'Sam', null]) {
  for (const evidence of [[], ['receipt']]) {
    for (const permissions of [[], ['read']]) {
      variants.push({ id: 'trip', owner, evidence, permissions });
    }
  }
}
let cases = 0, unchanged = 0;
for (const a of variants) for (const b of variants) {
  const { changes } = diff({ before: a ? [a] : [], after: b ? [b] : [] });
  const expected = a && b
    ? ['owner', 'evidence', 'permissions'].filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]))
    : a ? ['missing'] : b ? ['new'] : [];
  assert.deepEqual(changes.map(c => c.kind), expected);
  if (!changes.length) unchanged++;
  cases++;
}
console.log({ cases, unchanged, changed: cases - unchanged });
