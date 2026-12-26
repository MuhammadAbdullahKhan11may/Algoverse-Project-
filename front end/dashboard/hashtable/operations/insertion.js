/*
 * Insertion of a key and its value. An existing key gets the new value instead of a second
 * entry. A chain takes the new node at its end. Open addressing stores the entry in the first
 * free slot of the probe sequence; a tombstone counts as free, but the probes go on behind it
 * until an empty slot, because the key may already be stored there.
 */
import { HashRun, condition, loadFactor, plural } from '../execution/HashRun.js';
import { buildProgram } from '../execution/program.js';
import { DELETED, OCCUPIED } from '../structures/hashTables.js';
import { compareBanner } from './searching.js';

function update(run, entry, where, value) {
  const old = entry.value;
  entry.value = value;
  run.held = null;
  run.status[entry.id] = 'inserted';
  run.step({
    line: 'ins.update',
    relatedLines: ['ins.updated'],
    title: `Replace the value ${old} by ${value}`,
    summary: `value = ${value}`,
    explanation: `Keys are unique, so ${where} keeps its key ${entry.key} and only its value changes. No entry is added.`,
    facts: [{ label: 'Value', value: `${old} → ${value}` }],
  });
  return 'updated';
}

function countStep(run, technique) {
  const { table, capacity: m } = run;
  const before = loadFactor(table.count, m);
  table.count += 1;
  run.step({
    line: 'ins.count',
    relatedLines: ['ins.done'],
    title: 'Count the new entry',
    summary: `count = ${table.count}`,
    explanation: `The load factor grows from ${before} to ${loadFactor(table.count, m)}. ${technique.open ? 'The closer it gets to 1, the longer the probe sequences become.' : 'It is the average length of a chain, and it can exceed 1.'}`,
    facts: [{ label: 'Load factor n / m', value: run.load() }],
  });
}

function insertChained(run, technique, key, value) {
  const { table } = run;
  run.v = { index: null, last: 'null', cur: null };
  const index = run.hashStep(key, 'ins.hash', 'index');
  let last = null;
  let cur = table.buckets[index];
  const nodes = table.chain(index).length;
  run.v.cur = cur?.key ?? 'null';
  run.step({
    line: 'ins.init',
    title: cur ? `Bucket ${index} is occupied` : `Bucket ${index} is empty`,
    summary: `cur = ${run.v.cur}`,
    explanation: cur
      ? `Bucket ${index} already has a chain of ${plural(nodes, 'node')}. The chain must be searched first, because key ${key} may already be in it.`
      : `No other key has index ${index}, so there is no collision.`,
    facts: [{ label: 'Bucket', value: index }, { label: 'Nodes in the chain', value: nodes }],
  });
  while (cur) {
    const equal = cur.key === key;
    run.count('comparisons');
    if (!equal) { run.count('collisions'); run.marks[index] = 'collision'; }
    run.status[cur.id] = equal ? 'match' : 'compared';
    run.step({
      line: 'ins.compare',
      relatedLines: ['ins.loop'],
      cond: condition(`${cur.key} == ${key}`, equal),
      banner: compareBanner(cur.key, key, 'node'),
      title: `Compare with key ${cur.key}`,
      summary: `${cur.key} ${equal ? '==' : '!='} ${key}`,
      explanation: equal ? `Key ${key} is already stored in this node.` : `${cur.key} is another key with the same index: a collision. It stays where it is.`,
      status: { [cur.id]: equal ? 'match' : 'comparing' },
      facts: [{ label: 'Same key', value: String(equal), tone: equal ? 'is-true' : 'is-false' }],
    });
    if (equal) return update(run, cur, 'the node', value);
    last = cur;
    cur = cur.next;
    run.v.last = last.key;
    run.v.cur = cur?.key ?? 'null';
    run.step({
      line: 'ins.move',
      title: cur ? 'Follow next' : 'Reach the end of the chain',
      summary: `last = ${run.v.last}, cur = ${run.v.cur}`,
      explanation: cur ? `last remembers node ${last.key}, and cur moves on to node ${cur.key}.` : `Key ${key} is not in the chain. last is its final node, ${last.key}.`,
      facts: [{ label: 'last', value: run.v.last }, { label: 'cur', value: run.v.cur }],
    });
  }
  const node = { ...table.entry(key, value), next: null };
  run.held = { label: 'new node, not linked yet', entry: { id: node.id, key, value }, status: 'new' };
  run.step({
    line: 'ins.create',
    title: `Create a node for ${key}`,
    summary: `node = ${key}:${value}`,
    explanation: 'The node holds the key and the value. Its next pointer is null, and nothing points to it yet.',
    facts: [{ label: 'Key', value: key }, { label: 'Value', value }],
  });
  if (last) last.next = node; else table.buckets[index] = node;
  run.held = null;
  run.status[node.id] = 'inserted';
  run.step({
    line: last ? 'ins.linkTail' : 'ins.linkHead',
    changed: last?.id ?? 'bucket',
    relatedLines: ['ins.where'],
    cond: condition('last is null', !last),
    title: last ? `Link it behind ${last.key}` : `Link it to bucket ${index}`,
    summary: last ? `${last.key}.next = ${key}` : `buckets[${index}] = ${key}`,
    explanation: last ? `The next pointer of node ${last.key} now points to the new node, the new end of the chain.` : `The bucket was empty, so it now points to the new node, its head.`,
    facts: [{ label: 'Chain length', value: table.chain(index).length }],
  });
  countStep(run, technique);
  return 'inserted';
}

