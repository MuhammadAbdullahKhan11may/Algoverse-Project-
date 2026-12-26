/*
 * Sequential search of a circular list: compare each node with the target, starting at
 * head and following next, until a match or until the walk is back at head (one full
 * round). A ring has no null, so without the "back at head" test a missing target would
 * make the loop run for ever. Duplicates resolve to the first position from head.
 */
import { Run, condition } from '../../execution/Run.js';
import { buildProgram, withComment } from '../../code/program.js';
import { describe } from '../../structures/LinkedList.js';

const view = (run) => ({
  pointers: ['head', 'cur'],
  positions: true,
  vars: [
    { label: 'target', value: run.target },
    { label: 'cur', value: run.v.cur === undefined ? '—' : describe(run.v.cur) },
    { label: 'position', value: run.v.cur === undefined ? '—' : run.pos },
    { label: 'comparisons', value: run.counters.comparisons ?? 0 },
  ],
  focus: run.v.cur ? [run.v.cur.id] : [],
});

export function circularSearchStates(type, values, { target }) {
  const run = new Run(values, { operation: 'searching', variant: 'sequential', target, codeCaption: `Sequential circular search for ${target}` }, view, type);
  const n = values.length;
  run.target = target;
  run.counters.comparisons = 0;
  const watch = (cond) => [
    run.ptr('cur'),
    { label: 'position', value: run.v.cur === undefined ? '—' : run.pos },
    { label: 'condition', value: cond ? `${cond.text} → ${cond.result}` : '—', tone: cond?.tone, wide: true },
  ];

  run.step({
    line: 'build',
    title: `Search for ${target}`,
    summary: 'Ready',
    explanation: n
      ? `Sequential search starts at head and compares each node's data with ${target}, following next pointers. The list is a ring, so there is no null to stop at: if the walk comes back to head, every node has been compared once and ${target} is not in the list.`
      : `The list is empty (head is null), so ${target} cannot be in it. The search checks this first and stops at once.`,
    watch: watch(null),
    facts: [{ label: 'Target', value: target }, { label: 'Nodes', value: n }],
  });

  const empty = run.v.head === null;
  const isEmpty = condition('head == null', empty);
  run.step({
    line: 'checkEmpty',
    title: 'Is the list empty?',
    summary: `head == null → ${empty}`,
    explanation: empty
      ? 'head is null: there are no nodes to compare.'
      : 'head is not null, so the ring has at least one node to compare.',
    watch: watch(isEmpty),
    facts: [{ label: 'Condition', value: `${isEmpty.text} is ${empty}`, tone: isEmpty.tone }],
  });

  let found = -1;
  if (empty) {
    run.step({
      line: 'emptyReturn',
      title: 'Nothing to search',
      summary: 'return -1',
      explanation: 'The list is empty, so the function returns -1 without comparing anything.',
      watch: watch(isEmpty),
      facts: [{ label: 'Returned', value: -1 }],
    });
  } else {
    run.v.cur = run.v.head;
    run.pos = 0;
    run.step({
      line: 'init',
      title: 'Start at head',
      summary: 'cur = head, position = 0',
      explanation: `cur = head and position = 0: the search begins with the first node (${run.v.cur.data}). position counts how many nodes have been passed; head stays where it is, because the walk must recognise it when it comes round again.`,
      watch: watch(null),
      facts: [{ label: 'cur', value: describe(run.v.cur) }, { label: 'position', value: 0 }],
    });

    for (;;) {
      const node = run.v.cur;
      run.count('comparisons');
      const equal = node.data === target;
      const cond = condition(`${node.data} == ${target}`, equal);
      run.status[node.id] = equal ? 'match' : 'compared';
      run.step({
        line: 'compare',
        title: `Compare position ${run.pos}`,
        summary: `${node.data} ${equal ? '==' : '!='} ${target}${equal ? ' → found' : ''}`,
        explanation: equal
          ? `cur.data is ${node.data}, which equals the target ${target}: this is the first node from head holding ${target}.`
          : `cur.data is ${node.data}, which is not ${target}, so the search must keep going.`,
        banner: {
          kind: 'compare', op: equal ? '==' : '≠', tone: equal ? 'match' : 'info',
          left: { label: 'cur.data', value: node.data }, right: { label: 'target', value: target },
          verdict: equal ? 'match' : 'no match',
        },
        watch: watch(cond),
        facts: [{ label: 'Position', value: run.pos }, { label: 'Comparison', value: `${cond.text} is ${equal}`, tone: cond.tone }],
      });
      if (equal) {
        found = run.pos;
        run.step({
          line: 'found',
          title: `Found at position ${run.pos}`,
          summary: `return ${run.pos}`,
          explanation: `The function returns position ${run.pos} immediately; the rest of the ring is never examined${values.slice(run.pos + 1).includes(target) ? `, even though another ${target} appears later` : ''}.`,
          watch: watch(cond),
          facts: [{ label: 'Returned', value: run.pos, tone: 'is-true' }],
        });
        break;
      }
      const nextNode = node.next;
      run.v.cur = nextNode;
      run.pos += 1;
      const back = nextNode === run.v.head;
      const loop = condition('cur != head', !back);
      run.step({
        line: 'advance',
        relatedLines: ['loop'],
        title: back ? 'Back at head' : 'Follow next',
        summary: `cur = cur.next → ${nextNode.data}${back ? ' (head)' : ''}`,
        explanation: back
          ? `cur = cur.next: ${node.data} is the last node and its next leads back to head (${nextNode.data}). cur == head, so the walk has been all the way round.`
          : `cur = cur.next and position++: cur moves to ${nextNode.data} at position ${run.pos}. cur != head, so the loop goes round again.`,
        links: { [node.id]: 'followed' },
        watch: watch(loop),
        facts: [{ label: 'cur now', value: nextNode.data }, { label: 'position', value: run.pos }, { label: 'Loop condition', value: `${loop.text} is ${loop.result}`, tone: loop.tone }],
      });
      if (back) break;
    }

    if (found < 0) {
      const end = condition('cur != head', false);
      run.step({
        line: 'notFound',
        relatedLines: ['loop'],
        title: 'Back at head: not found',
        summary: 'return -1',
        explanation: `cur is back at head: all ${n} node${n === 1 ? ' was' : 's were'} compared once and none holds ${target}. The function returns -1.`,
        watch: watch(end),
        facts: [{ label: 'Loop condition', value: `${end.text} is false`, tone: 'is-false' }, { label: 'Returned', value: -1 }],
      });
    }
  }

  run.output = found >= 0 ? `Found ${target} at position ${found}` : `${target} is not in the list`;
  run.step({
    line: found >= 0 ? 'reportFound' : 'reportMissing',
    relatedLines: ['report'],
    phase: 'complete',
    title: found >= 0 ? 'Search successful' : 'Search unsuccessful',
    summary: found >= 0 ? `Found at position ${found}` : 'Not found',
    outcome: found >= 0 ? 'found' : 'not-found',
    explanation: found >= 0
      ? `${target} was found at position ${found} after ${run.counters.comparisons} comparison${run.counters.comparisons === 1 ? '' : 's'}.`
      : `${target} is not in the list. ${n ? `All ${n} node${n === 1 ? ' was' : 's were'} compared, one full round of the ring.` : 'The list is empty.'}`,
    watch: watch(null),
    facts: [{ label: 'Result', value: found >= 0 ? `position ${found}` : '-1 (not found)' }, { label: 'Comparisons', value: run.counters.comparisons }],
    result: { found, values: run.list.values(run.v.head) },
  });
  return run.finish();
}

