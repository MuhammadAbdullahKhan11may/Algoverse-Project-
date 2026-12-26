import { Link } from 'react-router-dom';
import {
  ArrowRightLeft, Brackets, CodeXml, Cpu, Hash, Layers, Link as LinkIcon, Network, Share2,
} from 'lucide-react';
import { ThemeDropdown } from '../../../../Theme/index.js';

export const MODULES = [
  { id: 'array', label: 'Array', Icon: Brackets, ready: true },
  { id: 'linked-list', label: 'Linked List', Icon: LinkIcon, ready: true, picker: true },
  { id: 'stack', label: 'Stack', Icon: Layers, ready: true, picker: true },
  { id: 'queue', label: 'Queue', Icon: ArrowRightLeft, ready: true, picker: true },
  { id: 'hash-table', label: 'Hash Table', Icon: Hash, ready: true, picker: true },
  { id: 'trees', label: 'Trees', Icon: Network, ready: true, picker: true },
  { id: 'graphs', label: 'Graphs', Icon: Share2, ready: true },
  { id: 'algorithms', label: 'Algorithms', Icon: Cpu, ready: true },
];

/* onSelectModule(id) handles ready modules other than Array (Linked List, Stack, Queue, Hash Table and Trees open their type pickers, Graphs and Algorithms open directly).
   openPicker: id of the module whose picker is open, or null. */
export default function ArrayNavbar({ activeModule, onSelectArray, onSelectModule, onComingSoon, openPicker = null }) {
  return (
    <header className="dash-nav">
      <Link to="/" className="dash-nav__brand" aria-label="AlgoVerse homepage">
        <CodeXml className="dash-nav__logo-icon" aria-hidden="true" strokeWidth={2.4} />
        <span className="dash-nav__logo-text">Algo<span>Verse</span></span>
      </Link>

      <nav className="dash-nav__modules" aria-label="Data structures">
        {MODULES.map(({ id, label, Icon, ready, picker }) => (
          <button
            key={id}
            type="button"
            className={`dash-nav__item${activeModule === id ? ' is-active' : ''}${ready ? '' : ' is-soon'}`}
            aria-current={activeModule === id ? 'page' : undefined}
            aria-disabled={ready ? undefined : 'true'}
            aria-haspopup={picker ? 'dialog' : undefined}
            aria-expanded={picker ? openPicker === id : undefined}
            title={ready ? label : `${label} (coming soon)`}
            onClick={() => {
              if (!ready) onComingSoon(label);
              else if (id === 'array') onSelectArray();
              else onSelectModule?.(id);
            }}
          >
            <Icon aria-hidden="true" strokeWidth={1.9} />
            <span className="dash-nav__label">{label}</span>
            {!ready && <span className="dash-nav__soon">Soon</span>}
          </button>
        ))}
      </nav>

      <ThemeDropdown className="dash-nav__theme" labelClassName="dash-nav__label" />
    </header>
  );
}
