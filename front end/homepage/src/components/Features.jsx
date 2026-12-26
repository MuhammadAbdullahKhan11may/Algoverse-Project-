import {
  ChartNoAxesColumnIncreasing,
  CodeXml,
  Layers,
  MonitorPlay,
  Network,
  SlidersHorizontal,
} from 'lucide-react';
import BgBand from './BgBand.jsx';
import FeatureCard from './FeatureCard.jsx';
import Reveal from './Reveal.jsx';
import SectionTitle from './SectionTitle.jsx';
import { backgrounds } from '../siteAssets.js';
import '../styles/features.css';

/* Phase 10 / Phase 12 backgrounds were not supplied (see siteAssets.js). */
const bg = backgrounds.features;

const FEATURES = [
  {
    Icon: Layers,
    title: 'Data Structures',
    text: 'Explore Arrays, Linked Lists, Stacks, Queues, Hash Tables, Trees, and Graphs.',
  },
  {
    Icon: Network,
    title: 'DSA & DAA Algorithms',
    text: 'Learn sorting, searching, traversal, divide and conquer, greedy algorithms, and dynamic programming.',
  },
  {
    Icon: MonitorPlay,
    title: 'Interactive Visualization',
    text: 'Watch algorithms execute through graphical, step-by-step animations.',
  },
  {
    Icon: CodeXml,
    title: 'Code & Explanation',
    text: 'Explore C++ and Python implementations with written explanations.',
  },
  {
    Icon: ChartNoAxesColumnIncreasing,
    title: 'Complexity Analysis',
    text: 'Understand best, average, and worst cases, Big O, Big Omega, Big Theta, and time and space complexity.',
  },
  {
    Icon: SlidersHorizontal,
    title: 'Interactive Controls',
    text: 'Use play, pause, rewind, step navigation, reset, and adjustable execution speed.',
  },
];

export default function Features() {
  const illustrated = Boolean(bg);
  return (
    <section
      id="features"
      className={`section features${illustrated ? ' section--photo features--illustrated' : ''}`}
      style={illustrated ? { '--bg-d': `url("${bg.desktop}")` } : undefined}
      aria-labelledby="features-title"
    >
      {illustrated && (
        <>
          <BgBand image={bg.mobile} y0={0} y1={360} fade="bottom" className="bg-band--top" />
          <BgBand image={bg.mobile} y0={1380} y1={bg.mobile.h} fade="top" className="bg-band--bottom" />
        </>
      )}

      <Reveal className="features__header">
        <p className="pill">Features</p>
        <SectionTitle id="features-title" lead={<>Explore What <br className="mobile-br" />Algo</>} accent="Verse Offers" className="features__title" />
        <p className="features__intro">
          Everything you need to understand, visualize, and analyze Data Structures and Algorithms in one place.
        </p>
      </Reveal>

      {illustrated && <BgBand image={bg.mobile} y0={360} y1={750} className="features__art" />}

      <ul className="features__grid">
        {FEATURES.map((feature, i) => (
          <FeatureCard key={feature.title} {...feature} delay={0.06 * (i % 3)} />
        ))}
      </ul>
    </section>
  );
}
