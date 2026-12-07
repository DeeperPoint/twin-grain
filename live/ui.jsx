/* Shared pieces for the live console.
 *
 * Deliberately small: inputs that remember their own value, a JSON viewer, a
 * table, and an async runner that reports its own errors. Every panel is built
 * from these so a new endpoint costs a few lines.
 */
(function () {
const { useState, useEffect, useCallback, useRef, useMemo } = React;

/* Run an async call and expose its state. Errors are values here, not throws:
 * a panel that hits a 403 should show the 403, not blank out. */
function useCall(fn, { auto = false, deps = [] } = {}) {
  const [state, setState] = useState({ loading: false, data: null, error: null, ran: false });
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const run = useCallback(async (...args) => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await fnRef.current(...args);
      setState({ loading: false, data, error: null, ran: true });
      return data;
    } catch (e) {
      setState({ loading: false, data: null, error: e.message || String(e), ran: true });
      return null;
    }
  }, []);

  useEffect(() => {
    if (auto) run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { ...state, run, setData: (data) => setState((s) => ({ ...s, data })) };
}

function Btn({ children, onClick, kind = 'default', disabled, small, title }) {
  return (
    <button
      className={'lv-btn lv-btn--' + kind + (small ? ' lv-btn--sm' : '')}
      onClick={onClick}
      disabled={disabled}
      title={title}
      type="button"
    >
      {children}
    </button>
  );
}

function Field({ label, value, onChange, type = 'text', options, placeholder, rows, hint, width }) {
  const id = useMemo(() => 'f' + Math.random().toString(36).slice(2, 8), []);
  let input;
  if (type === 'textarea') {
    input = (
      <textarea id={id} className="lv-input" rows={rows || 4} value={value || ''} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)} />
    );
  } else if (type === 'select') {
    input = (
      <select id={id} className="lv-input" value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">—</option>
        {(options || []).map((o) => {
          const val = typeof o === 'string' ? o : o.value;
          const lab = typeof o === 'string' ? o : o.label;
          return <option key={val} value={val}>{lab}</option>;
        })}
      </select>
    );
  } else if (type === 'checkbox') {
    input = (
      <input id={id} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
    );
  } else {
    input = (
      <input id={id} className="lv-input" type={type} value={value === undefined || value === null ? '' : value}
        placeholder={placeholder} onChange={(e) => onChange(type === 'number' ? e.target.value : e.target.value)} />
    );
  }
  return (
    <label className="lv-field" htmlFor={id} style={width ? { width } : undefined}>
      <span className="lv-field__label">{label}</span>
      {input}
      {hint ? <span className="lv-field__hint">{hint}</span> : null}
    </label>
  );
}

/* A JSON editor that tolerates half-typed input: the caller gets the text and
 * decides when to parse, so a stray keystroke cannot wipe the field. */
function JsonField({ label, value, onChange, rows = 8, hint }) {
  let bad = false;
  if ((value || '').trim()) {
    try {
      JSON.parse(value);
    } catch (e) {
      bad = true;
    }
  }
  return (
    <div className={'lv-jsonfield' + (bad ? ' is-bad' : '')}>
      <Field label={label} value={value} onChange={onChange} type="textarea" rows={rows} hint={hint} />
      {bad ? <div className="lv-jsonfield__warn">not valid JSON yet</div> : null}
    </div>
  );
}

function Json({ data, collapsed }) {
  const [open, setOpen] = useState(!collapsed);
  if (data === null || data === undefined) return null;
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  const lines = text.split('\n').length;
  return (
    <div className="lv-json">
      {lines > 24 ? (
        <button className="lv-json__toggle" type="button" onClick={() => setOpen(!open)}>
          {open ? '▾' : '▸'} {lines} lines
        </button>
      ) : null}
      {open ? <pre>{text}</pre> : null}
    </div>
  );
}

function Err({ error }) {
  if (!error) return null;
  return <div className="lv-err">{error}</div>;
}

function Spinner({ on, label }) {
  if (!on) return null;
  return <span className="lv-spin">{label || 'working'}…</span>;
}

function Badge({ children, tone = 'neutral' }) {
  return <span className={'lv-badge lv-badge--' + tone}>{children}</span>;
}

function Section({ title, subtitle, children, actions }) {
  return (
    <section className="lv-section">
      <header className="lv-section__head">
        <div>
          <h3>{title}</h3>
          {subtitle ? <p className="lv-section__sub">{subtitle}</p> : null}
        </div>
        {actions ? <div className="lv-section__actions">{actions}</div> : null}
      </header>
      <div className="lv-section__body">{children}</div>
    </section>
  );
}

function Table({ columns, rows, onRowClick, empty }) {
  if (!rows || !rows.length) return <p className="lv-empty">{empty || 'nothing yet'}</p>;
  return (
    <div className="lv-tablewrap">
      <table className="lv-table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || r._id || i} onClick={onRowClick ? () => onRowClick(r) : undefined}
              className={onRowClick ? 'is-click' : undefined}>
              {columns.map((c) => <td key={c.key}>{c.render ? c.render(r) : fmt(r[c.key])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function fmt(v) {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(4);
  if (Array.isArray(v)) return v.map(fmt).join(', ');
  if (typeof v === 'object') return JSON.stringify(v);
  const s = String(v);
  return s.length > 90 ? s.slice(0, 88) + '…' : s;
}

function Tabs({ tabs, active, onChange }) {
  return (
    <div className="lv-tabs">
      {tabs.map((t) => (
        <button key={t.id} type="button" className={'lv-tab' + (active === t.id ? ' is-on' : '')}
          onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* Build a form control from a marketplace field definition, so a profile form
 * follows whatever the config declares rather than a hardcoded field list. */
function SchemaField({ def, value, onChange }) {
  const type = (def.type || 'text').toLowerCase();
  const label = def.label || def.name;
  if (type === 'select' && def.options) {
    return <Field label={label} value={value} onChange={onChange} type="select" options={def.options}
      hint={def.required ? 'required' : undefined} />;
  }
  if (type === 'multi_select' && def.options) {
    const selected = Array.isArray(value) ? value : [];
    return (
      <div className="lv-field">
        <span className="lv-field__label">{label}{def.required ? ' *' : ''}</span>
        <div className="lv-checks">
          {def.options.map((o) => (
            <label key={o} className="lv-check">
              <input type="checkbox" checked={selected.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...selected, o] : selected.filter((x) => x !== o))} />
              {o}
            </label>
          ))}
        </div>
      </div>
    );
  }
  if (type === 'rich_text' || type === 'long_text') {
    return <Field label={label} value={value} onChange={onChange} type="textarea" rows={4}
      hint={def.required ? 'required' : undefined} />;
  }
  if (type === 'number') {
    return <Field label={label} value={value} onChange={(v) => onChange(v === '' ? '' : Number(v))} type="number"
      hint={def.required ? 'required' : undefined} />;
  }
  if (type === 'boolean') {
    return <Field label={label} value={value} onChange={onChange} type="checkbox" />;
  }
  return <Field label={label} value={value} onChange={onChange}
    hint={def.required ? 'required' : def.type !== 'text' ? def.type : undefined} />;
}

window.LiveUI = { useCall, Btn, Field, JsonField, Json, Err, Spinner, Badge, Section, Table, Tabs, SchemaField, fmt };
})();
