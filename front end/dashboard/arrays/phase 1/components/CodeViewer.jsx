import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { splitLongPieces, tokenizeLine } from '../utils/syntaxHighlight.js';
import { LANGUAGES } from '../algorithms/codeTemplates.js';

/* Scrolls `el` into view inside `container` only when it is not fully visible. */
function revealInContainer(container, el) {
  const top = el.offsetTop;
  const bottom = top + el.offsetHeight;
  const viewTop = container.scrollTop;
  const viewBottom = viewTop + container.clientHeight;
  if (top >= viewTop && bottom <= viewBottom) return;
  container.scrollTo({ top: Math.max(0, top - container.clientHeight / 3), behavior: 'smooth' });
}

export default function CodeViewer({ language, code, state }) {
  const scrollRef = useRef(null);
  const [copied, setCopied] = useState(false);

  const activeLines = useMemo(() => new Set(code.map[state.line] ?? []), [code, state.line]);
  const relatedLines = useMemo(
    () => new Set(state.relatedLines.flatMap((key) => code.map[key] ?? [])),
    [code, state.relatedLines],
  );
  const firstActive = Math.min(...activeLines);

  useEffect(() => {
    const container = scrollRef.current;
    const row = container?.querySelector(`[data-line="${firstActive}"]`);
    if (container && row) revealInContainer(container, row);
  }, [firstActive, state.step]);

  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code.text);
    } catch {
      const area = document.createElement('textarea');
      area.value = code.text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
  };

  const cond = state.condition;
  // Other operations (e.g. searching) describe their own caption, variables and output.
  const caption = state.codeCaption ?? `${state.direction === 'forward' ? 'Forward' : 'Backward'} traversal`;
  const watch = state.watch ?? [
    { label: 'i', value: state.pointer ?? '—' },
    { label: 'arr[i]', value: state.currentValue ?? '—' },
    {
      label: 'condition',
      value: cond ? `${cond.text} → ${cond.result}` : '—',
      tone: cond ? (cond.result ? 'is-true' : 'is-false') : '',
      wide: true,
    },
  ];
  const output = state.output ?? state.order.join(' ');

  return (
    <div className="code">
      <div className="code__bar">
        <span className="code__lang">{LANGUAGES[language].label} · {caption}</span>
        <button type="button" className="dash-btn dash-btn--small" onClick={copy}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied ? 'Copied' : 'Copy Code'}
        </button>
      </div>

      <div className="code__scroll" ref={scrollRef} tabIndex={0} aria-label={`${LANGUAGES[language].label} source code`}>
        <pre className="code__pre">
          {code.lines.map((line, i) => {
            const n = i + 1;
            const cls = activeLines.has(n) ? ' is-active' : relatedLines.has(n) ? ' is-related' : '';
            // Leading spaces: a wrapped line continues just inside its own indentation (see .code__text).
            const indent = line.length - line.trimStart().length;
            return (
              <div key={n} className={`code__line${cls}`} data-line={n} aria-current={activeLines.has(n) ? 'step' : undefined}>
                <span className="code__num" aria-hidden="true">{n}</span>
                <code className="code__text" style={indent ? { '--indent': indent } : undefined}>
                  {splitLongPieces(tokenizeLine(line, language)).map((tok, j) => (
                    <span key={j} className={`tok-${tok.type}${tok.long ? ' is-long' : ''}`}>
                      {tok.parts.map((part, k) => <Fragment key={k}>{k > 0 && <wbr />}{part}</Fragment>)}
                    </span>
                  ))}
                  {line === '' && ' '}
                </code>
              </div>
            );
          })}
        </pre>
      </div>

      <div className={`code__watch${state.watch ? ' code__watch--custom' : ''}`} aria-label="Current variables">
        {watch.map((w) => (
          <div key={w.label} className={w.wide ? 'is-wide' : undefined}>
            <span>{w.label}</span>
            <strong className={w.tone || ''} title={String(w.value)}>{w.value}</strong>
          </div>
        ))}
      </div>

      <div className="code__output">
        <p className="code__output-title"><Terminal aria-hidden="true" /> Program output</p>
        <pre>{output || ' '}{state.phase !== 'complete' && <span className="code__caret" aria-hidden="true">▌</span>}</pre>
      </div>
    </div>
  );
}
