/*
 * Runs every operation on samples and on random input and checks each execution state against a
 * model written separately from the module. Run: node tests/logic.test.mjs [runs per operation] [seed]
 */
import { SAMPLES, operationsFor } from '../hashCatalog.js';
import { TECHNIQUES, MAX_CAPACITY, MAX_ENTRIES, fittingCapacity, isPrime, unplacedKey } from '../structures/techniques.js';
import { validateHashInput } from '../operations/validation.js';
import { randomInput } from '../operations/randomInput.js';
import { hashFunction } from '../structures/hashFunction.js';

const RUNS = Number(process.argv[2] ?? 1200);
let seed = Number(process.argv[3] ?? 20261225);
const rnd = (a, b) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return a + ((seed >>> 8) % (b - a + 1)); };

let checks = 0; let failed = 0; let runs = 0; let states = 0;
const tally = {};
let where = '';
const ok = (cond, what) => { checks += 1; if (!cond) { failed += 1; if (failed <= 25) console.log(`FAIL ${where}: ${what}`); } };

/* ---------- The model: arrays of [key, value], written from the definitions ---------- */
const mod = (a, m) => { let r = a; while (r < 0) r += m; while (r >= m) r -= m; return r; };
// Custom functions, written again as plain code. `home` is the function of the current run.
const CUSTOM = {
  key: (k) => k, 'key * 3 + 1': (k) => 3 * k + 1, '-key': (k) => -k, 'key * 0': () => 0, 'key * key + m': (k, m) => k * k + m,
  '(key % 10 + 7) * (m - 1)': (k, m) => (mod(k, 10) + 7) * (m - 1), 'key % 3 - 50': (k) => mod(k, 3) - 50, 'key * 1001': (k) => k * 1001,
};
let hashText = 'key';
const home = (key, m) => { const v = CUSTOM[hashText](key, m); return v - m * Math.floor(v / m); };
const sequence = (id, key, m) => {
  const h = home(key, m);
  if (id === 'linear') return Array.from({ length: m }, (_, i) => mod(h + i, m));
  const seen = []; // quadratic: every different slot of the infinite sequence, in order
  for (let i = 0; i < 2 * m; i += 1) { const s = mod(h + i * i, m); if (!seen.includes(s)) seen.push(s); }
  return seen;
};
class Model {
  constructor(id, m) { this.id = id; this.m = m; this.rows = Array.from({ length: m }, () => (id === 'chaining' ? [] : null)); }

  look(key) {
    if (this.id === 'chaining') { const b = home(key, this.m); const k = this.rows[b].findIndex((e) => e[0] === key); return k < 0 ? null : [b, k]; }
    for (const s of sequence(this.id, key, this.m)) { if (this.rows[s] === null) return null; if (this.rows[s] !== 'X' && this.rows[s][0] === key) return [s]; }
    return null;
  }

  insert(key, value) {
    const hit = this.look(key);
    if (this.id === 'chaining') { if (hit) this.rows[hit[0]][hit[1]][1] = value; else this.rows[home(key, this.m)].push([key, value]); return hit ? 'updated' : 'inserted'; }
    if (hit) { this.rows[hit[0]][1] = value; return 'updated'; }
    const free = sequence(this.id, key, this.m).find((s) => this.rows[s] === null || this.rows[s] === 'X');
    if (free === undefined) return 'failed';
    this.rows[free] = [key, value];
    return 'inserted';
  }

  erase(key) {
    const hit = this.look(key);
    if (!hit) return false;
    if (this.id === 'chaining') this.rows[hit[0]].splice(hit[1], 1); else this.rows[hit[0]] = 'X';
    return true;
  }

  entries() { return this.id === 'chaining' ? this.rows.flat() : this.rows.filter((r) => r && r !== 'X'); }

