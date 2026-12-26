/*
 * Sequential search: walk from head comparing each node's data with the target and
 * stop at the first match. Duplicates therefore resolve to the earliest position.
 * The walk (next link, end condition) comes from the list-type adapter.
 */
import { Run, condition } from '../execution/Run.js';
import { buildProgram, withComment } from '../code/program.js';
import { describe } from '../structures/LinkedList.js';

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

export function searchStates(type, values, { target }) {
  const run = new Run(values, { operation: 'searching', variant: 'sequential', target, codeCaption: `Sequential search for ${target}` }, view, type);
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
      ? `Sequential search starts at head and compares each node's data with ${target}, following next pointers. A linked list cannot jump to the middle, so even a sorted list is searched one node at a time. The first match ends the search.`
      : `The list is empty (head is null), so ${target} cannot be in it. The search will stop at once.`,
    watch: watch(null),
    facts: [{ label: 'Target', value: target }, { label: 'Nodes', value: n }],
  });

  run.v.cur = run.v.head;
  run.pos = 0;
  run.step({
    line: 'init',
    title: 'Start at head',
    summary: `cur = head, position = 0`,
    explanation: run.v.cur
      ? `cur = head and position = 0: the search begins with the first node (${run.v.cur.data}). position counts how many nodes have been passed.`
      : 'cur = head: head is null, so cur is null and there is nothing to compare.',
    watch: watch(null),
    facts: [{ label: 'cur', value: describe(run.v.cur) }, { label: 'position', value: 0 }],
  });

  let found = -1;
  while (run.v.cur !== null) {
    const node = run.v.cur;
    run.count('comparisons');
    const equal = node.data === target;
    const cond = condition(`${node.data} == ${target}`, equal);
    run.status[node.id] = equal ? 'match' : 'compared';
    run.step({
      line: 'compare',
      relatedLines: ['loop'],
      title: `Compare position ${run.pos}`,
      summary: `${node.data} ${equal ? '==' : '!='} ${target}${equal ? ' → found' : ''}`,
      explanation: equal
        ? `cur is not null, so the loop runs. cur.data is ${node.data}, which equals the target ${target}: this is the first node holding ${target}.`
        : `cur is not null, so the loop runs. cur.data is ${node.data}, which is not ${target}, so the search must keep going.`,
      banner: {
        kind: 'compare', op: equal ? '==' : '≠', tone: equal ? 'match' : 'info',
        left: { label: 'cur.data', value: node.data }, right: { label: 'target', value: target },
        verdict: equal ? 'match' : 'no match',
      },
      watch: watch(cond),
      facts: [
        { label: 'Position', value: run.pos },
        { label: 'Comparison', value: `${cond.text} is ${equal}`, tone: cond.tone },
      ],
    });
    if (equal) {
      found = run.pos;
      run.step({
        line: 'found',
        title: `Found at position ${run.pos}`,
        summary: `return ${run.pos}`,
        explanation: `The function returns position ${run.pos} immediately; the nodes after it are never examined${values.slice(run.pos + 1).includes(target) ? `, even though another ${target} appears later` : ''}.`,
        watch: watch(cond),
        facts: [{ label: 'Returned', value: run.pos, tone: 'is-true' }],
      });
      break;
    }
    const nextNode = type.walk.next(node);
    run.v.cur = nextNode;
    run.pos += 1;
    run.step({
      line: 'advance',
      title: nextNode ? 'Follow next' : 'Follow next to null',
      summary: `cur = cur.next → ${describe(nextNode)}`,
      explanation: nextNode
        ? `cur = cur.next and position++: cur moves to the node holding ${nextNode.data} at position ${run.pos}.`
        : `cur = cur.next: ${node.data} was the last node, so cur becomes null and position becomes ${run.pos}.`,
      links: { [node.id]: 'followed' },
      watch: watch(null),
      facts: [{ label: 'cur now', value: describe(nextNode) }, { label: 'position', value: run.pos }],
    });
  }

  if (found < 0) {
    const end = condition('cur != null', false);
    run.step({
      line: 'notFound',
      relatedLines: ['loop'],
      title: 'Reached null',
      summary: 'return -1',
      explanation: n
        ? `cur is null: every one of the ${n} nodes was compared and none holds ${target}. The function returns -1.`
        : 'cur is null at once, so the loop never runs and the function returns -1.',
      watch: watch(end),
      facts: [{ label: 'Loop condition', value: `${end.text} is false`, tone: 'is-false' }, { label: 'Returned', value: -1 }],
    });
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
      : `${target} is not in the list. All ${n} node${n === 1 ? '' : 's'} were compared.`,
    watch: watch(null),
    facts: [{ label: 'Result', value: found >= 0 ? `position ${found}` : '-1 (not found)' }, { label: 'Comparisons', value: run.counters.comparisons }],
    result: { found, values: run.list.values(run.v.head) },
  });
  return run.finish();
}

export function searchCode(type, lang, values, { target }) {
  const cond = type.walk.cond(lang, 'cur');
  const advance = type.walk.advance(lang, 'cur');
  return buildProgram(lang, type, values, {
    functions(add) {
      if (lang === 'cpp') {
        add('// Returns the position of the first node holding target, or -1');
        add('int search(Node* head, int target) {');
        add('    Node* cur = head;', 'init');
        add('    int position = 0;', 'init');
        add(`    while (${cond}) {`, 'loop');
        add(withComment(lang, '        if (cur->data == target) {', 'compare this node'), 'compare');
        add(withComment(lang, '            return position;', 'first match: stop here'), 'found');
        add('        }');
        add(withComment(lang, `        ${advance}`, 'move to the next node'), 'advance');
        add('        position++;', 'advance');
        add('    }');
        add(withComment(lang, '    return -1;', 'reached null: not found'), 'notFound');
        add('}');
      } else {
        add('def search(head, target):');
        add('    """Returns the position of the first node holding target, or -1."""');
        add('    cur = head', 'init');
        add('    position = 0', 'init');
        add(`    while ${cond}:`, 'loop');
        add(withComment(lang, '        if cur.data == target:', 'compare this node'), 'compare');
        add(withComment(lang, '            return position', 'first match: stop here'), 'found');
        add(withComment(lang, `        ${advance}`, 'move to the next node'), 'advance');
        add('        position += 1', 'advance');
        add(withComment(lang, '    return -1', 'reached None: not found'), 'notFound');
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
