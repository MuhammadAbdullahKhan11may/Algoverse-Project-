import { signed } from '../structures/tree.js';

/* A small picture of a subtree from a snapshot of the run (AvlRun.snapshot): key in the node, BF below it. */
const COLUMN = 32;
const ROW = 36;
const R = 14;

function Picture({ nodes, label, marked }) {
  const at = (i) => ({ x: 20 + i * COLUMN, y: 18 + nodes[i].depth * ROW });
  const width = 40 + (nodes.length - 1) * COLUMN;
  const height = 48 + Math.max(...nodes.map((n) => n.depth)) * ROW;
  // Never smaller than drawn, so the text stays readable; a large subtree scrolls inside its box.
  return (
    <svg className="avl-picture" width={width} height={height} style={{ minWidth: width, minHeight: height }} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label}: ${nodes.map((n) => `${n.key} with balance factor ${signed(n.balance)}`).join(', ')}`}>
      {nodes.flatMap((n, i) => [n.left, n.right].filter((c) => c !== null).map((c) => {
        const [a, b] = [at(i), at(c)];
        return <line key={`${n.key}-${nodes[c].key}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
      }))}
      {nodes.map((n, i) => {
        const { x, y } = at(i);
        return (
          <g key={n.key} className={Math.abs(n.balance) > 1 ? 'is-unbalanced' : n.key === marked ? 'is-top' : ''}>
            <circle cx={x} cy={y} r={R} />
            <text x={x} y={y + 3.5}>{n.key}</text>
            <text className="avl-picture__bf" x={x} y={y + R + 10}>{signed(n.balance)}</text>
          </g>
        );
      })}
    </svg>
  );
}

const STATE = { next: 'next', now: 'running', done: 'done' };

/* The latest rebalancing: the case, its rotations, and the subtree before and after. */
export default function RebalancePanel({ fix }) {
  return (
    <section className="avl-fix" aria-label="Rebalancing" data-case={fix?.name ?? ''} data-at={fix?.key ?? ''}>
      <div className="avl-fix__head">
        <h3>Rebalancing{fix && fix.number > 1 ? ` · number ${fix.number}` : ''}</h3>
        {fix && <p className="avl-fix__case"><strong>{fix.name}</strong> case at {fix.key}, BF {signed(fix.balance)}</p>}
        {fix && (
          <ol className="avl-fix__turns">
            {fix.turns.map((t) => <li key={t.text} className={`is-${t.state}`} data-state={t.state}>{t.text} <small>{STATE[t.state]}</small></li>)}
          </ol>
        )}
      </div>
      {fix ? (
        <div className="avl-fix__pictures">
          <figure tabIndex={0}><figcaption>Before</figcaption><Picture nodes={fix.before} label="Before" /></figure>
          <figure tabIndex={0}><figcaption>After</figcaption>{fix.after ? <Picture nodes={fix.after} label="After" marked={fix.after.find((n) => n.depth === 0).key} /> : <p>shown when the rotation is complete</p>}</figure>
        </div>
      ) : <p className="avl-fix__none">No unbalanced node so far.</p>}
    </section>
  );
}