  text() { return this.rows.map((r, i) => `[${i}] ${this.id === 'chaining' ? r.map((e) => e.join(':')).join(' -> ') || '-' : r === null ? '-' : r === 'X' ? 'deleted' : r.join(':')}`).join('\n'); }
}
/* A state's table in the form of the model. */
const rowsOf = (table) => table.rows.map((r) => (table.open ? (r.state === 'occupied' ? [r.key, r.value] : r.state === 'deleted' ? 'X' : null) : r.map((e) => [e.key, e.value])));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function checkStates(id, list, codes, m) {
  list.forEach((s, i) => {
    states += 1;
    ok(s.step === i && s.stats.totalSteps === list.length - 1, 'step numbers');
    ok((s.phase === 'complete') === (i === list.length - 1) && (s.phase === 'ready') === (i === 0), 'phase');
    ok(s.title && s.summary && s.explanation && !/undefined|NaN|null null|\[object/.test(`${s.title}${s.summary}${s.explanation}${JSON.stringify(s.facts)}${JSON.stringify(s.vars)}${s.calc}`), `texts of step ${i}: ${s.title} / ${s.explanation}`);
    for (const lang of ['cpp', 'python']) [s.line, ...s.relatedLines].forEach((k) => ok(codes[lang].map[k]?.length, `${lang} has no line for "${k}"`));
    const rows = rowsOf(s.table);
    const entries = s.table.open ? rows.filter((r) => r && r !== 'X') : rows.flat();
    ok(rows.length === m, 'number of rows');
    ok(new Set(entries.map((e) => e[0])).size === entries.length, 'a key twice in the table');
    // Every stored key can be found by its own bucket or probe sequence, in every state.
    const model = new Model(id, m);
    model.rows = rows;
    ok(entries.every((e) => model.look(e[0])), `step ${i}: an entry cannot be found`);
    const half = ['ins.store', 'del.bury', 'ins.linkHead', 'ins.linkTail', 'del.unlinkHead', 'del.unlinkNext', 'del.free'].includes(s.line);
    ok(half ? Math.abs(s.table.count - entries.length) === 1 : s.table.count === entries.length, `step ${i}: count ${s.table.count}, entries ${entries.length}`);
  });
}

function checkPath(id, s, key, m) {
  if (id === 'chaining') { ok(!s.path.length, 'a chain has no probes'); return; }
  ok(same(s.path.map((p) => p.index), sequence(id, key, m).slice(0, s.path.length)), `probe sequence ${s.path.map((p) => p.index)}`);
  ok(s.stats.probes === s.path.length, 'probe counter');
}

// Collisions of a lookup: other keys met before the key, an empty slot or the end of the chain
function collisionsOf(model, id, key, m) {
  const met = id === 'chaining' ? model.rows[home(key, m)] : sequence(id, key, m).map((i) => model.rows[i]);
  const end = met.findIndex((e) => !e || e[0] === key);
  return (end < 0 ? met : met.slice(0, end)).filter((e) => e !== 'X').length;
}

const SPECS = Object.fromEntries(Object.keys(TECHNIQUES).map((id) => [id, operationsFor(id)]));

function runOne(id, op, keys, params) {
  const m = params.capacity;
  hashText = params.hash;
  where = `${id} ${op} [${keys}] ${JSON.stringify(params)}`;
  const spec = SPECS[id][op];
  const variant = Object.keys(spec.variants)[0];
  const list = spec.states(variant, keys, params);
  const codes = { cpp: spec.code('cpp', variant, keys, params), python: spec.code('python', variant, keys, params) };
  runs += 1;
  tally[`${id} ${op}`] = (tally[`${id} ${op}`] ?? 0) + 1;
  checkStates(id, list, codes, m);
  const model = new Model(id, m);
  keys.forEach((k, i) => ok(model.insert(k, params.entryValues[i]) === 'inserted', 'valid input'));
  params.deleted.forEach((k) => model.erase(k));
  ok(same(rowsOf(list[0].table), model.rows), 'first table');
  const last = list.at(-1);
  const start = JSON.stringify(list[0].table);
  const unchanged = () => ok(list.every((s) => JSON.stringify(s.table) === start), 'the table must not change');

  if (['searching', 'insertion', 'deletion'].includes(op)) {
    const want = collisionsOf(model, id, op === 'searching' ? params.target : params.key, m);
    ok(last.stats.collisions === want, `collisions ${last.stats.collisions}, expected ${want}`);
  }

  if (op === 'traversal') {
    unchanged();
    ok(last.output === `Traversal:${model.entries().map((e) => ` ${e.join(':')}`).join('') || ' (empty)'}`, `output ${last.output}`);
    ok(id === 'chaining' || list.length === m + 2, 'one step per slot');
  } else if (op === 'searching') {
    unchanged();
    checkPath(id, last, params.target, m);
    const hit = model.look(params.target);
    const entry = hit && (id === 'chaining' ? model.rows[hit[0]][hit[1]] : model.rows[hit[0]]);
    ok(last.outcome === (hit ? 'found' : 'not-found'), 'outcome');
    ok(last.output === (hit ? `Found key ${params.target} ${id === 'chaining' ? 'in bucket' : 'at index'} ${hit[0]}, value ${entry[1]}` : `Key ${params.target} is not in the table`), `output ${last.output}`);
    ok(!hit || hit.length === 1 || last.stats.comparisons === hit[1] + 1, 'comparisons in the chain');
  } else if (op === 'insertion') {
    const result = model.insert(params.key, params.newValue);
    ok(last.output === `insert(${params.key}): ${result}\n${model.text()}`, `output ${last.output.split('\n')[0]}, expected ${result}`);
    ok(same(rowsOf(last.table), model.rows), 'final table');
    ok(last.outcome === { inserted: undefined, updated: 'updated', failed: 'overflow' }[result], 'outcome');
    if (result === 'failed') unchanged();
    checkPath(id, last, params.key, m);
    ok(Boolean(last.held) === (result === 'failed'), 'only a failed insertion leaves its entry outside the table');
    tally[`${id} ${result}`] = (tally[`${id} ${result}`] ?? 0) + 1;
  } else {
    const erased = model.erase(params.key);
    ok(last.output === `erase(${params.key}): ${erased ? 'deleted' : 'not found'}\n${model.text()}`, 'output');
    ok(same(rowsOf(last.table), model.rows), 'final table');
    ok(last.outcome === (erased ? undefined : 'not-found'), 'outcome');
    if (!erased) unchanged();
    checkPath(id, last, params.key, m);
    // Everything else is still found, with its own probe sequence.
    model.entries().forEach(([k, v]) => {
      const s = SPECS[id].searching.states('lookup', keys, { ...params, deleted: [...params.deleted, ...(erased ? [params.key] : [])], target: k }).at(-1);
      ok(s.outcome === 'found' && s.output.endsWith(`value ${v}`), `key ${k} is lost after deleting ${params.key}`);
    });
  }
  ok(last.result.before.length === new Set(keys).size - params.deleted.length, 'result: before');
}

// 1. All samples, with every technique
for (const [op, samples] of Object.entries(SAMPLES)) for (const [, { values, ...params }] of samples) for (const id of Object.keys(TECHNIQUES)) runOne(id, op, values, params);

// 2. Random input: crowded tables, negative keys, tombstones, every capacity, built-in and custom hash functions
const pickText = () => Object.keys(CUSTOM)[rnd(0, Object.keys(CUSTOM).length - 1)];
for (const id of Object.keys(TECHNIQUES)) {
  for (const op of Object.keys(SAMPLES)) {
    for (let r = 0; r < RUNS; r += 1) {
      const n = rnd(0, MAX_ENTRIES);
      const span = [12, 60, 999][rnd(0, 2)];
      const keys = [];
      while (keys.length < n) { const k = rnd(-span, span); if (!keys.includes(k)) keys.push(k); }
      const hash = r % 3 ? pickText() : 'key';
      const capacity = fittingCapacity(TECHNIQUES[id], keys, r % 2 ? 2 : rnd(2, MAX_CAPACITY), hashFunction(hash));
      const near = keys.length && rnd(0, 9) < 5 ? keys[rnd(0, n - 1)] : rnd(-span, span);
      const params = { capacity, hash, entryValues: keys.map(() => rnd(-999, 999)), deleted: keys.filter(() => rnd(0, 3) === 0), target: near, key: near, newValue: rnd(-999, 999) };
      runOne(id, op, keys, params);
    }
  }
}

hashText = 'key';

// 3. Probe coverage: linear reaches every slot; quadratic with a prime reaches exactly floor(m / 2) + 1, without repeats
where = 'coverage';
for (let m = 2; m <= MAX_CAPACITY; m += 1) {
  for (let h = 0; h < m; h += 1) {
    ok(new Set(sequence('linear', h, m)).size === m, `linear m=${m}`);
    if (isPrime(m)) {
      const { probes, offset } = TECHNIQUES.quadratic;
      const tried = Array.from({ length: probes(m) }, (_, i) => (h + offset(i)) % m);
      ok(probes(m) === Math.floor(m / 2) + 1 && same(tried, sequence('quadratic', h, m)), `quadratic m=${m}`);
    }
  }
}
// 12 keys always fit with m = 23, also if all collide
ok(unplacedKey(TECHNIQUES.quadratic, Array.from({ length: 12 }, (_, i) => 5 + 23 * i), 23) === null, '12 colliding keys at m = 23');
ok(unplacedKey(TECHNIQUES.quadratic, Array.from({ length: 13 }, (_, i) => 5 + 23 * i), 23) !== null, 'a 13th colliding key exhausts the sequence');

// 4. Input rules
where = 'validation';
const F = ['key', 'newValue', 'entryValues', 'capacity', 'deleted'];
const T = { key: '3', newValue: '30', entryValues: '', capacity: '7', deleted: '', target: '3' };
const check = (id, keys, texts, fields = F) => validateHashInput(TECHNIQUES[id], keys, { ...T, ...texts }, fields);
const rejects = (id, keys, texts, pattern, field) => {
  const { errors, invalid } = check(id, keys, texts);
  ok(errors.length && pattern.test(errors.join(' ')) && (!field || invalid[field]), `${JSON.stringify([keys, texts])} should give ${pattern}, got: ${errors}`);
};
for (const id of Object.keys(TECHNIQUES)) {
  ok(!check(id, ['1', ' 2 ', '-9'], {}).errors.length, 'valid input');
  ok(!check(id, [], {}).errors.length, 'an empty table is valid');
  ok(same(check(id, ['4', '-3'], { entryValues: '7' }).params.entryValues, [7, -30]), 'missing values are key × 10');
  ok(!check(id, ['500'], { entryValues: '5000' }).errors.length, 'key × 10 may be larger than 999');
  ok(!check(id, [], { entryValues: '1,2', deleted: '4' }).errors.length, 'after Clear the lists are ignored');
  rejects(id, ['1', ''], {}, /Key 2 is empty/);
  rejects(id, ['1', 'x'], {}, /not an integer/);
  rejects(id, ['1000'], {}, /between -999 and 999/);
  rejects(id, ['5', '05', '6', '6'], {}, /Key 5 appears more than once.*Key 6 appears/);
  rejects(id, Array.from({ length: 13 }, (_, i) => `${i}`), {}, /maximum here is 12/);
  rejects(id, ['1'], { capacity: '' }, /Enter the capacity/, 'capacity');
  rejects(id, ['1'], { capacity: '1' }, /out of range/, 'capacity');
  rejects(id, ['1'], { capacity: '24' }, /out of range/, 'capacity');
  rejects(id, ['1'], { capacity: '7.5' }, /not valid/, 'capacity');
  rejects(id, ['1'], { key: '' }, /Enter the key to insert/, 'key');
  rejects(id, ['1'], { key: '1.5' }, /decimal/, 'key');
  rejects(id, ['1'], { newValue: 'abc' }, /not a whole number/, 'newValue');
  rejects(id, ['1'], { entryValues: '1,2' }, /1 key but 2 values/, 'entryValues');
  rejects(id, ['1', '2'], { entryValues: '1,b' }, /not a whole number/, 'entryValues');
  rejects(id, ['1'], { deleted: '2' }, /not one of the keys/, 'deleted');
  rejects(id, ['1'], { deleted: '1,1' }, /more than once under/, 'deleted');
}
ok(check('linear', ['1', '2'], { capacity: '8' }).params.capacity === 8, 'linear accepts any capacity');
rejects('quadratic', ['1'], { capacity: '8' }, /not prime.*Use 7 or 11/, 'capacity');
rejects('linear', ['1', '2', '3', '4'], { capacity: '3' }, /4 keys do not fit into 3 slots.*4 or more/, 'capacity');
rejects('quadratic', ['0', '7', '14', '21', '28'], { capacity: '7' }, /finds no free slot.*11/, 'capacity');
ok(!check('chaining', ['1', '2', '3', '4'], { capacity: '2' }).errors.length, 'chains have no limit');

for (const id of Object.keys(TECHNIQUES)) {
  ok(same([check(id, ['1'], {}).params.hash, check(id, ['1'], { hash: ' key*3+1 ' }).params.hash], ['key', 'key * 3 + 1']), 'the hash function is read');
  rejects(id, ['1'], { hash: '' }, /Enter the hash function/, 'hash');
  rejects(id, ['1'], { hash: 'key / 2' }, /Hash function: "\/" at character 5/, 'hash');
  rejects(id, ['1'], { hash: 'alert(key)' }, /not known/, 'hash');
}
rejects('quadratic', ['1', '2', '3', '4', '5'], { hash: 'key * 0' }, /finds no free slot.*11/, 'capacity');
ok(!check('linear', ['1', '2', '3', '4', '5', '6', '7'], { hash: 'key * 0' }).errors.length, 'linear probing still reaches every slot');

// 5. Random button: always valid, always a collision, with every hash function
where = 'random input';
for (const hash of Object.keys(CUSTOM)) {
  hashText = hash;
  for (const id of Object.keys(TECHNIQUES)) {
    for (const op of Object.keys(SAMPLES)) {
      for (let r = 0; r < 60; r += 1) {
        const { values, params } = randomInput(TECHNIQUES[id], op, hashFunction(hash));
        ok(params.hash === hash, 'keeps the hash function');
        const texts = Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]));
        const { errors } = validateHashInput(TECHNIQUES[id], values.map(String), texts, SPECS[id][op].fields);
        ok(!errors.length, `${errors}`);
        ok(new Set(values.map((k) => home(k, params.capacity))).size < values.length, 'a collision');
      }
    }
  }
}

console.log(tally);
console.log(`${runs} runs, ${states} states, ${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
