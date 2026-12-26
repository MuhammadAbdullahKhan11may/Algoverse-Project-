/* Second tab of the Learning Panel: the algorithm in general, independent of the current graph. */
export default function AboutPanel({ algorithm, content }) {
  const { purpose, idea, how, structures, complexity, limits, reading } = content;
  return (
    <div className="gr-learn al-about" tabIndex={0} role="group" aria-label={`About ${algorithm.label}`}>
      <article className="step-card">
        <p className="dash-eyebrow">{algorithm.category}</p>
        <h2 className="step-card__kicker">{algorithm.label}</h2>
        <p className="step-card__text">{purpose}</p>
      </article>
      <section>
        <h3 className="steps__heading">Core idea</h3>
        <p className="gr-rep-text">{idea}</p>
      </section>
      <section>
        <h3 className="steps__heading">How it works</h3>
        <ol className="gr-steps">
          {how.map((text, i) => <li key={text}><span className="steps__num" aria-hidden="true">{i + 1}</span><p>{text}</p></li>)}
        </ol>
      </section>
      <section>
        <h3 className="steps__heading">Data structures</h3>
        <p className="gr-rep-text">{structures}</p>
      </section>
      <section>
        <h3 className="steps__heading">Complexity <span>(V vertices, E edges)</span></h3>
        <dl className="al-complexity">
          {complexity.map(([name, value, note]) => <div key={name}><dt>{name}</dt><dd>{value}</dd><p>{note}</p></div>)}
        </dl>
      </section>
      <section>
        <h3 className="steps__heading">Good to know</h3>
        <ul className="al-limits">{limits.map((l) => <li key={l}>{l}</li>)}</ul>
      </section>
      <section>
        <h3 className="steps__heading">Reading the result</h3>
        <p className="gr-rep-text">{reading}</p>
      </section>
    </div>
  );
}
