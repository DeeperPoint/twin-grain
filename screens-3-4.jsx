// Profile screen — capabilities, equipment, CommonContext.
//
// The Dashboard that used to share this file is merged into Screen_Matches.

/* The participant's own identity row: generated mark, name, role, callsign.
 *
 * The mark is a drawing derived from the profile's id, not a photograph, and
 * the caption says so. A synthetic population that presented invented
 * businesses behind photorealistic premises would be claiming something it
 * cannot support, and the one place a viewer looks to judge whether a
 * participant is real is exactly this card. */
function ProfileIdentity({ p }) {
  if (!p) return null;
  const [broken, setBroken] = React.useState(false);
  const src = p.avatar && !broken ? p.avatar : null;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22,
      padding: '12px 14px', background: 'var(--paper)', border: '1px solid var(--line)',
    }}>
      {src ? (
        <img src={src} alt="" width={64} height={64} onError={() => setBroken(true)}
             style={{ display: 'block', border: '1px solid var(--line)', flexShrink: 0 }} />
      ) : (
        <div aria-hidden="true" style={{
          width: 64, height: 64, flexShrink: 0, border: '1px dashed var(--line)',
          display: 'grid', placeItems: 'center', color: 'var(--ink-3)', fontSize: 10,
        }} className="mono">none</div>
      )}
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 16, fontWeight: 600 }}>{p.name}</div>
        <div className="mono" style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 3 }}>
          {p.role} · {p.callsign}
        </div>
        <div className="mono" style={{ fontSize: 10, color: 'var(--ink-3)', marginTop: 4 }}>
          {src ? 'generated identity mark · not a photograph' : 'no image published on this profile'}
        </div>
      </div>
    </div>
  );
}

