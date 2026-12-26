import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeContext.jsx';
import './theme-dropdown.css';

const ICONS = { dark: Moon, light: Sun };

/* Theme menu for a navbar. className styles the button like the navbar it sits in. */
export default function ThemeDropdown({ className = '', labelClassName = '' }) {
  const { theme, setTheme, themes } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuId = useId();
  const active = themes.find((t) => t.id === theme);
  const ActiveIcon = ICONS[theme];

  const items = () => [...rootRef.current.querySelectorAll('[role="menuitemradio"]')];
  const close = (refocus) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  // Opening moves the focus to the selected theme; a press anywhere else closes the menu.
  useEffect(() => {
    if (!open) return undefined;
    rootRef.current.querySelector('[aria-checked="true"]')?.focus();
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const onButtonKeyDown = (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    setOpen(true);
  };

  const onMenuKeyDown = (event) => {
    const list = items();
    const at = list.indexOf(document.activeElement);
    const target = {
      ArrowDown: (at + 1) % list.length,
      ArrowUp: (at - 1 + list.length) % list.length,
      Home: 0,
      End: list.length - 1,
    }[event.key];
    if (target !== undefined) {
      event.preventDefault();
      list[target].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === 'Tab') {
      close(true); // the browser then moves on from the button, in page order
    }
  };

  return (
    <div className="theme-dropdown" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`theme-dropdown__button ${className}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Theme: ${active.label}`}
        title={`Theme: ${active.label}`}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={onButtonKeyDown}
      >
        <ActiveIcon aria-hidden="true" strokeWidth={1.9} />
        <span className={labelClassName}>{active.shortLabel}</span>
        <ChevronDown className="theme-dropdown__chevron" aria-hidden="true" strokeWidth={2} />
      </button>

      {open && (
        <div className="theme-dropdown__menu" id={menuId} role="menu" aria-label="Theme" onKeyDown={onMenuKeyDown}>
          {themes.map(({ id, label }) => {
            const Icon = ICONS[id];
            return (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={id === theme}
                tabIndex={-1}
                className="theme-dropdown__item"
                onClick={() => { setTheme(id); close(true); }}
              >
                <Icon aria-hidden="true" strokeWidth={1.9} />
                {label}
                {id === theme && <Check className="theme-dropdown__check" aria-hidden="true" strokeWidth={2.4} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
