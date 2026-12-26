/*
 * Deletion by key. A chain unlinks the node and frees it. Open addressing leaves a tombstone:
 * an empty slot would end the search for every key that was stored behind this one.
 */
import { HashRun, condition, loadFactor, plural } from '../execution/HashRun.js';
import { buildProgram } from '../execution/program.js';
import { compareBanner, findOpen } from './searching.js';

function countStep(run) {
  const { table, capacity: m } = run;
  run.step({
    line: 'del.count',
    title: 'Count one entry less',
    summary: `count = ${table.count}`,
    explanation: `The load factor is now ${loadFactor(table.count, m)}.${run.technique.open ? ' Tombstones are not entries, but they still lengthen the probe sequences.' : ''}`,
    facts: [{ label: 'Load factor n / m', value: run.load() }],
  });
}

function eraseOpen(run, key) {
  const { table } = run;
  const index = findOpen(run, key);
  if (index < 0) return false;
  table.bury(index);
  table.count += 1; // counted in its own step below
  run.marks[index] = 'tombstone';
  run.step({
    line: 'del.bury',
    relatedLines: ['del.find'],
    cond: condition(`${index} == -1`, false),
    title: `Turn slot ${index} into a tombstone`,
    summary: `table[${index}] = DELETED`,
    explanation: `The entry is gone, but the slot is marked as deleted, not empty. A search that passes slot ${index} must go on, or keys stored behind it could no longer be found.`,
    facts: [{ label: 'Slot', value: index }, { label: 'State', value: 'occupied → deleted' }],
  });
  table.count -= 1;
  countStep(run);
  return true;
}

function eraseChained(run, key) {
  const { table } = run;
  run.v = { index: null, prev: 'null', cur: null };
  const index = run.hashStep(key, 'del.hash', 'index');
  let prev = null;
  let cur = table.buckets[index];
  const nodes = table.chain(index).length;
  run.v.cur = cur?.key ?? 'null';
  run.step({
    line: 'del.init',
    title: cur ? `Start at the head of bucket ${index}` : `Bucket ${index} is empty`,
    summary: `prev = null, cur = ${run.v.cur}`,
    explanation: cur ? `The chain has ${plural(nodes, 'node')}. prev follows one node behind cur, because unlinking a node changes the pointer in front of it.` : `No stored key has index ${index}.`,
    facts: [{ label: 'Bucket', value: index }, { label: 'Nodes in the chain', value: nodes }],
  });
  while (cur) {
    const equal = cur.key === key;
    run.count('comparisons');
    if (!equal) run.count('collisions');
    run.status[cur.id] = equal ? 'match' : 'compared';
    run.step({
      line: 'del.compare',
      cond: condition(`${cur.key} != ${key}`, !equal),
      banner: compareBanner(cur.key, key, 'node'),
      title: `Compare with key ${cur.key}`,
      summary: `${cur.key} ${equal ? '==' : '!='} ${key}`,
      explanation: equal ? `This is the node to delete, so the loop stops.` : `${cur.key} is another key with the same index.`,
      status: { [cur.id]: equal ? 'match' : 'comparing' },
      facts: [{ label: 'Same key', value: String(equal), tone: equal ? 'is-true' : 'is-false' }],
    });
    if (equal) break;
    prev = cur;
    cur = cur.next;
    run.v.prev = prev.key;
    run.v.cur = cur?.key ?? 'null';
    run.step({
      line: 'del.move',
      title: cur ? 'Follow next' : 'Reach the end of the chain',
      summary: `prev = ${run.v.prev}, cur = ${run.v.cur}`,
      explanation: cur ? `prev is node ${prev.key} and cur is node ${cur.key}.` : 'The next pointer is null: this was the last node.',
      facts: [{ label: 'prev', value: run.v.prev }, { label: 'cur', value: run.v.cur }],
    });
  }
  if (!cur) {
    run.step({
      line: 'del.check',
      relatedLines: ['del.absent'],
      cond: condition('cur is null', true),
      title: 'The key is not in the chain',
      summary: 'return false',
      explanation: `Bucket ${index} is the only place where ${key} could be, so nothing is deleted.`,
      facts: [{ label: 'Comparisons', value: nodes }],
    });
    return false;
  }
  const place = !prev ? (cur.next ? 'first' : 'only') : cur.next ? 'middle' : 'last';
  const after = cur.next ? `node ${cur.next.key}` : 'null';
  if (prev) prev.next = cur.next; else table.buckets[index] = cur.next;
  run.held = { label: 'unlinked, not freed yet', entry: { id: cur.id, key: cur.key, value: cur.value }, status: 'deleting' };
  run.step({
    line: prev ? 'del.unlinkNext' : 'del.unlinkHead',
    changed: prev?.id ?? 'bucket',
    relatedLines: ['del.where'],
    cond: condition('prev is null', !prev),
    title: `Unlink the ${place} node`,
    summary: prev ? `${prev.key}.next = ${cur.next?.key ?? 'null'}` : `buckets[${index}] = ${cur.next?.key ?? 'null'}`,
    explanation: prev ? `The next pointer of node ${prev.key} skips node ${key} and now points to ${after}.` : `Node ${key} was the head, so the bucket itself now points to ${after}.`,
    facts: [{ label: 'Position', value: `${place} of ${nodes}` }, { label: 'Chain length', value: nodes - 1 }],
  });
  run.held = null;
  run.v.cur = 'freed';
  run.step({
    line: 'del.free',
    title: 'Free the node',
    summary: 'delete cur',
    explanation: 'Nothing in the table points to the node any more. C++ must delete it; Python frees it automatically.',
    facts: [{ label: 'Freed', value: key }],
  });
  table.count -= 1;
  countStep(run);
  return true;
}

