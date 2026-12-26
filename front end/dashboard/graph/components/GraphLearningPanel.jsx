import { REPRESENTATIONS, TECHNIQUE_CONTENT } from '../learning/content.js';

/* Right column of the Graph module. Unlike the shared LearningPanel it has no code tabs: nothing is executed here. */
export default function GraphLearningPanel({ technique, graph, view }) {
  const { description, steps } = TECHNIQUE_CONTENT[technique.id];
  const facts = [
    ['Vertices', graph.vertices.length],
    ['Edges', graph.edges.length],
    ['Direction', graph.directed ? 'Directed' : 'Undirected'],
    ['Weight', graph.weighted ? 'Weighted' : 'Unweighted'],
    ['Representation', REPRESENTATIONS[view].label],
    ['Technique', technique.short],
  ];
  return (
    <aside className="dash-learn" aria-label="Learning panel">
      <div className="gr-learn" tabIndex={0} role="group" aria-label="Explanations">
        <article className="step-card" aria-live="polite">
          <p className="dash-eyebrow">Selected technique</p>
          <h2 className="step-card__kicker">{technique.label}</h2>
          <p className="step-card__text">{description}</p>
        </article>

        <section aria-labelledby="gr-steps">
          <h3 className="steps__heading" id="gr-steps">Steps <span>(the idea, not a run on your graph)</span></h3>
          <ol className="gr-steps">
            {steps.map(([title, text], i) => (
              <li key={title}>
                <span className="steps__num" aria-hidden="true">{i + 1}</span>
                <div><strong>{title}</strong><p>{text}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="gr-info">
          <h3 className="steps__heading" id="gr-info">Graph information</h3>
          <dl className="step-card__facts gr-facts">
            {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>

        <section aria-labelledby="gr-rep">
          <h3 className="steps__heading" id="gr-rep">{REPRESENTATIONS[view].label}</h3>
          <p className="gr-rep-text">{REPRESENTATIONS[view].description}</p>
        </section>
      </div>
    </aside>
  );
}