function insertOpen(run, technique, key, value) {
  const { table } = run;
  run.v = { home: null, target: -1, i: null, index: null };
  const home = run.hashStep(key, 'ins.hash', 'home');
  let target = -1;
  for (let i = 0; i < table.probes; i += 1) {
    const index = run.probeStep(home, i, 'ins.probe', 'ins.loop');
    const slot = table.slots[index];
    if (slot.state === OCCUPIED) {
      const equal = slot.key === key;
      run.count('comparisons');
      if (!equal) run.count('collisions');
      run.probed(index, equal ? 'match' : 'collision');
      run.status[slot.id] = equal ? 'match' : 'compared';
      run.step({
        line: 'ins.compare',
        relatedLines: ['ins.check'],
        cond: condition(`${slot.key} == ${key}`, equal),
        banner: compareBanner(slot.key, key, `slot ${index}`),
        title: equal ? `Slot ${index} already holds ${key}` : `Collision in slot ${index}`,
        summary: `${slot.key} ${equal ? '==' : '!='} ${key}`,
        explanation: equal ? `Key ${key} is already in the table.` : `Slot ${index} is taken by key ${slot.key}, so another slot has to be tried.`,
        status: { [slot.id]: equal ? 'match' : 'comparing' },
        facts: [{ label: 'Slot', value: index }, { label: 'Key in the slot', value: slot.key }],
      });
      if (equal) return update(run, slot, `slot ${index}`, value);
      continue;
    }
    const first = target < 0;
    if (first) target = index;
    run.v.target = target;
    const tombstone = slot.state === DELETED;
    run.probed(index, tombstone ? 'tombstone' : 'free');
    const reuse = first ? '' : ` The tombstone in slot ${target} was found first, so the entry goes there.`;
    run.step({
      line: tombstone ? 'ins.remember' : 'ins.stop',
      relatedLines: ['ins.check', ...(first ? ['ins.remember'] : [])],
      cond: condition(`table[${index}] is EMPTY`, !tombstone),
      title: tombstone ? `Slot ${index} is a tombstone` : `Slot ${index} is empty`,
      summary: tombstone && !first ? 'keep probing' : `target = ${target}`,
      explanation: tombstone
        ? `${first ? `Slot ${index} can be reused, so it is remembered as the target.` : `Slot ${target} is already remembered.`} The probes go on, because key ${key} may still be stored behind a tombstone.`
        : `No key was ever stored here, so ${key} cannot be further along and the probes stop.${reuse}`,
      facts: [{ label: 'Slot', value: index }, { label: 'State', value: slot.state }, { label: 'target', value: target }],
    });
    if (!tombstone) break;
  }
  if (target < 0) return 'failed';
  const entry = table.store(target, key, value);
  table.count -= 1; // counted in its own step below
  run.held = null;
  run.at = target;
  run.marks[target] = 'stored';
  run.v.index = target;
  run.status[entry.id] = 'inserted';
  run.step({
    line: 'ins.store',
    relatedLines: ['ins.where'],
    cond: condition('target == -1', false),
    title: `Store ${key}:${value} in slot ${target}`,
    summary: `table[${target}] = ${key}:${value}`,
    explanation: `The key, the value and the state OCCUPIED are written to slot ${target}. ${target === home ? 'It is the home slot.' : `The home slot is ${home}, but a search follows the same probes and finds the entry here.`}`,
    facts: [{ label: 'Home slot', value: home }, { label: 'Stored in', value: target }, { label: 'Probes', value: run.counters.probes }],
  });
  countStep(run, technique);
  return 'inserted';
}

