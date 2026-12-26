import { useState } from 'react';
import { ArrowUpDown, ChevronDown, Footprints, Search, SquareMinus, SquarePlus, X } from 'lucide-react';

export const OPERATIONS = [
  { id: 'traversal', label: 'Traversal', Icon: Footprints, ready: true, hint: 'Visit every element' },
  { id: 'searching', label: 'Searching', Icon: Search, ready: true, hint: 'Find a value' },
  { id: 'sorting', label: 'Sorting', Icon: ArrowUpDown, ready: true, hint: 'Put values in order' },
  { id: 'insertion', label: 'Insertion', Icon: SquarePlus, ready: true, hint: 'Add an element' },
  { id: 'deletion', label: 'Deletion', Icon: SquareMinus, ready: true, hint: 'Remove an element' },
];

const ARRAY_NOTE = { title: 'Phases 1–5', text: 'Traversal, searching, sorting, insertion and deletion are all available now.' };

/* Operation sidebar. Defaults describe the Array module; other modules pass their own title, operations and note.
   `groups` ([{ id, title, operations }]) replaces the single list by expandable categories. */
export default function ArraySidebar({
  activeOperation, open, onClose, onSelect, onComingSoon,
  title = 'Array', operations = OPERATIONS, label = 'Array operations', note = ARRAY_NOTE, listTitle = 'Operations', eyebrow = 'Data structure', groups = null,
}) {
  const [expanded, setExpanded] = useState({}); // group id -> true or false, once the user has chosen
  const isExpanded = (group) => expanded[group.id] ?? group.operations.some((op) => op.id === activeOperation);
  // Keeps every group as it is now, so that none closes by itself when the selection moves on.
  const toggle = (group) => setExpanded(Object.fromEntries(groups.map((g) => [g.id, isExpanded(g) !== (g === group)])));

  const list = (items, props) => (
    <ul className="dash-sidebar__list" {...props}>
      {items.map(({ id, label: name, Icon, ready, hint }) => {
        const active = id === activeOperation;
        return (
          <li key={id}>
            <button
              type="button"
              className={`dash-op${active ? ' is-active' : ''}${ready ? '' : ' is-soon'}`}
              aria-current={active ? 'page' : undefined}
              aria-disabled={ready ? undefined : 'true'}
              onClick={() => (ready ? onSelect(id) : onComingSoon(`${title} ${name}`))}
            >
              <span className="dash-op__icon"><Icon aria-hidden="true" strokeWidth={1.9} /></span>
              <span className="dash-op__text">
                <span className="dash-op__label">{name}</span>
                <span className="dash-op__hint">{hint}</span>
              </span>
              {!ready && <span className="dash-badge">Soon</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <div className={`dash-sidebar__scrim${open ? ' is-open' : ''}`} onClick={onClose} aria-hidden="true" />
      <aside className={`dash-sidebar${open ? ' is-open' : ''}`} aria-label={label}>
        <div className="dash-sidebar__head">
          <div>
            <p className="dash-sidebar__eyebrow">{eyebrow}</p>
            <h2 className="dash-sidebar__title">{title}</h2>
          </div>
          <button type="button" className="dash-icon-btn dash-sidebar__close" onClick={onClose} aria-label="Close operations menu">
            <X aria-hidden="true" />
          </button>
        </div>

        <p className="dash-sidebar__eyebrow dash-sidebar__eyebrow--list">{listTitle}</p>
        {!groups ? list(operations) : groups.map((group) => (
          <section key={group.id} className="dash-group">
            <button type="button" className="dash-group__head" aria-expanded={isExpanded(group)} aria-controls={`dash-group-${group.id}`} onClick={() => toggle(group)}>
              <span>{group.title}</span>
              <ChevronDown aria-hidden="true" />
            </button>
            {list(group.operations, { id: `dash-group-${group.id}`, hidden: !isExpanded(group) })}
          </section>
        ))}

        {note && (
          <div className="dash-sidebar__note">
            <strong>{note.title}</strong>
            <span>{note.text}</span>
          </div>
        )}
      </aside>
    </>
  );
}
