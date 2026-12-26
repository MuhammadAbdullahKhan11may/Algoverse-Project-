/* The data structures of the current step: lists, tables and matrices, as described in engine/recorder.js. */
function List({ items, empty }) {
  if (!items.length) return <p className="al-empty">{empty}</p>;
  return (
    <ul className="al-list">
      {items.map((item) => <li key={item.key} className={item.tone ? `tone-${item.tone}` : undefined}>{item.text}</li>)}
    </ul>
  );
}

function Table({ title, columns, rows }) {
  return (
    <div className="gr-box al-scroll" tabIndex={0} role="group" aria-label={title}>
      <table className="al-table">
        <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className={r.tone ? `tone-${r.tone}` : undefined}>
              {r.cells.map((cell, i) => (i ? <td key={columns[i]}>{cell}</td> : <th key={columns[i]} scope="row">{cell}</th>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Matrix({ title, labels, cells }) {
  return (
    <div className="gr-box al-scroll" tabIndex={0} role="group" aria-label={title}>
      <table className="gr-matrix al-matrix">
        <thead><tr><td aria-hidden="true" />{labels.map((l) => <th key={l} scope="col">{l}</th>)}</tr></thead>
        <tbody>
          {cells.map((row, i) => (
            <tr key={labels[i]}>
              <th scope="row">{labels[i]}</th>
              {row.map((c, j) => <td key={labels[j]} className={c.tone ? `tone-${c.tone}` : undefined} data-pair={`${labels[i]},${labels[j]}`}>{c.text}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const KINDS = { list: List, table: Table, matrix: Matrix };

export default function DataPanels({ data }) {
  return (
    <div className="al-data">
      {data.map((d) => {
        const Panel = KINDS[d.kind];
        return (
          <section key={d.title.replace(/ \(total.*/, '')} className={`al-data__item is-${d.kind}`} data-panel={d.title}>
            <h3>{d.title}</h3>
            <Panel {...d} />
          </section>
        );
      })}
    </div>
  );
}