function Screen3_Profile({ role, ksOn, onToggleKS, onNext, activeTab }) {
  const p = PROFILES[role];
  if (activeTab === 'equipment')  return <div className="mf-screen-inner"><ProfileExtras_Equipment role={role} /></div>;
  if (activeTab === 'knowledge')  return <ProfileKnowledge role={role} ksOn={ksOn} onToggleKS={onToggleKS} />;

  // default: capabilities
  return (
    <div className="mf-screen-inner">
      <ProfileIdentity p={p} />
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 28 }}>
        <div>
          <div className="mono-lbl" style={{ marginBottom: 8 }}>§ 3.1 · Capabilities</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', border: '1px solid var(--line)', marginBottom: 22 }}>
            {[
              ['Processes', p.processes.join(' · ')],
              ['Materials', p.materials.join(' · ')],
              ['Work envelope', p.envelope],
              ['Tolerance', p.tolerance],
            ].map(([k, v], i) => (
              <div key={k} style={{
                padding: '12px 14px',
                borderRight: i % 2 === 0 ? '1px solid var(--line)' : 'none',
                borderBottom: i < 2 ? '1px solid var(--line)' : 'none',
                background: 'var(--paper)',
              }}>
                <div className="mono-lbl" style={{ marginBottom: 4 }}>{k}</div>
                <div className="mono" style={{ fontSize: 12.5 }}>{v}</div>
              </div>
            ))}
          </div>

          {/* Pointed at a CERTIFICATIONS tab that no longer exists — it held
              these same two rows, which is why it went. */}
          <div className="mono-lbl" style={{ marginBottom: 8 }}>§ 3.2 · Certifications</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 22 }}>
            {p.certifications.map(c => (
              <span key={c} className="chip ghost" style={{ fontSize: 11 }}>
                <svg width="10" height="10" viewBox="0 0 10 10" style={{ marginRight: 2 }}>
                  <path d="M2 5 L4 7 L8 3" stroke="currentColor" strokeWidth="1.4" fill="none" />
                </svg>{c}
              </span>
            ))}
          </div>

          <div className="mono-lbl" style={{ marginBottom: 8 }}>§ 3.3 · Constraints & commercial</div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.7 }}>
            {p.constraints.map(c => <li key={c}>{c}</li>)}
            {/* Scripted commercial terms. A live twin publishes whatever its own
                config declares, so these machining-specific lines are suppressed
                rather than shown against someone else's market. */}
            {!(window.TWIN_META && window.TWIN_META.live) && (
              <React.Fragment>
                <li>Preferred engagement: recurring programs ≥ 6 months</li>
                <li>Min batch: 4 units · max batch: 500 units without re-quote</li>
                <li>Consignment material accepted on AS9100 programs</li>
              </React.Fragment>
            )}
            {(window.TWIN_META && window.TWIN_META.live && !p.constraints.length)
              ? <li style={{ color: 'var(--ink-3)' }}>No commercial terms published on this profile.</li>
              : null}
          </ul>

          <div style={{ marginTop: 22, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            {((window.TWIN_META && window.TWIN_META.live)
              ? [
                // A showcase persona is anonymous by design — it carries no contacts.
                ['Owner', 'Not published', 'synthetic participant'],
                ['Callsign', p.callsign, 'derived from profile id'],
                ['Source', (window.TWIN_META.market || 'twin'), 'showcase cache'],
              ]
              : [
                ['Owner',    'Joana Mendes', 'ops@ardent-pw.com'],
                ['Backup',   'R. Kowalski',  'qa@ardent-pw.com'],
                ['Escrow',   'Brex Treasury', 'acct ••••4182'],
              ]).map(([k, who, extra]) => (
              <div key={k} style={{ padding: '10px 12px', background: 'var(--paper)', border: '1px solid var(--line)' }}>
                <div className="mono-lbl">{k}</div>
                <div style={{ fontSize: 13, fontWeight: 500, marginTop: 2 }}>{who}</div>
                <div className="mono" style={{ fontSize: 10, color: 'var(--ink-3)', marginTop: 2 }}>{extra}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <div className="card-head">
              <span className="mono-lbl">Capacity · next 90d</span>
              <span style={{ flex: 1 }} />
              <span className="chip ghost">confidential</span>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 8 }}>
                <span className="mono" style={{ fontSize: 24, fontWeight: 500 }}>{p.capacity.current}%</span>
                <span className="mono-lbl">committed · {p.capacity.pipeline}% w/ pipeline</span>
              </div>
              <div style={{ height: 8, background: 'var(--paper-3)', marginBottom: 8, position: 'relative' }}>
                <div style={{ position: 'absolute', inset: 0, width: `${p.capacity.current}%`, background: 'linear-gradient(90deg, var(--ok), var(--warn) 80%, var(--miss))' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 0, fontSize: 10, fontFamily: 'var(--mono)', color: 'var(--ink-3)' }}>
                <div>May · 71%</div><div>Jun · 68%</div><div>Jul · 54%</div>
              </div>
            </div>
          </div>

          <div style={{
            padding: '14px 16px',
            background: ksOn ? 'var(--accent-soft)' : 'var(--paper-2)',
            border: `1px solid ${ksOn ? 'rgba(194,65,12,0.3)' : 'var(--line)'}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div onClick={onToggleKS} style={{
                width: 40, height: 22, borderRadius: 11,
                background: ksOn ? 'var(--accent)' : 'var(--ink-4)',
                position: 'relative', cursor: 'pointer', flexShrink: 0,
                transition: 'background 200ms',
              }}>
                <div style={{
                  position: 'absolute', top: 3, left: 3,
                  width: 16, height: 16, background: '#fff', borderRadius: '50%',
                  transform: ksOn ? 'translateX(18px)' : 'translateX(0)',
                  transition: 'transform 200ms',
                }} />
              </div>
              <div>
                <div className="mono" style={{ fontSize: 12, fontWeight: 600 }}>CommonContext</div>
                <div style={{ fontSize: 11, color: 'var(--ink-3)' }}>
                  {ksOn ? 'ON · 2 prompts in flight' : 'OFF · baseline only'}
                </div>
              </div>
            </div>
          </div>

          <div style={{ background: 'var(--paper)', border: '1px solid var(--line)', padding: 12 }}>
            <div className="mono-lbl" style={{ marginBottom: 8 }}>Last 5 changes</div>
            {((window.TWIN_META && window.TWIN_META.live && window.TWIN_TABS)
              ? (() => {
                // The twin records what happened to it, so this is that record:
                // the profile's own trail where readable, the market's otherwise.
                const slot = (window.TWIN_TABS.slots || {})[role];
                const events = (slot && slot.events) || window.TWIN_TABS.activity || [];
                if (!events.length) return [['—', 'nothing recorded yet']];
                return events.slice(0, 5).map((e) => [
                  String(e.created_at || '').slice(11, 16) || '—',
                  e.event + (e.detail ? ' · ' + String(e.detail).slice(0, 40) : ''),
                ]);
              })()
              : [
                ['08:12', 'twin.sync'],
                ['07:40', 'ks.apply · surface finish'],
                ['Yday', 'profile.update · new asset M-04'],
                ['Yday', 'cert.verify · AS9100D rev D'],
                ['3d ago','capacity.adjust · Q3 62%'],
              ]).map(([t, e], i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '54px 1fr', fontFamily: 'var(--mono)', fontSize: 10.5, padding: '4px 0', borderBottom: i < 4 ? '1px dashed var(--line)' : 'none', color: 'var(--ink-3)' }}>
                <span>{t}</span><span style={{ color: 'var(--ink-2)' }}>{e}</span>
              </div>
            ))}
          </div>

          {/* Said "Continue to dashboard" — the Dashboard is merged into
              Matches, which is where onNext has always pointed. */}
          <button className="mf-btn primary" onClick={onNext}>See the matches →</button>
        </div>
      </div>
    </div>
  );
}

function ProfileKnowledge({ role, ksOn, onToggleKS }) {
  const p = PROFILES[role];
  return (
    <div className="mf-screen-inner">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 28 }}>
        <div>
          <div className="mono-lbl" style={{ marginBottom: 10 }}>Active prompts</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
            {p.incomplete.map(item => (<KnowledgePrompt key={item.field} item={item} />))}
          </div>
          <div className="mono-lbl" style={{ marginBottom: 10 }}>Ontology grounding · domain classes</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {(((window.TWIN_META && window.TWIN_META.live && window.TWIN_TABS)
              ? (() => {
                // Derived from the participant's own published values, so the
                // grounding shown is this market's vocabulary, not machining's.
                const slot = (window.TWIN_TABS.slots || {})[role];
                const fields = (slot && slot.persona && slot.persona.fields) || {};
                const out = [];
                Object.entries(fields).forEach(([k, v]) => {
                  const vals = Array.isArray(v) ? v : [v];
                  vals.forEach((item) => {
                    if (typeof item === 'number') { out.push(k + '.' + item); return; }
                    const slug = String(item || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 22);
                    if (slug && slug.length > 1) out.push(k.replace(/_/g, '-') + '.' + slug);
                  });
                });
                return out.slice(0, 18);
              })()
              : ['aerospace.fasteners','aerospace.brackets','mil.airframe','medical.orthopedic','process.5-axis','process.wire-edm','material.inconel-718','material.ti-6al-4v','tolerance.tight','tolerance.moderate','finish.ra32','finish.ra16','cert.as9100','cert.itar','cert.nadcap','inspection.cmm','inspection.scan','inspection.fai'])).map(t => (
              <span key={t} className="mono" style={{ fontSize: 10, padding: '3px 7px', background: 'var(--paper-2)', border: '1px solid var(--line)', color: 'var(--ink-2)' }}>{t}</span>
            ))}
          </div>
        </div>
        <div>
          <div style={{ padding: '14px 16px', background: ksOn ? 'var(--accent-soft)' : 'var(--paper-2)', border: `1px solid ${ksOn ? 'rgba(194,65,12,0.3)' : 'var(--line)'}` }}>
            <div className="mono-lbl" style={{ marginBottom: 8 }}>Toggle enhancement</div>
            <div onClick={onToggleKS} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <div style={{ width: 40, height: 22, borderRadius: 11, background: ksOn ? 'var(--accent)' : 'var(--ink-4)', position: 'relative' }}>
                <div style={{ position: 'absolute', top: 3, left: 3, width: 16, height: 16, background: '#fff', borderRadius: '50%', transform: ksOn ? 'translateX(18px)' : 'translateX(0)', transition: 'transform 200ms' }} />
              </div>
              <span style={{ fontSize: 12 }}>{ksOn ? 'ON · enhanced' : 'OFF · baseline'}</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 8, lineHeight: 1.5 }}>
              Enhanced profiles unlock additional match signals without exposing proprietary data.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Screen 4 — Dashboard -------------------------------------

Object.assign(window, { Screen3_Profile, ProfileKnowledge });
