/* Traversal in index order. A chain is read from its head; open addressing reads every slot, whatever its state. */
import { HashRun, condition, plural, show } from '../execution/HashRun.js';
import { buildProgram } from '../execution/program.js';
import { DELETED, OCCUPIED } from '../structures/hashTables.js';

export function traversalStates(technique, setup) {
  const run = new HashRun(technique, setup, { operation: 'traversal', variant: 'indexOrder', codeCaption: 'Traversal by index' });
  const { table } = run;
  const m = setup.capacity;
  const place = technique.open ? 'slot' : 'bucket';
  run.v = { index: null, ...(!technique.open && { cur: null }) };
  run.counters.visited = 0;

  run.step({
    line: 'build',
    title: 'Traverse the table',
    summary: 'Ready',
    explanation: `The ${m} ${place}s are visited from index 0 to ${m - 1}. ${technique.open ? 'Empty and deleted slots must be looked at too, because only the slot itself knows its state.' : 'In every bucket the chain is followed from its head to its end.'} The hash function is not needed, and the order is neither sorted nor the order of insertion.`,
    facts: [{ label: 'Entries n', value: table.count }, { label: 'Capacity m', value: m }],
  });
  run.output = 'Traversal:';

  const visit = (entry, index, where, more) => {
    run.count('visited');
    run.output += ` ${show(entry)}`;
    run.step({
      line: 'trav.visit',
      ...more,
      title: `Visit ${show(entry)}`,
      summary: `print ${show(entry)}`,
      explanation: `${where} holds key ${entry.key} with value ${entry.value}. It is entry number ${run.counters.visited} of the traversal.`,
      status: { [entry.id]: 'current' },
      facts: [{ label: technique.open ? 'Slot' : 'Bucket', value: index }, { label: 'Key', value: entry.key }, { label: 'Value', value: entry.value }],
    });
    run.status[entry.id] = 'visited';
  };

  for (let index = 0; index < m; index += 1) {
    run.at = index;
    run.v.index = index;
    if (technique.open) {
      const slot = table.slots[index];
      const cond = condition(`table[${index}] is occupied`, slot.state === OCCUPIED);
      if (cond.result) visit(slot, index, `Slot ${index}`, { relatedLines: ['trav.loop', 'trav.check'], cond });
      else {
        run.step({
          line: 'trav.check',
          relatedLines: ['trav.loop'],
          cond,
          title: `Slot ${index} is ${slot.state}`,
          summary: `skip slot ${index}`,
          explanation: slot.state === DELETED ? `Slot ${index} is a tombstone: its entry was deleted, so there is nothing to print.` : `Slot ${index} was never used, so there is nothing to print. The next slot can still be occupied.`,
          facts: [{ label: 'Slot', value: index }, { label: 'State', value: slot.state }],
        });
      }
    } else {
      const chain = table.chain(index);
      run.v.cur = chain[0]?.key ?? 'null';
      run.step({
        line: 'trav.loop',
        relatedLines: ['trav.chain'],
        cond: condition(`${index} < ${m}`, true),
        title: `Open bucket ${index}`,
        summary: chain.length ? `chain of ${chain.length}` : `bucket ${index} is empty`,
        explanation: chain.length ? `Bucket ${index} points to a chain of ${plural(chain.length, 'node')}. The traversal follows it from the head.` : `Bucket ${index} is null: no key has this index, so the loop goes on with the next bucket.`,
        facts: [{ label: 'Bucket', value: index }, { label: 'Nodes', value: chain.length }],
      });
      chain.forEach((node, k) => {
        run.v.cur = node.key;
        visit(node, index, k ? `Node ${k + 1} of bucket ${index}` : `The head of bucket ${index}`, { relatedLines: ['trav.chain'], cond: condition('cur is a node', true) });
      });
      if (chain.length) run.v.cur = 'null';
    }
    run.marks[index] = 'visited';
  }

  run.at = null;
  run.v.index = m;
  if (!table.count) run.output += ' (empty)';
  run.step({
    line: 'trav.end',
    relatedLines: ['trav.loop'],
    cond: condition(`${m} < ${m}`, false),
    phase: 'complete',
    title: 'Traversal completed',
    summary: `${plural(table.count, 'entry', 'entries')} visited`,
    explanation: `All ${m} ${place}s were looked at and ${plural(table.count, 'entry was', 'entries were')} printed. The table did not change.`,
    facts: [{ label: 'Entries visited', value: table.count }, { label: `${technique.open ? 'Slots' : 'Buckets'} looked at`, value: m }],
  });
  return run.finish();
}

const MAIN = { cpp: [['table.traverse();', 'trav.call']], python: [['table.traverse()', 'trav.call']] };
export const traversalCode = (technique, lang, setup) => buildProgram(technique, lang, setup, { members: ['traverse'], main: MAIN[lang] });
