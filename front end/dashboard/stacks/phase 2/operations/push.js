/* PUSH: allocate a node, fill in its value, link it to the old top, move top. No other node is touched. */
import { LinkedRun, nodeText, plural, topText } from './LinkedRun.js';
import { buildLinkedProgram } from './linkedProgram.js';

export function pushStates(values, { value }) {
  let node;
  const n = values.length;
  const run = new LinkedRun(values, { operation: 'insertion', variant: 'push', value, hand: 1, rows: n + 1, codeCaption: `PUSH ${value}` }, (r) => ({
    vars: [{ label: 'value', value }, { label: 'top', value: topText(r.main) }, { label: 'node', value: nodeText(node) }, { label: 'node->next', value: !node ? '—' : node.next === undefined ? 'not set' : nodeText(node.next) }],
    watch: [{ label: 'value', value }, { label: 'node->data', value: node ? node.data?.value ?? 'not set' : '—' }, { label: 'node->next', value: !node ? '—' : node.next === undefined ? 'not set' : nodeText(node.next) }, { label: 'top', value: topText(r.main) }],
  }));
  const s = run.main;
  const oldTop = s.top;
  const oldText = oldTop ? String(oldTop.data.value) : 'null';

  run.step({
    line: 'build',
    title: `PUSH ${value}`,
    summary: 'Ready',
    explanation: `The stack holds ${plural(n, 'node')} (top ${oldTop ? `points to ${oldText}` : 'is null'}). PUSH adds a value in one place only: before the head of the list, which is the top.`,
    facts: [{ label: 'Value', value }, { label: 'top', value: topText(s) }],
  });

  run.held.value = { id: 'arg', value };
  run.status.arg = 'new';
  run.step({
    line: 'call',
    title: `Call push(${value})`,
    summary: `s.push(${value})`,
    explanation: `push receives ${value}. There is no fullness check: a linked stack has no fixed capacity.`,
    facts: [{ label: 'value', value }],
  });

  node = s.heap.allocate();
  run.loose = node;
  run.pointers = { node };
  run.status.new = 'new';
  run.step({
    line: 'pushAlloc',
    title: 'Allocate a node',
    summary: 'node = new Node',
    explanation: 'A new node is created in dynamic memory. Its data and next are not set yet, and the stack does not know about it. If no memory were left, this line would raise an error before anything had changed.',
    facts: [{ label: 'New nodes', value: 1 }, { label: 'Push', value: 'in progress' }],
  });

  node.data = { id: 'new', value };
  run.step({
    line: 'pushData',
    title: `Store ${value} in the node`,
    summary: `node->data = ${value}`,
    explanation: `The node now holds ${value}. Its next pointer still has to be set.`,
    facts: [{ label: 'node->data', value }, { label: 'Push', value: 'in progress' }],
  });

  node.next = s.top;
  run.step({
    line: 'pushLink',
    title: oldTop ? `Link the node to ${oldText}` : 'Set next to null',
    summary: `node->next = top${oldTop ? ` → ${oldText}` : ' = null'}`,
    explanation: oldTop
      ? `The new node points to ${oldText}, the current top. This must happen before top moves; otherwise the address of the old nodes would be lost.`
      : 'top is null, so next becomes null: the new node will also be the bottom.',
    facts: [{ label: 'node->next', value: nodeText(node.next) }, { label: 'Push', value: 'in progress' }],
  });

  s.top = node;
  run.loose = null;
  run.count('pushes');
  run.status.new = 'inserted';
  run.step({
    line: 'pushTop',
    title: `Move TOP to ${value}`,
    summary: `top = node → ${value}`,
    explanation: `top now points to the new node, so ${value} is on the stack. ${oldTop ? `Two links were written; no existing node was moved or changed.` : 'It is both the top and the bottom.'}`,
    facts: [{ label: 'top', value: `${oldText} → ${value}` }, { label: 'Nodes', value: n + 1 }],
  });

  delete run.held.value;
  run.pointers = {};
  node = undefined;
  run.output = `Pushed ${value}\n${run.printed()}`;
  run.step({
    line: 'print',
    relatedLines: ['report'],
    phase: 'complete',
    title: 'PUSH complete',
    summary: `${value} is on top`,
    explanation: `${value} is on top, so it will be the first to leave: Last In, First Out. It took the same four statements it would take on a stack of any size.`,
    facts: [{ label: 'Pushed', value }, { label: 'top', value: topText(s) }, { label: 'Nodes', value: n + 1 }],
    result: { values: run.topToBottom().reverse() },
  });
  return run.finish();
}

export const pushCode = (lang, values, { value }) => buildLinkedProgram(lang, {
  values,
  code: {
    cpp: {
      main: [
        [`int value = ${value};`],
        ['try {'],
        ['    s.push(value);', 'call'],
        ['    cout << "Pushed " << value << endl;', 'report'],
        ['} catch (const bad_alloc&) {'],
        ['    cout << "Out of memory: cannot push " << value << endl;', 'caught'],
        ['}'],
        ['s.print();', 'print'],
      ],
    },
    python: {
      main: [
        [`value = ${value}`],
        ['try:'],
        ['    s.push(value)', 'call'],
        ['    print("Pushed", value)', 'report'],
        ['except MemoryError:'],
        ['    print("Out of memory: cannot push", value)', 'caught'],
        ['s.print()', 'print'],
      ],
    },
  },
});
