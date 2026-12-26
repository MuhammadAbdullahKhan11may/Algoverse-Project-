/*
 * Linear search that respects the stack: only the top can be read, so the nodes above the
 * target are popped onto an auxiliary stack and pushed back afterwards in reverse order.
 * Every move frees one node and creates one, so the number of nodes never grows.
 */
import { condition } from '../../../linklist/shared/execution/Run.js';
import { peekText } from '../../phase 1/operations/StackRun.js';
import { LinkedRun, plural, topText, watchCondition } from './LinkedRun.js';
import { buildLinkedProgram } from './linkedProgram.js';

export function searchStates(values, { target }) {
  let distance = null;
  let found = null;
  const run = new LinkedRun(values, { operation: 'searching', variant: 'linear', target, codeCaption: `Linear search for ${target}` }, (r, f) => ({
    vars: [{ label: 'target', value: target }, { label: 'top', value: topText(r.main) }, { label: 'aux top', value: topText(r.aux) }, { label: 'distance', value: distance ?? '—' }, { label: 'found', value: found ?? '—' }],
    watch: [{ label: 's.peek()', value: peekText(r.main) }, { label: 'distance', value: distance ?? '—' }, { label: 'found', value: found ?? '—' }, watchCondition(f.cond)],
  }));
  const n = values.length;
  const tops = () => [{ label: 'top of s', value: topText(run.main) }, { label: 'top of aux', value: topText(run.aux) }];

  run.step({
    line: 'build',
    title: `Search for ${target}`,
    summary: 'Ready',
    explanation: n
      ? 'A stack only gives access to its top node. To look deeper, the search pops values onto an auxiliary stack, then pushes them back so the original stack is restored.'
      : `The stack is empty, so ${target} cannot be in it.`,
    facts: [{ label: 'Target', value: target }, { label: 'Nodes', value: n }],
  });

  run.createAux();
  distance = 0;
  found = -1;
  run.step({
    line: 'init',
    title: 'Create the auxiliary stack',
    summary: 'aux is empty, distance = 0',
    explanation: 'aux is a second linked stack for the values popped on the way down. distance counts how far below the original top the search is; found = -1 means "not found yet".',
    facts: [{ label: 'distance', value: 0 }, { label: 'found', value: -1 }],
  });

  while (!run.main.isEmpty()) {
    const el = run.main.peek();
    const equal = el.value === target;
    const cond = condition(`${el.value} == ${target}`, equal);
    run.count('comparisons');
    run.status[el.id] = equal ? 'match' : 'comparing';
    run.step({
      line: 'compare',
      relatedLines: ['loop'],
      cond,
      title: `Compare the top (${el.value})`,
      summary: `${el.value} ${equal ? '==' : '!='} ${target}${equal ? ' → found' : ''}`,
      explanation: equal
        ? `The top node holds ${el.value}, which equals the target. This is the ${target} closest to the original top.`
        : `The top node holds ${el.value}, not ${target}. The node below can only be read after this one is popped.`,
      banner: {
        kind: 'compare', op: equal ? '==' : '≠', tone: equal ? 'match' : 'info',
        left: { label: 's.peek()', value: el.value }, right: { label: 'target', value: target }, verdict: equal ? 'match' : 'no match',
      },
      facts: [{ label: 'Distance from the top', value: distance }, { label: 'Comparison', value: `${cond.text} is ${equal}`, tone: cond.tone }],
    });
    if (equal) {
      found = distance;
      run.step({
        line: 'found',
        cond,
        title: `Found at distance ${found}`,
        summary: `found = ${found}, stop`,
        explanation: `found = ${found} and break: the nodes below are never examined.${run.aux.isEmpty() ? ' Nothing was popped, so there is nothing to restore.' : ` ${plural(run.aux.size(), 'value')} must go back from aux first.`}`,
        facts: [{ label: 'found', value: found, tone: 'is-true' }],
      });
      break;
    }
    run.move(run.main, run.aux);
    run.status[el.id] = 'compared';
    distance += 1;
    run.step({
      line: 'move',
      title: `Move ${el.value} to aux`,
      summary: `aux.push(s.pop()) → ${el.value}`,
      explanation: `pop frees the node that held ${el.value}, and push creates one for it on aux. ${run.main.isEmpty() ? 's is now empty.' : `The new top of s is ${run.main.peek().value}.`} distance becomes ${distance}.`,
      status: { [el.id]: 'moving' },
      facts: tops(),
    });
  }

  if (found < 0) {
    const cond = condition('!s.isEmpty()', false);
    run.step({
      line: 'loop',
      cond,
      title: 'The stack is empty',
      summary: 'Loop ends, found = -1',
      explanation: n
        ? `s is empty: all ${plural(n, 'value')} were compared and none is ${target}. They are all on aux and must go back.`
        : 's is empty from the start, so nothing is compared.',
      facts: [{ label: 'Loop condition', value: `${cond.text} is false`, tone: cond.tone }],
    });
  }

  while (!run.aux.isEmpty()) {
    const el = run.move(run.aux, run.main);
    run.step({
      line: 'restore',
      relatedLines: ['restoreLoop'],
      title: `Put ${el.value} back`,
      summary: `s.push(aux.pop()) → ${el.value}`,
      explanation: `${el.value} returns to the top of s, above the same value as before. ${run.aux.isEmpty() ? 'aux is empty: the original stack is restored.' : `${run.aux.size()} left on aux.`}`,
      status: { [el.id]: 'moving' },
      facts: tops(),
    });
  }

  const report = found >= 0 ? `Found ${target} at distance ${found} from the top` : `${target} is not in the stack`;
  run.output = `${report}\n${run.printed()}`;
  run.step({
    line: 'print',
    relatedLines: ['report', found >= 0 ? 'reportFound' : 'reportMissing'],
    phase: 'complete',
    title: found >= 0 ? 'Value found' : 'Value not found',
    summary: found >= 0 ? `Distance ${found} from the top` : 'Not in the stack',
    outcome: found >= 0 ? 'found' : 'not-found',
    explanation: `${report}, after ${plural(run.counters.comparisons, 'comparison')}. The stack has the same values in the same order as before, and every temporary node was freed.`,
    facts: [
      { label: 'Result', value: found >= 0 ? `distance ${found}` : '-1 (not found)' },
      { label: 'Comparisons', value: run.counters.comparisons },
    ],
    result: { found, values: run.topToBottom().reverse() },
  });
  return run.finish();
}

