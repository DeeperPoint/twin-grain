// Tab views shared by the Profile, Matches and Deal screens.

// Live data for the sub-tabs, or null when the scripted walkthrough is running.
const TABS_LIVE = () => (window.TWIN_META && window.TWIN_META.live ? (window.TWIN_TABS || null) : null);

// Some panels have no endpoint behind them yet. Against a live twin they say so
// rather than showing scripted rows that would read as this market's data.
function NoSourceYet({ what, needs }) {
  return (
    <div style={{ border: '1px dashed var(--line-2)', padding: '18px 20px', background: 'var(--paper)' }}>
      <div className="mono-lbl" style={{ color: 'var(--ink-3)' }}>not wired</div>
      <div style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 6, lineHeight: 1.6, maxWidth: '72ch' }}>
        {what} is scripted in this prototype. The twin has no endpoint to read it from — {needs} would have to
        be built first, so it is left blank here rather than filled with invented rows.
      </div>
    </div>
  );
}

// The live slot for a role, falling back to whichever slot the twin filled —
// two panels are rendered without a role prop.
function liveSlot(role) {
  const live = TABS_LIVE();
  if (!live) return null;
  if (role && live.slots[role]) return live.slots[role];
  const first = Object.keys(live.slots)[0];
  return first ? live.slots[first] : null;
}

// The deal tabs need a signed-in session and an open deal; the anonymous
// walkthrough has neither, and saying which is missing is more useful than a
// scripted approval chain.
function DealNeeds({ section, deals }) {
  const signedIn = !!(deals && deals.authenticated);
  const missing = signedIn
    ? 'You are signed in, but no deal has been opened yet.'
    : 'This walkthrough is running anonymously on the showcase cache, which has no deals in it.';
  // Each state has one thing that would resolve it, so offer that rather than
  // describing it: signing in and opening a deal are both single API calls.
  const action = signedIn
    ? { label: 'Open a deal →', run: () => window.TwinActions.openDeal() }
    : { label: 'Sign in as a participant →', run: () => window.TwinActions.signIn() };
  return (
    <div style={{ border: '1px dashed var(--line-2)', padding: '18px 20px', background: 'var(--paper)' }}>
      <div className="mono-lbl" style={{ color: 'var(--ink-3)' }}>needs a deal</div>
      <div style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 6, lineHeight: 1.6, maxWidth: '72ch' }}>
        {section} comes from a real deal. {missing}
      </div>
      <button className="mf-btn sm primary" style={{ marginTop: 12 }} onClick={action.run}>
        {action.label}
      </button>
    </div>
  );
}

function Tabs({ tabs, active, onChange }) {
  return (
    <div className="mf-tabs" role="tablist">
      {tabs.map(t => (
        <div key={t.key}
          data-tab={t.key}
          data-tab-count={t.count === undefined ? '' : String(t.count)}
          className={`tab ${active === t.key ? 'active' : ''}`}
          onClick={() => onChange(t.key)}
          role="tab"
          tabIndex={0}
          aria-selected={active === t.key}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(t.key); } }}>
          {t.label}
          {t.count !== undefined && <span className="ct">{t.count}</span>}
        </div>
      ))}
    </div>
  );
}

