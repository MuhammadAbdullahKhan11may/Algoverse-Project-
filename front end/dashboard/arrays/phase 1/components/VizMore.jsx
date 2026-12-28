import { createContext, useContext, useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { useRememberedState } from '../hooks/useWorkspaceMemory.js';

/*
 * The collapsible part below the main visualization, shared by every module.
 *
 * One switch, two places: the supporting information inside the visualization card (VizMore)
 * and the cards below the playback controls (VizMoreCards) open and close together. Playback
 * lies between them and always stays visible. The content stays mounted while it is closed,
 * so toggling never touches the execution, the inputs or anything the user opened inside.
 */
const VizMoreContext = createContext({ open: true, toggle: () => {} });

const INSIDE_ID = 'viz-more-inside';
const CARDS_ID = 'viz-more-cards';

/* Holds the open state. The dashboard has one for all modules; `memory` keeps it when the provider unmounts. */
export function VizMoreProvider({ memory = null, initial = false, children }) {
  const [open, setOpen] = useRememberedState(memory, 'moreOpen', initial);
  const value = useMemo(() => ({ open, toggle: () => setOpen((now) => !now) }), [open, setOpen]);
  return <VizMoreContext.Provider value={value}>{children}</VizMoreContext.Provider>;
}

function Region({ id, className, children }) {
  const { open } = useContext(VizMoreContext);
  return (
    <div id={id} className={`viz-more__region ${className}${open ? ' is-open' : ''}`} inert={!open}>
      <div className="viz-more__clip">
        <div className="viz-more__content">{children}</div>
      </div>
    </div>
  );
}

/* The switch, placed last in the visualization card, with the supporting information it opens. */
export default function VizMore({ name = 'details', hint = 'Statistics · Legend · Complexity', children }) {
  const { open, toggle } = useContext(VizMoreContext);
  return (
    <div className="viz-more">
      <button type="button" className="viz-more__toggle" aria-expanded={open} aria-controls={children ? `${INSIDE_ID} ${CARDS_ID}` : CARDS_ID} onClick={toggle}>
        <span className="viz-more__label">{open ? 'Hide' : 'Show'} {name}</span>
        <span className="viz-more__hint">{hint}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      {children && <Region id={INSIDE_ID} className="viz-more__region--inside">{children}</Region>}
    </div>
  );
}

/* Whole cards below the visualization that open and close with the same switch. */
export function VizMoreCards({ children }) {
  return <Region id={CARDS_ID} className="viz-more__region--cards">{children}</Region>;
}
