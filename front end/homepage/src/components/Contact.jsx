import { Mail, SquareArrowOutUpRight, UserRound } from 'lucide-react';
import BgBand from './BgBand.jsx';
import Reveal from './Reveal.jsx';
import SectionTitle from './SectionTitle.jsx';
import { LinkedInIcon } from './BrandIcons.jsx';
import { backgrounds, links } from '../siteAssets.js';
import '../styles/contact.css';

const bg = backgrounds.contact;

export default function Contact() {
  return (
    <section
      id="contact"
      className="section section--photo contact"
      style={{ '--bg-d': `url("${bg.desktop}")` }}
      aria-labelledby="contact-title"
    >
      <BgBand image={bg.mobile} y0={0} y1={380} fade="bottom" className="bg-band--top" />
      <BgBand image={bg.mobile} y0={1360} y1={1536} fade="top" className="bg-band--bottom" />

      <Reveal className="contact__header">
        <p className="pill">Contact</p>
        <SectionTitle id="contact-title" lead="Get in " accent="Touch" className="contact__title" />
        <p className="contact__intro">
          Have questions, suggestions, or feedback? <br className="contact__br" />
          I&apos;d love to hear from you.
        </p>
      </Reveal>

      <BgBand image={bg.mobile} y0={375} y1={815} className="contact__art" />

      <Reveal className="glass-card contact-card" delay={0.1}>
        <div className="contact-card__profile">
          <span className="contact-card__avatar" aria-hidden="true">
            <UserRound strokeWidth={0} fill="currentColor" />
          </span>
          <span className="contact-card__vdivider" aria-hidden="true" />
          <div>
            <h3 className="contact-card__name">Abdullah Khan</h3>
            <p className="contact-card__role">Developer | CS Student | Tech Enthusiast</p>
          </div>
        </div>

        <a className="contact-row" href={`mailto:${links.email}`}>
          <Mail className="contact-row__icon" aria-hidden="true" strokeWidth={1.8} />
          <span className="contact-row__label">Email</span>
          <span className="contact-row__divider" aria-hidden="true" />
          <span className="contact-row__value">
            abdullahkhan11may<wbr />@gmail.com
          </span>
        </a>

        <a className="contact-row" href={links.linkedin} target="_blank" rel="noopener noreferrer">
          <LinkedInIcon className="contact-row__icon contact-row__icon--brand" />
          <span className="contact-row__label">LinkedIn</span>
          <span className="contact-row__divider" aria-hidden="true" />
          <span className="contact-row__value">
            www.linkedin.com/in/<wbr />muhammadabdullahkhan
          </span>
          <SquareArrowOutUpRight className="contact-row__external" aria-hidden="true" strokeWidth={2} />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </Reveal>
    </section>
  );
}