function ProfileExtras_Equipment({ role }) {
  const live = TABS_LIVE();
  if (live && live.slots[role]) {
    // A twin's assets are whatever its config declares, so this becomes the
    // declared-field sheet: what this participant publishes, and what it does not.
    const slot = live.slots[role];
    const fields = (slot.persona && slot.persona.fields) || {};
    const schema = slot.schema || [];
    const names = Array.from(new Set([...schema.map((f) => f.name), ...Object.keys(fields)]));
    const def = (n) => schema.find((f) => f.name === n) || {};
    const has = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);
    return (
      <table className="data-tbl">
        <thead>
          <tr><th style={{ width: 170 }}>Field</th><th>Published value</th><th style={{ width: 110 }}>Type</th>
            <th style={{ width: 90 }}>Required</th><th style={{ width: 110 }}>Status</th></tr>
        </thead>
        <tbody>
          {names.map((n) => {
            const v = fields[n];
            const filled = has(v);
            return (
              <tr key={n}>
                <td className="mono" style={{ color: 'var(--ink)', fontWeight: 500 }}>{n}</td>
                <td style={{ color: filled ? 'var(--ink)' : 'var(--ink-3)' }}>
                  {filled ? (Array.isArray(v) ? v.join(', ') : String(v)) : 'not published'}
                </td>
                <td className="mono" style={{ fontSize: 11 }}>{def(n).type || '—'}</td>
                <td className="mono" style={{ fontSize: 11 }}>{def(n).required ? 'yes' : '—'}</td>
                {/* This column tests whether the field is filled, which is not the
                    same as whether the contract scores it — company_name is published
                    and scored by nothing, spec_sheets is scored by nothing either way.
                    Label it as what it measures. */}
                <td>{filled
                  ? <span className="chip ok">published</span>
                  : <span className="chip warn">not published</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }
  const equip = {
    shop: [
      ['M-04', 'Mazak Integrex i-500 (5-axis)',  'Milling',  'Inconel, Ti, SS', '38%', 'operational'],
      ['M-02', 'Mazak VC-500A/5X',                'Milling',  'Aluminum, SS',    '71%', 'operational'],
      ['M-07', 'DMG Mori NLX 2500',               'Turning',  'SS, Ti',          '42%', 'operational'],
      ['M-11', 'Makino U6 (Wire EDM)',            'EDM',      'Inconel, Ti',     '28%', 'operational'],
      ['M-03', 'Mitsubishi MV1200R (Wire EDM)',   'EDM',      'SS, Al',          '12%', 'scheduled maint'],
      ['I-01', 'Zeiss Contura CMM',               'Inspect',  'All metallic',    '55%', 'operational'],
    ],
    buyer: [
      ['PL-A',  'Production line A (aerospace)',    'Assembly', 'Inconel, Ti',     '84%', 'running'],
      ['PL-B',  'Production line B (prototype)',     'Assembly', 'Al, SS',          '52%', 'running'],
      ['CMM-1', 'In-house Zeiss Prismo',             'Inspect',  'All metallic',    '41%', 'operational'],
    ],
    inspector: [
      ['CMM-1', 'Zeiss Prismo Ultra (800×1200)',  'CMM',       '±0.0001"',         '71%', 'operational'],
      ['CMM-2', 'Mitutoyo Crysta-Apex (500×700)', 'CMM',       '±0.0002"',         '45%', 'operational'],
      ['SCN-1', 'GOM ATOS Q (blue light)',         'Scan',      '±0.002 mm vol',    '23%', 'operational'],
      ['CT-1',  'Nikon XT H 225 ST',               'CT',        'Int. features',    '12%', 'operational'],
    ],
  }[role] || [];
  return (
    <table className="data-tbl">
      <thead>
        <tr><th>ID</th><th>Asset</th><th>Class</th><th>Materials</th><th>Util</th><th>Status</th></tr>
      </thead>
      <tbody>
        {equip.map((e, i) => (
          <tr key={i}>
            <td className="mono">{e[0]}</td>
            <td style={{ color: 'var(--ink)', fontWeight: 500 }}>{e[1]}</td>
            <td>{e[2]}</td>
            <td style={{ color: 'var(--ink-3)', fontSize: 11.5 }}>{e[3]}</td>
            <td>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 60, height: 4, background: 'var(--paper-3)', position: 'relative' }}>
                  <div style={{
                    position: 'absolute', inset: 0, width: e[4],
                    background: parseInt(e[4]) > 80 ? 'var(--miss)' : parseInt(e[4]) > 50 ? 'var(--warn)' : 'var(--ok)',
                  }} />
                </div>
                <span className="mono" style={{ fontSize: 11 }}>{e[4]}</span>
              </div>
            </td>
            <td>
              {e[5] === 'operational' && <span className="chip ok">{e[5]}</span>}
              {e[5] === 'running' && <span className="chip ok">{e[5]}</span>}
              {e[5] === 'scheduled maint' && <span className="chip warn">{e[5]}</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DashboardExtras_Candidates({ role }) {
  const slot = liveSlot(role);
  if (slot) {
    const matches = slot.matches || [];
    const name = (m) => {
      const f = m.fields || {};
      const k = ['farm_name', 'org_name', 'shop_name', 'company_name', 'name'].find((x) => f[x]);
      return k ? String(f[k]) : '—';
    };
    const part = (m, key) => {
      const b = m.score_breakdown || m.breakdown;
      return b && b[key] !== undefined ? Number(b[key]).toFixed(3) : '—';
    };
    if (!matches.length) {
      return <NoSourceYet what="The candidate list" needs="a precompute run for this participant type" />;
    }
    return (
      <table className="data-tbl">
        <thead>
          <tr><th style={{ width: 120 }}>CP</th><th style={{ width: 90 }}>Type</th><th>Counterparty</th>
            <th style={{ width: 130 }}>Confidence</th><th style={{ width: 80 }}>Vector</th>
            <th style={{ width: 90 }}>Fields</th><th style={{ width: 100 }}>Status</th></tr>
        </thead>
        <tbody>
          {matches.map((m, i) => {
            const pct = Math.round((m.score || 0) * 100);
            return (
              <tr key={m.candidate_profile_id || i}>
                <td className="mono"><span className="redacted">{String(m.candidate_profile_id || '').slice(0, 6)}</span></td>
                <td>{m.candidate_participant_type || '—'}</td>
                <td style={{ color: 'var(--ink)', fontWeight: 500 }}>{name(m)}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 48, height: 4, background: 'var(--paper-3)', position: 'relative' }}>
                      <div style={{
                        position: 'absolute', inset: 0, width: `${pct}%`,
                        background: pct >= 80 ? 'var(--ok)' : pct >= 60 ? 'var(--warn)' : 'var(--miss)',
                      }} />
                    </div>
                    <span className="mono" style={{ fontSize: 11 }}>{pct}</span>
                  </div>
                </td>
                <td className="mono" style={{ fontSize: 11 }}>{part(m, 'vector')}</td>
                <td className="mono" style={{ fontSize: 11 }}>{window.ScoreShape.cell(m)}</td>
                <td><span className="chip info">cached</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }
  const rows = [
    ['MF-2026-04-0412', 'BU-2208', 'Buyer',  12, 'Inconel 718', 'AS9102 FAI', 83, 'cleared',   '02m ago'],
    ['MF-2026-04-0388', 'BU-1002', 'Buyer',  6,  'Ti-6Al-4V',   'FAI optional', 68, 'queued',   '14m ago'],
    ['MF-2026-04-0361', 'BU-3390', 'Buyer',  24, '17-4 PH SS',  'CMM + PPAP',   62, 'queued',   '47m ago'],
    ['MF-2026-04-0340', 'BU-0055', 'Buyer',  4,  'A286',        'AS9102 FAI',   58, 'review',   '1h ago'],
    ['MF-2026-04-0321', 'BU-0117', 'Buyer',  18, 'Inconel 625', 'Ra 16',        54, 'reject · finish', '2h ago'],
    ['MF-2026-04-0308', 'BU-4409', 'Buyer',  2,  'SS 304',       '—',           41, 'reject · cert',   '3h ago'],
  ];
  return (
    <table className="data-tbl">
      <thead>
        <tr>
          <th>Match ID</th><th>CP</th><th>Type</th><th>Qty</th><th>Material</th><th>Inspection</th>
          <th>Confidence</th><th>Status</th><th>Since</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <td className="mono" style={{ color: 'var(--ink)' }}>{r[0]}</td>
            <td className="mono"><span className="redacted">{r[1]}</span></td>
            <td>{r[2]}</td>
            <td className="mono">{r[3]}</td>
            <td>{r[4]}</td>
            <td style={{ color: 'var(--ink-3)', fontSize: 11.5 }}>{r[5]}</td>
            <td>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 48, height: 4, background: 'var(--paper-3)', position: 'relative' }}>
                  <div style={{
                    position: 'absolute', inset: 0, width: `${r[6]}%`,
                    background: r[6] >= 80 ? 'var(--ok)' : r[6] >= 60 ? 'var(--warn)' : 'var(--miss)',
                  }} />
                </div>
                <span className="mono" style={{ fontSize: 11 }}>{r[6]}</span>
              </div>
            </td>
            <td>
              {r[7] === 'cleared' && <span className="chip ok">{r[7]}</span>}
              {r[7] === 'queued' && <span className="chip info">{r[7]}</span>}
              {r[7] === 'review' && <span className="chip warn">{r[7]}</span>}
              {r[7].startsWith('reject') && <span className="chip miss">{r[7]}</span>}
            </td>
            <td className="mono" style={{ fontSize: 10, color: 'var(--ink-3)' }}>{r[8]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---- Match extras ----
function MatchExtras_Provenance({ role }) {
  const live = TABS_LIVE();
  const slot = liveSlot(role);
  const match = slot && slot.matches && slot.matches[0];
  const b = (match && (match.score_breakdown || match.breakdown)) || null;

  const nodes = slot ? [
    {
      step: '01', label: 'ClientSynth', sub: 'synthetic population, watermarked',
      detail: live.market.personas + ' participants across '
        + live.market.types.map((t) => t.label || t.slug).join(' + ') + '; every record signed at export.',
    },
    {
      step: '02', label: 'CommonContext', sub: 'reference library',
      detail: slot.qa.length
        ? slot.qa.length + ' cached answers for this participant type, each carrying its citations.'
        : 'No cached answers for this type yet.',
    },
    {
      step: '03', label: 'Cosolvent', sub: 'bidirectional matching',
      detail: b
        ? 'Scored ' + Number(match.score).toFixed(3) + '. ' + window.ScoreShape.sentence(b)
        : 'No cached match for this persona.',
    },
    {
      step: '04', label: 'MarketForge', sub: 'showcase cache',
      detail: (live.market.matchSets !== null
        ? live.market.matchSets + ' match sets precomputed market-wide, ' + live.market.sampledPairs
          + ' pairings loaded here'
        : live.market.sampledPairs + ' pairings loaded')
        + '. These screens read the cache, so a visitor '
        + 'costs no model calls and needs no account.',
    },
  ] : [
    { step: '01', label: 'ClientSynth',  sub: 'v3.2 · synthetic twin population', detail: '12,478 entities · 342 Δ since 04:00' },
    { step: '02', label: 'CommonContext', sub: 'v2.1 · domain grounding',          detail: '47 ontology classes · 1,840 prompts' },
    { step: '03', label: 'Cosolvent',    sub: 'v7.4 · bidirectional matching',    detail: '2.4M pair evaluations · 8.2s walltime' },
    { step: '04', label: 'MarketForge',  sub: 'orchestrator',                     detail: 'Render · narrate · gate identity' },
  ];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0, border: '1px solid var(--line)' }}>
      {nodes.map((n, i) => (
        <div key={n.step} style={{
          padding: '14px 16px',
          borderRight: i < 3 ? '1px solid var(--line)' : 'none',
          background: 'var(--paper)',
          position: 'relative',
        }}>
          <div className="mono-lbl" style={{ color: 'var(--accent)' }}>step {n.step}</div>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 17, marginTop: 4, letterSpacing: '-0.005em' }}>{n.label}</div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--ink-3)', marginTop: 4 }}>{n.sub}</div>
          <div style={{ fontSize: 11.5, color: 'var(--ink-2)', marginTop: 8, lineHeight: 1.55 }}>{n.detail}</div>
          {i < 3 && (
            <span style={{
              position: 'absolute', right: -8, top: '50%', transform: 'translateY(-50%)',
              background: 'var(--paper)', border: '1px solid var(--line)', width: 16, height: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-3)', zIndex: 1,
            }}>→</span>
          )}
        </div>
      ))}
    </div>
  );
}

function MatchExtras_Ledger({ role }) {
  const live = TABS_LIVE();
  if (live) {
    const slot = liveSlot(role);
    const rows = (slot && slot.ledger) || [];
    const runs = live.runs || [];
    if (!rows.length) {
      return <NoSourceYet what="The match ledger" needs="a precompute run for this persona" />;
    }
    const runLabel = (id) => {
      const i = runs.findIndex((r) => r.run_id === id);
      return i === -1 ? String(id || '').slice(0, 8) : 'run ' + (runs.length - i);
    };
    const part = (r, k) => (r.score_breakdown && r.score_breakdown[k] !== undefined
      ? Number(r.score_breakdown[k]).toFixed(3) : '—');
    return (
      <div>
        <div style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 10 }}>
          {rows.length} scored pairing(s) across {runs.length} precompute run(s). The cache holds only the
          latest result; these rows are what make a change in a score visible.
        </div>
        <table className="data-tbl">
          <thead>
            <tr><th style={{ width: 180 }}>Scored at</th><th style={{ width: 90 }}>Run</th>
              <th style={{ width: 60 }}>Rank</th><th>Counterparty</th>
              <th style={{ width: 90 }}>Score</th><th style={{ width: 80 }}>Vector</th>
              <th style={{ width: 90 }}>Fields</th></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td className="mono" style={{ color: 'var(--ink-3)' }}>{String(r.scored_at || '').replace('T', ' ').slice(0, 19)}</td>
                <td className="mono">{runLabel(r.run_id)}</td>
                <td className="mono">{r.rank}</td>
                <td className="mono"><span className="redacted">{String(r.candidate_profile_id || '').slice(0, 8)}</span></td>
                <td className="mono">{Number(r.score || 0).toFixed(3)}</td>
                <td className="mono" style={{ fontSize: 11 }}>{part(r, 'vector')}</td>
                <td className="mono" style={{ fontSize: 11 }}>{window.ScoreShape.cell(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const entries = [
    ['08:04:55.004', 'propose',  'cosolvent.v7', 'Candidate pair (MS-0417 ↔ BU-████) queued for eval'],
    ['08:04:55.128', 'gather',   'twin.read',    'Loaded 214 signals from both sides'],
    ['08:04:55.491', 'score',    'cosolvent.v7', 'Per-signal scoring · 14 signals weighted'],
    ['08:04:55.702', 'aggregate','cosolvent.v7', 'Mutual confidence: 83/100'],
    ['08:04:55.812', 'threshold','policy.v2',    'Above publish-threshold (70) — surfacing'],
    ['08:04:55.904', 'narrate',  'cosolvent.v7', 'Narrative generated, 3 paragraphs, 187 tokens'],
    ['08:04:56.001', 'gate',     'identity.v1',  'Identity withheld pending mutual opt-in'],
    ['08:04:56.078', 'surface',  'marketforge',  'Delivered to MS-0417 inbox'],
  ];
  return (
    <table className="data-tbl">
      <thead>
        <tr><th>Timestamp</th><th>Phase</th><th>Actor</th><th>Detail</th></tr>
      </thead>
      <tbody>
        {entries.map((e, i) => (
          <tr key={i}>
            <td className="mono" style={{ color: 'var(--ink-3)', width: 130 }}>{e[0]}</td>
            <td><span className="chip accent" style={{ fontSize: 9 }}>{e[1]}</span></td>
            <td className="mono" style={{ width: 140 }}>{e[2]}</td>
            <td>{e[3]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ---- Deal extras ----
function DealExtras_Approvals() {
  const live = TABS_LIVE();
  if (live) {
    const deal = (live.deals.items || [])[0];
    if (!deal) return <DealNeeds section="The approval chain" deals={live.deals} />;
    const versions = deal.versions || deal.story_versions || [];
    const latest = versions.length ? versions[versions.length - 1] : null;
    const acks = (latest && (latest.acknowledgements || latest.acknowledgments || latest.required_acknowledgers)) || [];
    return (
      <table className="data-tbl">
        <thead><tr><th style={{ width: 200 }}>Party</th><th style={{ width: 160 }}>State</th><th>Detail</th></tr></thead>
        <tbody>
          <tr>
            <td className="mono">deal</td>
            <td><span className="chip info">{deal.status || '—'}</span></td>
            <td>{versions.length} story version(s) · stage {deal.stage || '—'}</td>
          </tr>
          {(Array.isArray(acks) ? acks : []).map((a, i) => (
            <tr key={i}>
              <td className="mono">{a.user_id || a.party || a.role || 'party ' + (i + 1)}</td>
              <td>{a.acknowledged || a.status === 'acknowledged'
                ? <span className="chip ok">acknowledged</span>
                : <span className="chip warn">awaiting</span>}</td>
              <td style={{ color: 'var(--ink-3)' }}>{a.note || a.type || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  const steps = [
    { who: 'Requestor',           name: 'Ardent · J. Mendes (Ops)',       when: '2026-04-22 08:14', status: 'signed' },
    { who: 'Quality approver',    name: 'Ardent · R. Kowalski (QA)',      when: '2026-04-22 09:02', status: 'signed' },
    { who: 'Buyer procurement',   name: 'Helios · L. Park (Procurement)', when: '2026-04-22 10:45', status: 'pending' },
    { who: 'Buyer quality',       name: 'Helios · A. Sato (Quality)',     when: '—',                 status: 'queued' },
    { who: 'Escrow (MarketForge)',name: 'Automated · escrow.v3',          when: '—',                 status: 'armed' },
  ];
  return (
    <div style={{ border: '1px solid var(--line)' }}>
      {steps.map((s, i) => (
        <div key={i} style={{
          display: 'grid', gridTemplateColumns: '36px 1fr 1fr 140px 120px',
          gap: 14, padding: '12px 14px', alignItems: 'center',
          borderTop: i > 0 ? '1px solid var(--line)' : 'none',
          background: 'var(--paper)',
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: '50%',
            border: `1px solid ${s.status === 'signed' ? 'var(--ok)' : 'var(--line-2)'}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: s.status === 'signed' ? 'var(--ok-soft)' : 'var(--paper-2)',
            color: s.status === 'signed' ? 'var(--ok)' : 'var(--ink-4)',
            fontFamily: 'var(--mono)', fontSize: 11,
          }}>
            {s.status === 'signed' ? '✓' : i + 1}
          </div>
          <div>
            <div className="mono-lbl">{s.who}</div>
            <div style={{ fontSize: 13, marginTop: 2 }}>{s.name}</div>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--ink-3)' }}>
            {s.status === 'signed' && 'Countersigned via verified wallet. Hash recorded.'}
            {s.status === 'pending' && 'Notified. SLA 4h remaining before escalation.'}
            {s.status === 'queued' && 'Awaiting upstream approval.'}
            {s.status === 'armed' && 'Escrow will fire when all signatures collected.'}
          </div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--ink-3)' }}>{s.when}</div>
          <div>
            {s.status === 'signed' && <span className="chip ok">signed</span>}
            {s.status === 'pending' && <span className="chip warn">pending · 4h SLA</span>}
            {s.status === 'queued' && <span className="chip ghost">queued</span>}
            {s.status === 'armed' && <span className="chip info">armed</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

function DealExtras_Clauses() {
  const live = TABS_LIVE();
  if (live) {
    const deal = (live.deals.items || [])[0];
    if (!deal) return <DealNeeds section="The clause list" deals={live.deals} />;
    const versions = deal.versions || deal.story_versions || [];
    const latest = versions.length ? versions[versions.length - 1] : null;
    const issues = (latest && (latest.issues || latest.clauses)) || [];
    if (!issues.length) {
      return (
        <div style={{ border: '1px dashed var(--line-2)', padding: '18px 20px', background: 'var(--paper)' }}>
          <div className="mono-lbl" style={{ color: 'var(--ink-3)' }}>deal loaded · no clauses yet</div>
          <div style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 6, lineHeight: 1.6, maxWidth: '72ch' }}>
            This deal is at stage {deal.stage || '—'} with {versions.length} story version(s). Clauses appear
            once issues are raised and annotated on a version.
          </div>
        </div>
      );
    }
    return (
      <table className="data-tbl">
        <thead><tr><th style={{ width: 50 }}>#</th><th style={{ width: 150 }}>Issue</th><th>Position</th><th style={{ width: 130 }}>State</th></tr></thead>
        <tbody>
          {issues.map((c, i) => (
            <tr key={i}>
              <td className="mono" style={{ color: 'var(--accent)' }}>{String(i + 1).padStart(2, '0')}</td>
              <td style={{ fontWeight: 500 }}>{c.name || c.key || c.title || '—'}</td>
              <td style={{ color: 'var(--ink-2)' }}>{c.value || c.content || c.position || '—'}</td>
              <td><span className="chip ghost">{c.status || c.state || 'open'}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  const clauses = [
    ['01', 'Scope', 'Part numbers, drawing revs, quantity, material call-out', 'derived from buyer RFQ #RFQ-H-2201-44'],
    ['02', 'Quality', 'AS9102 FAI on first article; CMM dimensional + material cert', 'AS9100D aligned'],
    ['03', 'Delivery', '6-week lead time from PO; FOB Grand Rapids, MI', 'standard ground, insured'],
    ['04', 'Pricing', '$1,840/ea fixed for initial PO; volume tiers at 50/100/250', 'escalator tied to LME nickel'],
    ['05', 'Payment', 'Net 30 from acceptance; late fee 1.5% / month', 'ACH + wire both accepted'],
    ['06', 'Warranty', '12 months from delivery, workmanship + material', 'excludes consequential'],
    ['07', 'IP', 'Buyer retains all part-design IP; shop retains process IP', 'no joint IP'],
    ['08', 'Termination', 'For convenience w/ 30d notice; for cause w/ cure period', 'escrow returns unreleased funds'],
    ['09', 'Jurisdiction', 'Delaware law; AAA arbitration in New York', 'mutually agreed in twin'],
    ['10', 'Export', 'ITAR/EAR compliance; both parties US persons', 'verified pre-reveal'],
  ];
  return (
    <table className="data-tbl">
      <thead>
        <tr><th style={{ width: 30 }}>§</th><th style={{ width: 110 }}>Clause</th><th>Summary</th><th style={{ width: 220 }}>Source / note</th></tr>
      </thead>
      <tbody>
        {clauses.map((c, i) => (
          <tr key={i}>
            <td className="mono" style={{ color: 'var(--accent)' }}>{c[0]}</td>
            <td style={{ fontWeight: 500, color: 'var(--ink)' }}>{c[1]}</td>
            <td>{c[2]}</td>
            <td style={{ color: 'var(--ink-3)', fontSize: 11.5 }}>{c[3]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DealExtras_Risk() {
  const live = TABS_LIVE();
  if (live) {
    if (!live.deals.items.length) return <DealNeeds section="The risk register" deals={live.deals} />;
    const rows = live.deals.risks || [];
    if (!rows.length) {
      return (
        <div style={{ border: '1px dashed var(--line-2)', padding: '18px 20px', background: 'var(--paper)' }}>
          <div className="mono-lbl" style={{ color: 'var(--ok)' }}>nothing raised</div>
          <div style={{ fontSize: 13, color: 'var(--ink-2)', marginTop: 6, lineHeight: 1.6 }}>
            Every check passed on this deal's current state: the version is acknowledged, the instrument is
            complete, and no slot is waiting on anyone.
          </div>
        </div>
      );
    }
    return (
      <div>
        <div style={{ fontSize: 12, color: 'var(--ink-3)', marginBottom: 10 }}>
          Derived from the deal's own state each time it is read, so the register cannot drift from the deal.
        </div>
        {rows.map((r, i) => (
          <div key={i} style={{ border: '1px solid var(--line)', background: 'var(--paper)', padding: '12px 14px', marginBottom: 8 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
              <span className={'chip ' + (r.severity === 'high' ? 'miss' : r.severity === 'med' ? 'warn' : 'ghost')}>
                {r.severity}
              </span>
              <span style={{ fontWeight: 500 }}>{r.label}</span>
              <span className="mono-lbl" style={{ marginLeft: 'auto', color: 'var(--ink-4)' }}>{r.source}</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-2)', marginTop: 6 }}>{r.detail}</div>
            <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 4 }}>{r.mitigation}</div>
          </div>
        ))}
      </div>
    );
  }
  const risks = [
    { sev: 'low',  label: 'Capacity overlap',    desc: 'Q3 book at 62% with this deal — 28% headroom if pulled forward.', mit: 'Staging plan agreed; FAI slot pre-booked.' },
    { sev: 'low',  label: 'Material lead-time',   desc: 'Inconel 718 bar stock 3-week lead from MetalStock Inc.',          mit: 'Existing consignment covers first 8 of 12 parts.' },
    { sev: 'med',  label: 'Surface finish spec',  desc: 'Ra 32 μin preferred, Ra 16 on bearing surfaces.',                  mit: 'Finish pass validated on coupon; within capability.' },
    { sev: 'low',  label: 'Export compliance',    desc: 'ITAR article — both parties US persons, no foreign national access.', mit: 'Export control review on file.' },
    { sev: 'med',  label: 'Single-source',         desc: 'No back-up shop for this part number on buyer side.',              mit: 'Twin maintains shadow match (MS-2203) for continuity.' },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {risks.map((r, i) => (
        <div key={i} style={{
          display: 'grid', gridTemplateColumns: '70px 180px 1fr 1fr',
          gap: 14, padding: '12px 14px', alignItems: 'flex-start',
          background: 'var(--paper)', border: '1px solid var(--line)',
        }}>
          {r.sev === 'low' && <span className="chip ok">low</span>}
          {r.sev === 'med' && <span className="chip warn">medium</span>}
          {r.sev === 'high' && <span className="chip miss">high</span>}
          <div style={{ fontWeight: 500 }}>{r.label}</div>
          <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>{r.desc}</div>
          <div style={{ fontSize: 12, color: 'var(--ink-3)', fontStyle: 'italic' }}>{r.mit}</div>
        </div>
      ))}
    </div>
  );
}

Object.assign(window, {
  Tabs,
  ProfileExtras_Equipment,
  DashboardExtras_Candidates,
  MatchExtras_Provenance, MatchExtras_Ledger,
  DealExtras_Approvals, DealExtras_Clauses, DealExtras_Risk,
});
