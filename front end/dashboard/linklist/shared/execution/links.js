/*
 * Pointer writes, described once and used twice: to run the step on the real list and
 * to emit the matching C++ / Python lines.
 *
 * A list-type adapter (phase 1/singly.js, later doubly / circular) describes each link
 * procedure (link a node after another, unlink the head, swap two neighbours, ...) as a
 * list of writes. A write is `target = value`, where target is a node field ('prev.next')
 * or a pointer variable ('head'), and value is a variable, a field or 'null'. A singly
 * list's linkAfter is two writes; a doubly list's will be four, and the shared
 * operations do not change.
 *
 * Each write has a role name ('newNext', 'prevNext', ...). Operations name the code key
 * and, optionally, the explanation for each role they know; any other role (an extra
 * write of another list type, such as a doubly list's prev writes) uses the comment and
 * explanation the adapter attached to the write, or its role name and a generic text.
 *
 * A target may be a chain of fields ('prev.next.prev'): the last field is the one written.
 */
import { LANG, withComment } from '../code/program.js';

/* extra: { comment, text(v, before) => { title, explanation } } supplied by an adapter */
export const write = (role, target, value, extra = {}) => ({ role, target, value, ...extra });

/*
 * `if (expr == null) { ifNull } else { otherwise }`. expr is a variable or a field chain
 * ('cur.next'). Either side may be empty: the code then shows a single `if`. `key` (optional)
 * is the code key of the if line; steps inside the branch highlight it as related.
 */
export const branchOnNull = (expr, ifNull, otherwise, key) => ({ branch: expr, ifNull, otherwise, ...(key ? { key } : {}) });

/*
 * `if (a == b) { ifSame } else { otherwise }` (Python: `a is b`): a and b name nodes
 * (variables or field chains, or 'null'). Circular lists never reach null, so their tests
 * compare nodes instead: `if (head == tail)` finds a one-node ring.
 */
export const branchOnSame = (a, b, ifSame, otherwise, key) => ({ branch: a, equals: b, ifNull: ifSame, otherwise, ...(key ? { key } : {}) });

/* Whether a branch's first side runs: expr is null, or (branchOnSame) both sides are the same node. */
const takesFirst = (v, w) => ('equals' in w ? read(v, w.branch) === read(v, w.equals) : read(v, w.branch) == null);

function read(v, expr) {
  if (expr === 'null') return null;
  const [base, ...fields] = expr.split('.');
  return fields.reduce((node, f) => node?.[f] ?? null, v[base] ?? null);
}

function codeOf(lang, expr) {
  if (expr === 'null') return LANG[lang].nul;
  const [base, ...fields] = expr.split('.');
  return fields.reduce((text, f) => LANG[lang].field(text, f), base);
}

const nodeName = (v, expr) => {
  const node = read(v, expr);
  return node ? `the node holding ${node.data}` : 'null';
};

function defaultText(w, v) {
  const value = read(v, w.value);
  const path = w.target.split('.');
  const field = path.length > 1 ? path.pop() : null;
  const shown = value ? value.data : 'null';
  return field
    ? { title: `Set ${w.target}`, explanation: `${w.target} = ${w.value}: the ${field} field of ${nodeName(v, path.join('.'))} now points to ${shown === 'null' ? 'null' : `the node holding ${shown}`}.` }
    : { title: `Update ${w.target}`, explanation: `${w.target} = ${w.value}: ${w.target} now points to ${shown === 'null' ? 'null' : `the node holding ${shown}`}.` };
}

/*
 * Performs the writes on run.list / run.v, recording one execution state after each.
 * A branch is decided when execution reaches it, like the program does.
 * options.keys[role]   code key of the write's line (default: the role)
 * options.texts[role]  (v, before, old) => { title, explanation } (default: the write's own text, then generic)
 * options.extra(role)  more state fields for that step (status, banner, ...)
 */
export function runLinks(run, writes, options = {}) {
  const { keys = {}, texts = {}, extra = () => ({}), related = [], nested = false } = options;
  const first = run.states.length;
  writes.forEach((w) => {
    if (w.branch) {
      const inner = { ...options, nested: true, related: w.key ? [...related, w.key] : related };
      runLinks(run, takesFirst(run.v, w) ? w.ifNull : w.otherwise, inner);
      return;
    }
    const before = { ...run.v };
    const value = read(run.v, w.value);
    const path = w.target.split('.');
    const field = path.length > 1 ? path.pop() : null;
    let effect;
    let old;
    if (field) {
      const node = read(run.v, path.join('.'));
      old = node[field];
      if (field === 'prev') {
        run.list.setPrev(node, value);
        effect = { prevLinks: { [node.id]: 'changed' } };
      } else {
        run.list.setNext(node, value);
        effect = { links: { [node.id]: 'changed' } };
      }
    } else {
      old = run.v[w.target] ?? null;
      run.assignListVariable(w.target, value);
      effect = { changedPointers: [w.target] };
    }
    // Text functions run after the write: (variables now, variables before, the overwritten value).
    const text = texts[w.role]?.(run.v, before, old) ?? w.text?.(run.v, before, old) ?? defaultText(w, before);
    const more = extra(w.role);
    const rel = related.length ? { relatedLines: [...(more.relatedLines ?? []), ...related] } : {};
    run.step({ line: keys[w.role] ?? w.role, summary: `${w.target} = ${w.value}`, ...text, ...effect, ...more, ...rel });
  });
  // Doubly and circular lists: the steps before a procedure's last write are mid-surgery
  // (`linking`); the list invariants are only required once the procedure is complete.
  if ((run.doubly || run.circular) && !nested) {
    for (let i = first; i < run.states.length - 1; i += 1) run.states[i].linking = true;
  }
}

/* Emits the lines of the writes, at indentation `ind`, with the same keys. */
export function emitLinks(lang, add, ind, writes, { keys = {}, comments = {} } = {}) {
  const L = LANG[lang];
  const opts = { keys, comments };
  const inner = `${ind}    `;
  writes.forEach((w) => {
    if (w.branch) {
      const expr = codeOf(lang, w.branch);
      const other = 'equals' in w ? codeOf(lang, w.equals) : null;
      const yes = other ? L.same(expr, other) : L.isNull(expr);
      const no = other ? L.notSame(expr, other) : L.notNull(expr);
      // A one-sided branch is written as a single `if` on the side that has writes.
      const [test, first, second] = !w.ifNull.length
        ? [no, w.otherwise, null]
        : !w.otherwise.length ? [yes, w.ifNull, null] : [yes, w.ifNull, w.otherwise];
      if (lang === 'cpp') {
        add(`${ind}if (${test}) {`, w.key);
        emitLinks(lang, add, inner, first, opts);
        if (second) {
          add(`${ind}} else {`);
          emitLinks(lang, add, inner, second, opts);
        }
        add(`${ind}}`);
      } else {
        add(`${ind}if ${test}:`, w.key);
        emitLinks(lang, add, inner, first, opts);
        if (second) {
          add(`${ind}else:`);
          emitLinks(lang, add, inner, second, opts);
        }
      }
      return;
    }
    const text = L.stmt(`${codeOf(lang, w.target)} = ${codeOf(lang, w.value)}`);
    add(withComment(lang, `${ind}${text}`, comments[w.role] ?? w.comment), keys[w.role] ?? w.role);
  });
}
