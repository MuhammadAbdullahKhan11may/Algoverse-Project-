import { ChartNoAxesColumnIncreasing, CodeXml, Eye } from 'lucide-react';
import BgBand from './BgBand.jsx';
import Reveal from './Reveal.jsx';
import SectionTitle from './SectionTitle.jsx';
import { backgrounds } from '../siteAssets.js';
import '../styles/about.css';

const bg = backgrounds.about;

const HIGHLIGHTS = [
  { Icon: Eye, title: 'Visual Learning', text: 'See how algorithms work through interactive visualizations.' },
  { Icon: CodeXml, title: 'Practical Coding', text: 'Understand implementations through C++ and Python.' },
  {
    Icon: ChartNoAxesColumnIncreasing,
    title: 'Complexity Analysis',
    text: 'Understand algorithm efficiency through time and space complexity.',
  },
];

export default function About() {
  return (
    <section
      id="about"
      className="section section--photo about"
      style={{ '--bg-d': `url("${bg.desktop}")` }}
      aria-labelledby="about-title"
    >
      <BgBand image={bg.mobile} y0={0} y1={430} fade="bottom" className="bg-band--top" />
      <BgBand image={bg.mobile} y0={1360} y1={1568} fade="top" className="bg-band--bottom" />

      <div className="about__content">
        <Reveal>
          <p className="pill">About Us</p>
          <SectionTitle id="about-title" lead="About Algo" accent="Verse" className="about__title" />
          <p className="about__text">
            <strong>AlgoVerse</strong> is an interactive educational platform designed to simplify Data
            Structures and Algorithms through visual learning.
          </p>
          <p className="about__text">
            It bridges the gap between theoretical concepts and practical understanding by allowing students to
            explore data structures, execute algorithms step by step, examine code implementations, and
            understand their computational complexity.
          </p>
        </Reveal>

        <BgBand image={bg.mobile} y0={575} y1={1110} className="about__art" />

        <ul className="about__cards">
          {HIGHLIGHTS.map(({ Icon, title, text }, i) => (
            <Reveal as="li" key={title} delay={0.08 * i} className="glass-card about-card">
              <span className="icon-tile about-card__icon">
                <Icon aria-hidden="true" strokeWidth={2} />
              </span>
              <span className="about-card__divider" aria-hidden="true" />
              <span className="about-card__body">
                <h3 className="about-card__title">{title}</h3>
                <p className="about-card__text">{text}</p>
              </span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
