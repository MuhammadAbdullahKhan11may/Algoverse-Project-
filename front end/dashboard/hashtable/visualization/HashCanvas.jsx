import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/* Pixels. The row height is also in hash.css (--row-h). */
const ROW = 42;
const PITCH = 108; // from one chain node to the next, arrow included
const COPY_PITCH = 68;
const MOVE = { type: 'tween', duration: 0.36, ease: [0.22, 1, 0.36, 1] };

const RESULTS = { now: '', collision: 'collision', tombstone: 'tombstone', free: 'free', match: 'match', stored: 'stored' };
const ACTIVE = ['current', 'comparing', 'match', 'inserted', 'swapping'];

function Entry({ entry, status }) {
  return (
    <span className={`stk-el hsh-entry${status ? ` is-${status}` : ''}`} data-active={ACTIVE.includes(status) || undefined}>
      <span className="hsh-entry__key">{entry.key}</span>
      <span className="hsh-entry__value">{entry.value}</span>
    </span>
  );
}

/* What happened in a slot, and with which probe. On phones the two parts are below each other. */
function Note({ mark, probes }) {
  const result = mark === 'home' ? 'home' : RESULTS[mark];
  return (
    <span className="hsh-note">
      <span>{result}</span>
      {result && probes.length > 0 && <span className="hsh-note__sep"> · </span>}
      {probes.length > 0 && <span>{probes.map((p) => `i = ${p.i}`).join(' · ')}</span>}
    </span>
  );
}

/* What the pointer in the margin says. */
function pointerText({ operation, technique, path, at }) {
  if (operation === 'traversal' || operation === 'sorting') return 'index';
  if (technique === 'chaining' || !path.length) return 'h(key)';
  const last = path[path.length - 1];
  return last.index === at ? `i = ${last.i}` : 'target';
}

function describe({ table, capacity }) {
  const text = (e) => `key ${e.key} with value ${e.value}`;
  const rows = table.rows.map((row, index) => `${index}: ${table.open
    ? row.state === 'occupied' ? text(row) : row.state === 'deleted' ? 'tombstone' : 'empty'
    : row.map(text).join(', then ') || 'empty'}`);
  return `Hash table with capacity ${capacity} and ${table.count} entries. ${rows.join('. ')}.`;
}

