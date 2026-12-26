import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info, Layers, Mail } from 'lucide-react';
import Logo from './Logo.jsx';
import { links } from '../siteAssets.js';
import '../styles/navbar.css';

const NAV_ITEMS = [
  { id: 'about', label: 'About', Icon: Info },
  { id: 'features', label: 'Features', Icon: Layers },
  { id: 'contact', label: 'Contact', Icon: Mail },
];

export function scrollToSection(event, id) {
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.history.replaceState(null, '', id === 'home' ? window.location.pathname : `#${id}`);
}

export default function Navbar() {
  const [active, setActive] = useState('home');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const ids = ['home', ...NAV_ITEMS.map((item) => item.id)];
    const sections = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    sections.forEach((section) => observer.observe(section));

    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <header className={`navbar${scrolled ? ' navbar--scrolled' : ''}`}>
      <nav className="navbar__inner" aria-label="Primary">
        <a href="#home" className="navbar__brand" onClick={(e) => scrollToSection(e, 'home')} aria-label="AlgoVerse home">
          <Logo />
        </a>

        <ul className="navbar__links">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className={`navbar__link${active === id ? ' is-active' : ''}`}
                aria-current={active === id ? 'true' : undefined}
                onClick={(e) => scrollToSection(e, id)}
              >
                <Icon className="navbar__link-icon" aria-hidden="true" strokeWidth={1.8} />
                {label}
              </a>
            </li>
          ))}
        </ul>

        <Link to={links.app} className="btn-primary navbar__cta">
          Get Started <ArrowRight aria-hidden="true" className="btn-arrow" strokeWidth={2.4} />
        </Link>
      </nav>
    </header>
  );
}
