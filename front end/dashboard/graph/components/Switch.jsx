/* A labelled choice of a few options, in the look of the shared input tabs. */
export default function Switch({ label, options, value, onChange }) {
  return (
    <div className="gr-switch">
      <span className="gr-label">{label}</span>
      <div className="arr-tabs" role="radiogroup" aria-label={label}>
        {options.map(({ id, label: name, Icon }) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={value === id}
            className={`arr-tab${value === id ? ' is-active' : ''}`}
            onClick={() => onChange(id)}
          >
            {Icon && <Icon aria-hidden="true" />} {name}
          </button>
        ))}
      </div>
    </div>
  );
}