export function circularSearchCode(type, lang, values, { target }) {
  return buildProgram(lang, type, values, {
    functions(add) {
      if (lang === 'cpp') {
        add('// Returns the position of the first node holding target, or -1 after one full round');
        add('int search(Node* head, int target) {');
        add(withComment(lang, '    if (head == nullptr) {', 'empty list: nothing to compare'), 'checkEmpty');
        add('        return -1;', 'emptyReturn');
        add('    }');
        add('    Node* cur = head;', 'init');
        add('    int position = 0;', 'init');
        add('    do {');
        add(withComment(lang, '        if (cur->data == target) {', 'compare this node'), 'compare');
        add(withComment(lang, '            return position;', 'first match: stop here'), 'found');
        add('        }');
        add(withComment(lang, '        cur = cur->next;', 'move to the next node'), 'advance');
        add('        position++;', 'advance');
        add(withComment(lang, '    } while (cur != head);', 'stop after one full round'), 'loop');
        add(withComment(lang, '    return -1;', 'back at head: not found'), 'notFound');
        add('}');
      } else {
        add('def search(head, target):');
        add('    """Returns the position of the first node holding target, or -1 after one full round."""');
        add(withComment(lang, '    if head is None:', 'empty list: nothing to compare'), 'checkEmpty');
        add('        return -1', 'emptyReturn');
        add('    cur = head', 'init');
        add('    position = 0', 'init');
        add(withComment(lang, '    while True:', 'the body runs before the test (a do-while loop)'));
        add(withComment(lang, '        if cur.data == target:', 'compare this node'), 'compare');
        add(withComment(lang, '            return position', 'first match: stop here'), 'found');
        add(withComment(lang, '        cur = cur.next', 'move to the next node'), 'advance');
        add('        position += 1', 'advance');
        add(withComment(lang, '        if cur is head:', 'stop after one full round'), 'loop');
        add('            break', 'loop');
        add(withComment(lang, '    return -1', 'back at head: not found'), 'notFound');
      }
    },
    main(add, ind) {
      if (lang === 'cpp') {
        add(`${ind}int target = ${target};`);
        add(`${ind}int position = search(head, target);`, 'call');
        add(`${ind}if (position != -1) {`, 'report');
        add(`${ind}    cout << "Found " << target << " at position " << position << endl;`, 'reportFound');
        add(`${ind}} else {`);
        add(`${ind}    cout << target << " is not in the list" << endl;`, 'reportMissing');
        add(`${ind}}`);
      } else {
        add(`target = ${target}`);
        add('position = search(head, target)', 'call');
        add('if position != -1:', 'report');
        add('    print(f"Found {target} at position {position}")', 'reportFound');
        add('else:');
        add('    print(f"{target} is not in the list")', 'reportMissing');
      }
    },
  });
}
