// Compare declarations only. No network, runtime access or approval decisions.
const label = { type: 'string', minLength: 1, maxLength: 128, pattern: '^[^\\s\\u0000-\\u001f\\u007f]+$' };
const labels = { type: 'array', maxItems: 64, uniqueItems: true, items: label };
const row = {
  type: 'object', additionalProperties: false,
  required: ['id', 'owner', 'evidence', 'permissions'],
  properties: { id: label, owner: { anyOf: [label, { type: 'null' }] }, evidence: labels, permissions: labels }
};
const snapshot = { type: 'array', maxItems: 500, items: row };
export const inputSchema = {
  type: 'object', additionalProperties: false, required: ['before', 'after'],
  properties: { before: snapshot, after: snapshot }
};

function check(ok, message) {
  if (!ok) throw new TypeError(message);
}
function shape(value, spec) {
  check(value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === spec.required.length &&
    spec.required.every(k => Object.hasOwn(value, k)), 'Expected fields: ' + spec.required.join(', '));
}
const pattern = new RegExp(label.pattern, 'u');
const valid = s => typeof s === 'string' && pattern.test(s) && [...s].length <= label.maxLength;

function index(rows, side) {
  check(Array.isArray(rows) && rows.length <= snapshot.maxItems, side + ': expected up to 500 entries');
  const map = new Map();
  for (const entry of rows) {
    shape(entry, row);
    check(valid(entry.id) && (entry.owner === null || valid(entry.owner)), side + ': invalid id or owner');
    check(!map.has(entry.id), side + ': duplicate id');
    for (const k of ['evidence', 'permissions']) {
      const a = entry[k];
      check(Array.isArray(a) && a.length <= labels.maxItems && a.every(valid) &&
        new Set(a).size === a.length, side + ': invalid ' + k);
    }
    map.set(entry.id, entry);
  }
  return map;
}

export function diff(pair) {
  shape(pair, inputSchema);
  const left = index(pair.before, 'before');
  const right = index(pair.after, 'after');
  const changes = [];
  for (const id of [...new Set([...left.keys(), ...right.keys()])].sort()) {
    const a = left.get(id), b = right.get(id);
    if (!a || !b) {
      changes.push({ id, kind: a ? 'missing' : 'new' });
      continue;
    }
    if (a.owner !== b.owner) changes.push({ id, kind: 'owner', from: a.owner, to: b.owner });
    for (const key of ['evidence', 'permissions']) {
      const removed = a[key].filter(x => !b[key].includes(x)).sort();
      const added = b[key].filter(x => !a[key].includes(x)).sort();
      if (removed.length || added.length) changes.push({ id, kind: key, removed, added });
    }
  }
  return { before: left.size, after: right.size, changes };
}
