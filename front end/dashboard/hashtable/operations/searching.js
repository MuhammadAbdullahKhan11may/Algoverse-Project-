/*
 * Search by key: hash it, then follow the chain of its bucket or the probe sequence of the
 * insertion. In open addressing an empty slot ends the search, a tombstone does not.
 */
import { HashRun, condition, plural } from '../execution/HashRun.js';
import { buildProgram } from '../execution/program.js';
import { DELETED, EMPTY } from '../structures/hashTables.js';

export function compareBanner(key, target, left) {
  const equal = key === target;
  return {
    kind: 'compare', op: equal ? '==' : '≠', tone: equal ? 'match' : 'info',
    left: { label: left, value: key }, right: { label: 'key', value: target }, verdict: equal ? 'match' : 'collision',
  };
}

/* find(key) in an open table, step by step. Deletion uses it too. Returns the slot index or -1. */
export function findOpen(run, key) {
  const { table } = run;
  run.v = { home: null, i: null, index: null };
  const home = run.hashStep(key, 'find.hash', 'home');
  for (let i = 0; i < table.probes; i += 1) {
    const index = run.probeStep(home, i, 'find.probe', 'find.loop');
    const slot = table.slots[index];
    if (slot.state === EMPTY) {
      run.probed(index, 'free');
      run.step({
        line: 'find.empty',
        relatedLines: ['find.absent'],
        cond: condition(`table[${index}] is EMPTY`, true),
        title: `Slot ${index} is empty: stop`,
        summary: 'return -1',
        explanation: `An insertion of ${key} would have used this slot at the latest. It was never used, so ${key} is not in the table and no further probe is needed.`,
        facts: [{ label: 'Slot', value: index }, { label: 'State', value: 'empty' }],
      });
      return -1;
    }
    if (slot.state === DELETED) {
      run.probed(index, 'tombstone');
      run.step({
        line: 'find.compare',
        relatedLines: ['find.empty'],
        cond: condition(`table[${index}] is OCCUPIED`, false),
        title: `Slot ${index} is a tombstone: go on`,
        summary: 'deleted, keep probing',
        explanation: `An entry was deleted here. ${key} may have been inserted while this slot was still in use, so it can be further along the probe sequence. Stopping here would be wrong.`,
        facts: [{ label: 'Slot', value: index }, { label: 'State', value: 'deleted' }],
      });
    } else {
      const equal = slot.key === key;
      run.count('comparisons');
      if (!equal) run.count('collisions');
      run.probed(index, equal ? 'match' : 'collision');
      run.status[slot.id] = equal ? 'match' : 'compared';
      run.step({
        line: equal ? 'find.found' : 'find.compare',
        relatedLines: equal ? ['find.compare'] : [],
        cond: condition(`${slot.key} == ${key}`, equal),
        banner: compareBanner(slot.key, key, `slot ${index}`),
        title: equal ? `Slot ${index} holds the key` : `Collision in slot ${index}`,
        summary: `${slot.key} ${equal ? '==' : '!='} ${key}`,
        explanation: equal ? `Slot ${index} holds key ${key}, so find returns ${index}.` : `Slot ${index} is taken by key ${slot.key}. ${key} can still be at a later probe.`,
        status: { [slot.id]: equal ? 'match' : 'comparing' },
        facts: [{ label: 'Slot', value: index }, { label: 'Key in the slot', value: slot.key }, { label: 'Same key', value: String(equal), tone: equal ? 'is-true' : 'is-false' }],
      });
      if (equal) return index;
    }
  }
  run.step({
    line: 'find.exhausted',
    relatedLines: ['find.loop'],
    cond: condition(`${table.probes} < ${table.probes}`, false),
    title: 'Every probe was used',
    summary: 'return -1',
    explanation: `All ${table.probes} slots of the probe sequence were checked and none holds ${key}. ${run.technique.prime ? 'Further probes would only visit the same slots again.' : 'These are all the slots of the table.'}`,
    facts: [{ label: 'Probes', value: table.probes }],
  });
  return -1;
}

