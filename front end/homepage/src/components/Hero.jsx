import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import BgBand from './BgBand.jsx';
import { Swoosh } from './SectionTitle.jsx';
import { backgrounds, links } from '../siteAssets.js';
import '../styles/hero.css';

const bg = backgrounds.hero;

const rise = (delay) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] },
});

export default function Hero() {
  return (
    <section id="home" className="section section--photo hero" style={{ '--bg-d': `url("${bg.desktop}")` }}>
      <BgBand image={bg.mobile} y0={0} y1={430} fade="bottom" className="bg-band--top" />

      <div className="hero__content">
        <motion.p className="pill hero__pill" {...rise(0.05)}>
          Learn<span className="pill__dot">.</span> Visualize<span className="pill__dot">.</span> Analyze<span className="pill__dot">.</span>
        </motion.p>

        <motion.h1 className="hero__title" {...rise(0.15)}>
          Algo
          <span className="display-title__accent">
            <span className="text-accent">Verse</span>
            <Swoosh />
          </span>
        </motion.h1>

        <motion.p className="hero__subtitle" {...rise(0.25)}>
          An Interactive Platform to Learn, Visualize, and Analyze Data Structures and Algorithms.
        </motion.p>

        <motion.p className="hero__description" {...rise(0.32)}>
          Explore Data Structures, DSA and DAA algorithms through interactive visualizations,
          step-by-step execution, code implementations, and complexity analysis.
        </motion.p>

        <motion.div {...rise(0.4)}>
          <Link to={links.app} className="btn-primary hero__cta">
            Get Started <ArrowRight aria-hidden="true" className="btn-arrow" strokeWidth={2.4} />
          </Link>
        </motion.div>
      </div>

      <BgBand image={bg.mobile} y0={900} y1={1568} fade="top" className="hero__art" />
    </section>
  );
}
