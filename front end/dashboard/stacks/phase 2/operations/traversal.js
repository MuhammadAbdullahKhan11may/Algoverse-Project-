/* Traversal: follow next from top until it is null. Nothing is removed and no pointer in the stack changes. */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { LinkedRun, nodeText, plural, topText, watchCondition } from './LinkedRun.js';
import { buildLinkedProgram } from './linkedProgram.js';

export function traversalStates(values) {
  let current;
  let visited = 0;
  const data = () => (current ? current.data.value : '—');
  const run = new LinkedRun(values, { operation: 'traversal', variant: 'topDown', codeCaption: 'Traversal, top to bottom' }, (r, f) => ({
    vars: [{ label: 'top', value: topText(r.main) }, { label: 'current', value: nodeText(current) }, { label: 'data', value: data() }, { label: 'visited', value: visited }],
    watch: [{ label: 'current', value: nodeText(current) }, { label: 'current->data', value: data() }, { label: 'current->next', value: current ? nodeText(current.next) : '—' }, watchCondition(f.cond)],
  }));
  const n = values.length;
  const point = (node) => { current = node; run.pointers = { current: node }; };

  run.step({
    line: 'build',
    title: 'Traverse from top to bottom',
    summary: 'Ready',
    explanation: n
      ? `The stack holds ${plural(n, 'node')}. TOP points to the last value pushed (${values[n - 1]}), so it is read first: Last In, First Out.`
      : 'The stack is empty (top is null), so there is nothing to read.',
    facts: [{ label: 'top', value: topText(run.main) }, { label: 'Nodes', value: n }],
  });

  point(run.main.top);
  run.step({
    line: 'init',
    title: 'Start at TOP',
    summary: `current = top ${n ? nodeText(current) : '= null'}`,
    explanation: n
      ? `current is a second pointer to the top node (${current.data.value}). Moving current leaves top where it is.`
      : 'current = top = null: there is no node to visit.',
    facts: [{ label: 'current', value: nodeText(current) }],
  });

  while (current !== null) {
    const el = current.data;
    const cond = condition('current != null', true);
    visited += 1;
    run.count('visited');
    run.output += `${el.value} `;
    run.status[el.id] = 'current';
    run.step({
      line: 'visit',
      relatedLines: ['loop'],
      cond,
      title: `Read ${el.value}`,
      summary: `current->data = ${el.value}`,
      explanation: `current points to a node, so the loop runs and prints ${el.value}${current === run.main.top ? ', the top node' : ''}${current.next === null ? `${current === run.main.top ? ' and' : ','} the bottom node: its next is null` : ''}.`,
      facts: [{ label: 'Node', value: `${visited} of ${n}` }, { label: 'Value', value: el.value }, { label: 'Loop condition', value: `${cond.text} is true`, tone: cond.tone }],
    });
    run.status[el.id] = 'visited';
    point(current.next);
    run.step({
      line: 'move',
      title: 'Follow the link',
      summary: current ? `current = current->next → ${current.data.value}` : 'current = current->next = null',
      explanation: current
        ? `The next pointer of ${el.value} leads to ${current.data.value}, which was pushed just before it.`
        : `The next pointer of ${el.value} is null. It was the bottom node, so no node is left.`,
      facts: [{ label: 'current', value: nodeText(current) }],
    });
  }

  const cond = condition('current != null', false);
  run.step({
    line: 'done',
    relatedLines: ['loop'],
    cond,
    phase: 'complete',
    title: 'Traversal complete',
    summary: `${plural(n, 'node')} read`,
    explanation: `current is null, so the loop ends. ${n ? `All ${plural(n, 'node')} were read from top to bottom, the reverse of the order they were pushed.` : 'Nothing was printed.'} The stack is unchanged.`,
    facts: [{ label: 'Nodes read', value: n }, { label: 'Loop condition', value: `${cond.text} is false`, tone: cond.tone }],
    result: { values: run.topToBottom().reverse() },
  });
  return run.finish();
}

const TRAVERSE = {
  cpp: [
    ['    // Reads every node from top to bottom without removing any'],
    ['    void traverse() const {'],
    ['        Node* current = top;', 'init'],
    ['        while (current != nullptr) {', 'loop'],
    ['            cout << current->data << " ";', 'visit'],
    ['            current = current->next;  // one node down', 'move'],
    ['        }'],
    ['        cout << endl;', 'done'],
    ['    }'],
  ],
  python: [
    ['    # Reads every node from top to bottom without removing any'],
    ['    def traverse(self):'],
    ['        current = self.top', 'init'],
    ['        while current is not None:', 'loop'],
    ['            print(current.data, end=" ")', 'visit'],
    ['            current = current.next  # one node down', 'move'],
    ['        print()', 'done'],
  ],
};

export const traversalCode = (lang, values) => buildLinkedProgram(lang, {
  values, extra: TRAVERSE,
  code: { cpp: { main: [['s.traverse();', 'call']] }, python: { main: [['s.traverse()', 'call']] } },
});
