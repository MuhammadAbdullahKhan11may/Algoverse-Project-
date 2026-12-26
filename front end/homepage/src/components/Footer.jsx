import Logo from './Logo.jsx';
import { GitHubIcon } from './BrandIcons.jsx';
import { scrollToSection } from './Navbar.jsx';
import { links } from '../siteAssets.js';
import '../styles/footer.css';

const FOOTER_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'features', label: 'Features' },
  { id: 'contact', label: 'Contact' },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <a href="#home" onClick={(e) => scrollToSection(e, 'home')} aria-label="AlgoVerse home">
            <Logo />
          </a>
          <p className="footer__tagline">Learn. Visualize. Analyze.</p>
        </div>

        <nav className="footer__nav" aria-label="Footer">
          {FOOTER_LINKS.map(({ id, label }) => (
            <a key={id} href={`#${id}`} onClick={(e) => scrollToSection(e, id)}>
              {label}
            </a>
          ))}
        </nav>

        <a
          className="footer__github"
          href={links.github}
          aria-label="AlgoVerse on GitHub (link coming soon)"
          title="GitHub (link coming soon)"
          onClick={links.github === '#' ? (e) => e.preventDefault() : undefined}
        >
          <GitHubIcon />
        </a>
      </div>
      <p className="footer__copy">&copy; {new Date().getFullYear()} AlgoVerse. All rights reserved.</p>
    </footer>
  );
}