export function deleteStates(technique, setup, key) {
  const run = new HashRun(technique, setup, { operation: 'deletion', variant: 'remove', codeCaption: `Delete key ${key}` });
  run.v = technique.open ? { home: null, i: null, index: null } : { index: null, prev: null, cur: null };
  run.step({
    line: 'build',
    title: `Delete key ${key}`,
    summary: 'Ready',
    explanation: technique.open ? `The key is first found by its probe sequence. Its slot then becomes a tombstone.` : `The key is found in the chain of its bucket, and its node is unlinked.`,
    facts: [{ label: 'Key', value: key }, { label: 'Entries n', value: run.table.count }],
  });
  const erased = technique.open ? eraseOpen(run, key) : eraseChained(run, key);
  run.output = `erase(${key}): ${erased ? 'deleted' : 'not found'}`;
  run.printTable();
  run.step({
    line: 'report',
    relatedLines: erased ? [] : ['del.absent'],
    phase: 'complete',
    ...(!erased && { outcome: 'not-found' }),
    title: erased ? 'Deletion completed' : 'Key not found',
    summary: erased ? `${key} deleted` : 'nothing deleted',
    explanation: erased
      ? `Key ${key} is no longer in the table. ${technique.open ? 'All other entries stay in their slots and can still be found.' : 'All other nodes stay linked.'}`
      : `Key ${key} is not in the table, so nothing changed.`,
    facts: [{ label: 'Result', value: erased ? 'deleted' : 'not found' }, { label: 'Comparisons', value: run.counters.comparisons }, { label: 'Load factor n / m', value: run.load() }],
  });
  return run.finish();
}

export const deleteCode = (technique, lang, setup, key) => buildProgram(technique, lang, setup, {
  members: ['erase'],
  main: lang === 'cpp'
    ? [[`cout << "erase(${key}): " << (table.erase(${key}) ? "deleted" : "not found") << endl;`, 'report'], ['table.print();', 'report']]
    : [[`print("erase(${key}):", "deleted" if table.erase(${key}) else "not found")`, 'report'], ['table.print()', 'report']],
});