export const searchCode = (lang, values, { target }) => buildLinkedProgram(lang, {
  values,
  code: {
    cpp: {
      functions: [
        ['// Distance of target from the top (0 = top), or -1. Leaves the stack unchanged.'],
        ['int linearSearch(LinkedStack& s, int target) {'],
        ['    LinkedStack aux;  // temporary storage', 'init'],
        ['    int distance = 0;', 'init'],
        ['    int found = -1;', 'init'],
        ['    while (!s.isEmpty()) {', 'loop'],
        ['        if (s.peek() == target) {', 'compare'],
        ['            found = distance;', 'found'],
        ['            break;', 'found'],
        ['        }'],
        ['        aux.push(s.pop());  // uncover the next value', 'move'],
        ['        distance++;', 'move'],
        ['    }'],
        ['    while (!aux.isEmpty()) {', 'restoreLoop'],
        ['        s.push(aux.pop());  // put everything back', 'restore'],
        ['    }'],
        ['    return found;', 'return'],
        ['}'],
      ],
      main: [
        [`int target = ${target};`],
        ['int distance = linearSearch(s, target);', 'call'],
        ['if (distance != -1) {', 'report'],
        ['    cout << "Found " << target << " at distance " << distance << " from the top" << endl;', 'reportFound'],
        ['} else {'],
        ['    cout << target << " is not in the stack" << endl;', 'reportMissing'],
        ['}'],
        ['s.print();', 'print'],
      ],
    },
    python: {
      functions: [
        ['# Distance of target from the top (0 = top), or -1. Leaves the stack unchanged.'],
        ['def linear_search(s, target):'],
        ['    aux = LinkedStack()  # temporary storage', 'init'],
        ['    distance = 0', 'init'],
        ['    found = -1', 'init'],
        ['    while not s.is_empty():', 'loop'],
        ['        if s.peek() == target:', 'compare'],
        ['            found = distance', 'found'],
        ['            break', 'found'],
        ['        aux.push(s.pop())  # uncover the next value', 'move'],
        ['        distance += 1', 'move'],
        ['    while not aux.is_empty():', 'restoreLoop'],
        ['        s.push(aux.pop())  # put everything back', 'restore'],
        ['    return found', 'return'],
      ],
      main: [
        [`target = ${target}`],
        ['distance = linear_search(s, target)', 'call'],
        ['if distance != -1:', 'report'],
        ['    print("Found", target, "at distance", distance, "from the top")', 'reportFound'],
        ['else:'],
        ['    print(target, "is not in the stack")', 'reportMissing'],
        ['s.print()', 'print'],
      ],
    },
  },
});