export function insertStates(technique, setup, key, value) {
  const run = new HashRun(technique, setup, { operation: 'insertion', variant: 'put', codeCaption: `Insert ${key}:${value}` });
  const { table, capacity: m } = run;
  run.v = technique.open ? { home: null, target: null, i: null, index: null } : { index: null, last: null, cur: null };
  run.held = { label: 'to insert', entry: { id: 'new', key, value }, status: 'new' };
  run.step({
    line: 'build',
    title: `Insert ${key}:${value}`,
    summary: 'Ready',
    explanation: `Key ${key} is hashed to find its place. The value ${value} is only stored with it and never affects the index.`,
    facts: [{ label: 'Key', value: key }, { label: 'Value', value }, { label: 'Load factor n / m', value: run.load() }],
  });
  const result = technique.open ? insertOpen(run, technique, key, value) : insertChained(run, technique, key, value);
  run.output = `insert(${key}): ${result}`;
  run.printTable();
  if (result === 'failed') run.held.label = 'not stored';
  const free = m - table.count;
  const texts = {
    inserted: ['Insertion completed', `Key ${key} is stored after ${plural(run.counters.collisions, 'collision')}.`],
    updated: ['Value updated', `Key ${key} was already in the table, so its value was replaced. The number of entries is still ${table.count}.`],
    failed: technique.prime && free
      ? ['No free slot reached', `All ${table.probes} slots that the probe sequence of ${key} can reach are occupied. ${plural(free, 'slot is', 'slots are')} still free, but i² never leads there. The table is unchanged, and key ${key} was not stored. A larger prime capacity solves this.`]
      : ['The table is full', `Every slot is occupied, so key ${key} was not stored. The table is unchanged. This table has a fixed capacity; a larger one would need all entries to be hashed again.`],
  };
  run.step({
    line: result === 'failed' ? 'ins.full' : 'report',
    relatedLines: result === 'failed' ? ['ins.where', 'report'] : [],
    phase: 'complete',
    ...(result !== 'inserted' && { outcome: result === 'failed' ? 'overflow' : 'updated' }),
    ...(result === 'failed' && { cond: condition('target == -1', true) }),
    title: texts[result][0],
    summary: `insert returns "${result}"`,
    explanation: texts[result][1],
    facts: [{ label: 'Result', value: result }, { label: 'Collisions', value: run.counters.collisions }, { label: 'Load factor n / m', value: run.load() }],
  });
  return run.finish();
}

export const insertCode = (technique, lang, setup, key, value) => buildProgram(technique, lang, setup, {
  main: lang === 'cpp'
    ? [[`cout << "insert(${key}): " << table.insert(${key}, ${value}) << endl;`, 'report'], ['table.print();', 'report']]
    : [[`print("insert(${key}):", table.insert(${key}, ${value}))`, 'report'], ['table.print()', 'report']],
});
