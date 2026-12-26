import Reveal from './Reveal.jsx';

export default function FeatureCard({ Icon, title, text, delay = 0 }) {
  return (
    <Reveal as="li" delay={delay} className="glass-card feature-card">
      <span className="icon-tile feature-card__icon">
        <Icon aria-hidden="true" strokeWidth={1.9} />
      </span>
      <h3 className="feature-card__title">{title}</h3>
      <p className="feature-card__text">{text}</p>
    </Reveal>
  );
}
