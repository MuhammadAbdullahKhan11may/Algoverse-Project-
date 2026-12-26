/* Heavy italic heading with the purple word and the curved underline. */
export function Swoosh() {
  return (
    <svg className="swoosh" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="swoosh-grad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--accent-color)', stopOpacity: 0 }} />
          <stop offset="0.25" style={{ stopColor: 'var(--accent-color)' }} />
          <stop offset="1" style={{ stopColor: 'var(--accent-bright)' }} />
        </linearGradient>
      </defs>
      <path d="M0 13 C 70 3, 190 -1, 300 4 C 200 4, 90 8, 0 13 Z" fill="url(#swoosh-grad)" />
    </svg>
  );
}

export default function SectionTitle({ lead, accent, as: Tag = 'h2', className = '', id }) {
  return (
    <Tag className={`display-title ${className}`} id={id}>
      {lead}
      <span className="display-title__accent">
        <span className="text-accent">{accent}</span>
        <Swoosh />
      </span>
    </Tag>
  );
}