function findChained(run, key) {
  const { table } = run;
  run.v = { index: null, cur: null };
  const index = run.hashStep(key, 'find.hash', 'index');
  const chain = table.chain(index);
  run.v.cur = chain[0]?.key ?? 'null';
  run.step({
    line: 'find.head',
    title: chain.length ? `Start at the head of bucket ${index}` : `Bucket ${index} is empty`,
    summary: `cur = ${chain[0]?.key ?? 'null'}`,
    explanation: chain.length ? `cur points to the first of ${plural(chain.length, 'node')} in this bucket. All other buckets are ignored.` : `The bucket is null, so no stored key has index ${index}.`,
    facts: [{ label: 'Bucket', value: index }, { label: 'Nodes in the chain', value: chain.length }],
  });
  for (const [k, node] of chain.entries()) {
    const equal = node.key === key;
    run.count('comparisons');
    if (!equal) run.count('collisions');
    run.status[node.id] = equal ? 'match' : 'compared';
    run.step({
      line: 'find.compare',
      relatedLines: ['find.loop', ...(equal ? ['find.found'] : [])],
      cond: condition(`${node.key} == ${key}`, equal),
      banner: compareBanner(node.key, key, `node ${k + 1}`),
      title: `Compare node ${k + 1} (${node.key})`,
      summary: `${node.key} ${equal ? '==' : '!='} ${key}`,
      explanation: equal ? `Node ${k + 1} of bucket ${index} holds key ${key}, so find returns it.` : `Key ${node.key} has the same index ${index} but is a different key: a collision. The search goes on in the chain.`,
      status: { [node.id]: equal ? 'match' : 'comparing' },
      facts: [{ label: 'Node', value: `${k + 1} of ${chain.length}` }, { label: 'Same key', value: String(equal), tone: equal ? 'is-true' : 'is-false' }],
    });
    if (equal) return node;
    run.v.cur = node.next?.key ?? 'null';
    run.step({
      line: 'find.move',
      title: node.next ? 'Follow next' : 'Reach the end of the chain',
      summary: `cur = ${run.v.cur}`,
      explanation: node.next ? `cur moves to the next node of the chain, ${node.next.key}.` : 'The next pointer is null: this was the last node.',
      facts: [{ label: 'cur', value: run.v.cur }],
    });
  }
  run.step({
    line: 'find.absent',
    relatedLines: ['find.loop'],
    cond: condition('cur is a node', false),
    title: 'The chain has ended',
    summary: 'return null',
    explanation: `${chain.length ? `None of the ${plural(chain.length, 'node')} in bucket ${index} holds` : `Bucket ${index} has no nodes, so it cannot hold`} ${key}. No other bucket has to be checked.`,
    facts: [{ label: 'Comparisons', value: chain.length }],
  });
  return null;
}

export function searchStates(technique, setup, target) {
  const run = new HashRun(technique, setup, { operation: 'searching', variant: 'lookup', codeCaption: `Search for key ${target}` });
  run.v = technique.open ? { home: null, i: null, index: null } : { index: null, cur: null };
  run.step({
    line: 'build',
    title: `Search for key ${target}`,
    summary: 'Ready',
    explanation: technique.open
      ? `The search hashes ${target} and repeats the probe sequence of its insertion, until it meets the key or a slot that was never used.`
      : `The search hashes ${target} to find its bucket and compares only the keys in that bucket's chain.`,
    facts: [{ label: 'Key to find', value: target }, { label: 'Entries n', value: run.table.count }],
  });
  const hit = technique.open ? findOpen(run, target) : findChained(run, target);
  const entry = technique.open ? run.table.slots[hit] ?? null : hit;
  const index = technique.open ? hit : run.table.hash(target);
  run.output = entry
    ? `Found key ${target} ${technique.open ? 'at index' : 'in bucket'} ${index}, value ${entry.value}`
    : `Key ${target} is not in the table`;
  const { comparisons, probes } = run.counters;
  run.step({
    line: entry ? 'report.found' : 'report.missing',
    relatedLines: ['report.call'],
    phase: 'complete',
    outcome: entry ? 'found' : 'not-found',
    title: entry ? 'Key found' : 'Key not found',
    summary: entry ? `value ${entry.value}` : 'not in the table',
    explanation: `${run.output}, after ${technique.open ? `${plural(probes, 'probe')} and ` : ''}${plural(comparisons, 'key comparison')}. The table did not change.`,
    facts: [
      { label: 'Result', value: entry ? `${technique.open ? 'slot' : 'bucket'} ${index}, value ${entry.value}` : 'not found' },
      ...(technique.open ? [{ label: 'Probes', value: probes }] : []),
      { label: 'Comparisons', value: comparisons },
    ],
  });
  return run.finish();
}

const MAIN = {
  open: {
    cpp: [
      ['int index = table.find(target);', 'report.call'],
      ['if (index != -1) {'],
      ['    cout << "Found key " << target << " at index " << index;', 'report.found'],
      ['    cout << ", value " << table.valueAt(index) << endl;', 'report.found'],
    ],
    python: [
      ['index = table.find(target)', 'report.call'],
      ['if index != -1:'],
      ['    print(f"Found key {target} at index {index}, value {table.value_at(index)}")', 'report.found'],
    ],
  },
  chaining: {
    cpp: [
      ['const Node* node = table.find(target);', 'report.call'],
      ['if (node != nullptr) {'],
      ['    cout << "Found key " << target << " in bucket " << table.hash(target);', 'report.found'],
      ['    cout << ", value " << node->value << endl;', 'report.found'],
    ],
    python: [
      ['node = table.find(target)', 'report.call'],
      ['if node is not None:'],
      ['    print(f"Found key {target} in bucket {table.hash(target)}, value {node.value}")', 'report.found'],
    ],
  },
};

export const searchCode = (technique, lang, setup, target) => buildProgram(technique, lang, setup, {
  members: technique.open ? ['find', 'valueAt'] : ['find'],
  main: lang === 'cpp'
    ? [[`int target = ${target};`], ...MAIN[technique.open ? 'open' : 'chaining'].cpp, ['} else {'], ['    cout << "Key " << target << " is not in the table" << endl;', 'report.missing'], ['}']]
    : [[`target = ${target}`], ...MAIN[technique.open ? 'open' : 'chaining'].python, ['else:'], ['    print(f"Key {target} is not in the table")', 'report.missing']],
});