function Slot({ slot, status }) {
  return (
    <span className={`hsh-slot is-${slot.state}`}>
      {slot.state !== 'occupied' && <span className="hsh-slot__state">{slot.state === 'deleted' ? 'deleted' : 'empty'}</span>}
      <AnimatePresence initial={false}>
        {slot.state === 'occupied' && (
          <motion.span
            key={slot.id}
            className="hsh-slot__entry"
            data-entry={slot.id}
            initial={{ x: 46, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 46, opacity: 0 }}
            transition={MOVE}
          >
            <Entry entry={slot} status={status[slot.id]} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/* A chain. Every node carries the arrow that points to it, so an arrow can never leave its node. */
function Chain({ nodes, status, changed }) {
  return (
    <>
      <span className={`hsh-bucket${nodes.length ? '' : ' is-null'}${changed === 'bucket' ? ' is-changed' : ''}`}>{nodes.length ? <span className="hsh-dot" /> : 'null'}</span>
      <span className="hsh-chain" style={{ width: nodes.length * PITCH }}>
        <AnimatePresence initial={false}>
          {nodes.map((node, k) => (
            <motion.span
              key={node.id}
              className="hsh-node"
              data-entry={node.id}
              initial={{ x: k * PITCH + 30, opacity: 0 }}
              animate={{ x: k * PITCH, opacity: 1 }}
              exit={{ y: 14, opacity: 0, transition: { duration: 0.2 } }}
              transition={MOVE}
            >
              <span className={`hsh-arrow${changed === (k ? nodes[k - 1].id : 'bucket') ? ' is-changed' : ''}`} />
              <Entry entry={node} status={status[node.id]} />
              <span className={`hsh-next${changed === node.id ? ' is-changed' : ''}`}>{k < nodes.length - 1 ? <span className="hsh-dot" /> : <span className="hsh-next__null">null</span>}</span>
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </>
  );
}

/* Keeps the element of the step visible inside a scrolling box. The page itself never scrolls. */
function follow(box, el) {
  if (!box || !el) return;
  const view = box.getBoundingClientRect();
  let { scrollTop: top, scrollLeft: left } = box;
  const r = el.getBoundingClientRect();
  if (r.top < view.top || r.bottom > view.bottom) top = box.scrollTop + r.top - view.top - (box.clientHeight - r.height) / 2;
  if (r.left < view.left || r.right > view.right) left = box.scrollLeft + r.left - view.left - (box.clientWidth - r.width) / 2;
  if (top !== box.scrollTop || left !== box.scrollLeft) box.scrollTo({ top, left, behavior: 'smooth' });
}

/* The diagram: the calculation, the probe sequence, the table, and the sorted copy. Everything is read from the state. */
export default function HashCanvas({ state }) {
  const lookup = state.operation !== 'traversal' && state.operation !== 'sorting';
  const { table, capacity: m, at, marks, status, held, copy, path, calc } = state;
  const stageRef = useRef(null);
  const copyRef = useRef(null);

  useEffect(() => {
    // After the nodes have reached their places.
    const timer = setTimeout(() => {
      const stage = stageRef.current;
      const row = stage?.querySelector('.hsh-row.is-at');
      follow(stage, row?.querySelector('[data-active]') ?? row?.querySelector('.hsh-index'));
      follow(copyRef.current, [...(copyRef.current?.querySelectorAll('[data-active]') ?? [])].at(-1));
    }, 60);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <div className="hsh-canvas">
      <div className="hsh-calc" aria-label="Hash calculation">
        <p><span>Hash function</span> h(key) = ((key % {m}) + {m}) % {m}</p>
        {lookup && (
          <p className="hsh-calc__now" aria-live="polite">{calc.length ? calc.map((line) => <span key={line}>{line}</span>) : <span>not calculated yet</span>}</p>
        )}
        {(state.operation === 'insertion' || state.operation === 'deletion' || (lookup && table.open)) && (
          <div className="hsh-calc__row">
            {path.length > 0 && (
              <ol className="hsh-path" aria-label="Probe sequence">
                {path.map((p) => <li key={p.i} className={`is-${p.result}`}><strong>{p.index}</strong>{RESULTS[p.result] && <small>{RESULTS[p.result]}</small>}</li>)}
              </ol>
            )}
            {held && <div className="hsh-held" data-held={held.entry.key}><Entry entry={held.entry} status={held.status} /><small>{held.label}</small></div>}
          </div>
        )}
      </div>

      <div className="stk-stage hsh-stage" ref={stageRef} tabIndex={0} aria-label="Hash table diagram (scrolls inside its box when it is large)">
        <p className="stk-sr">{describe(state)}</p>
        <div className={`hsh-table${table.open ? ' is-open' : ''}`} aria-hidden="true">
          {at !== null && (
            <motion.span className="hsh-pointer" initial={false} animate={{ y: at * ROW }} transition={MOVE}>
              <span>{pointerText(state)}</span>
            </motion.span>
          )}
          {table.rows.map((row, index) => (
            <div key={index} className={`hsh-row${marks[index] ? ` is-${marks[index]}` : ''}${at === index ? ' is-at' : ''}`} data-row={index}>
              <span className="hsh-index">{index}</span>
              {table.open ? <Slot slot={row} status={status} /> : <Chain nodes={row} status={status} changed={at === index ? state.changed : undefined} />}
              {table.open && ['home', 'collision', 'tombstone', 'free', 'match', 'stored'].includes(marks[index]) && (
                <Note mark={marks[index]} probes={path.filter((p) => p.index === index)} />
              )}
            </div>
          ))}
        </div>
      </div>

      {copy && (
        <div className="hsh-copy">
          <p className="hsh-copy__title"><strong>Extracted entries</strong> a copy, sorted by key; the table above stays as it is</p>
          <div className="stk-stage hsh-copy__stage" ref={copyRef} tabIndex={0} aria-label={`Extracted entries: ${copy.map((e) => e.key).join(', ') || 'none'}`}>
            <div className="hsh-copy__plane" style={{ width: Math.max(copy.length, 1) * COPY_PITCH }} aria-hidden="true">
              {!copy.length && <span className="hsh-copy__none">no entries</span>}
              <AnimatePresence initial={false}>
                {copy.map((entry, i) => (
                  <motion.span
                    key={entry.id}
                    className="hsh-copy__item"
                    data-copy={entry.key}
                    initial={{ x: i * COPY_PITCH, y: -14, opacity: 0 }}
                    animate={{ x: i * COPY_PITCH, y: 0, opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={MOVE}
                  >
                    <Entry entry={entry} status={status[entry.id]} />
                  </motion.span>
                ))}
              </AnimatePresence>
              {copy.map((entry, i) => <span key={i} className="hsh-copy__index" style={{ left: i * COPY_PITCH }}>{i}</span>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
