// Operator console — the market operator's side of the twin.
//
// Everything here is admin-only, and admin-only in two places: the API answers
// 403 to a participant on every /api/admin/* route, and live/session.jsx will
// not grant the capabilities these panels ask for. The console is not rendered,
// not reachable from the nav, and its data is not fetched for anyone else.
//
// Two of these panels are stricter in the UI than the API is, deliberately:
//
//   · the market-wide activity feed — /api/activity serves the full feed to any
//     signed-in participant, and an allowlisted subset to anonymous callers
//   · the precompute run history — /api/showcase/runs is public outright
//
// Both describe how the market is operated rather than anything a participant
// is party to, so they live here. The market summary still shows the newest
// run's totals, because those are facts about the market, not its operation.
//
// Nothing is invented. Where the twin has no answer the panel says so.

(function () {

/* --- shared bits -------------------------------------------------------- */

function ops() {
  const tabs = window.TWIN_META && window.TWIN_META.live ? window.TWIN_TABS : null;
  return (tabs && tabs.ops) || null;
}

function liveTabs() {
  return window.TWIN_META && window.TWIN_META.live ? window.TWIN_TABS : null;
}

/* A panel whose endpoint failed should say which one and why, not render an
 * empty table that reads as "the market has none of these". */
function PanelError({ data, what }) {
  if (!data || !data.error) return null;
  return (
    <div style={{
      background: 'var(--warn-soft, #fdf3e3)', borderLeft: '3px solid var(--warn, #b45309)',
      padding: '10px 12px', fontSize: 12.5, lineHeight: 1.5, color: 'var(--ink-2)', marginBottom: 14,
    }}>
      Could not read {what}: {data.error}
    </div>
  );
}

function Empty({ children }) {
  return (
    <div style={{
      border: '1px dashed var(--line-2)', padding: '22px 20px', textAlign: 'center',
      fontSize: 12.5, color: 'var(--ink-3)', lineHeight: 1.6,
    }}>{children}</div>
  );
}

function Stat({ value, label, hint, tone }) {
  return (
    <div data-stat={label} data-stat-value={String(value)}
      style={{ background: 'var(--paper)', border: '1px solid var(--line)', padding: '14px 16px' }}>
      <div className="mono-val" style={{
        fontSize: 24, lineHeight: 1.1, color: tone === 'warn' ? 'var(--warn, #b45309)' : 'var(--ink)',
      }}>{value}</div>
      <div className="mono-lbl" style={{ marginTop: 6 }}>{label}</div>
      {hint ? <div style={{ fontSize: 11.5, color: 'var(--ink-3)', marginTop: 6, lineHeight: 1.5 }}>{hint}</div> : null}
    </div>
  );
}

function Grid({ cols, children, gap }) {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(' + (cols || 180) + 'px, 1fr))',
      gap: gap || 12, marginBottom: 20,
    }}>{children}</div>
  );
}

function SectionLabel({ children, note }) {
  return (
    <div style={{ marginBottom: 10 }}>
      <div className="mono-lbl" style={{ color: 'var(--accent)' }}>{children}</div>
      {note ? <div style={{ fontSize: 12.5, color: 'var(--ink-3)', marginTop: 5, lineHeight: 1.6, maxWidth: 720 }}>{note}</div> : null}
    </div>
  );
}

function stamp(iso) {
  if (!iso) return '—';
  return String(iso).replace('T', ' ').slice(0, 19);
}

function secondsBetween(a, b) {
  if (!a || !b) return null;
  const d = (new Date(b) - new Date(a)) / 1000;
  return isNaN(d) ? null : d;
}

/* --- 1 · operations ----------------------------------------------------- */

function Admin_Operations() {
  const o = ops();
  const tabs = liveTabs();
  const [running, setRunning] = React.useState(false);

  if (!o) return <Empty>The operator console needs a live twin and an admin session.</Empty>;

  const d = o.dashboard || {};
  const pop = o.population || {};
  const ov = o.overview || {};
  const runs = (tabs && tabs.runs) || [];
  const latest = runs[0] || null;

  const participants = (ov.participants) || {};
  const deals = (ov.deals) || {};
  const facilitators = (ov.facilitators) || [];

  /* A facilitator role the market needs but has no supply for is the operator's
   * most actionable number on this screen, so it is called out rather than left
   * in a table to be noticed. */
  const unmet = facilitators.filter((f) => (f.demand_needed || 0) > 0 && (f.supply_profiles || 0) === 0);

  const runPrecompute = async () => {
    setRunning(true);
    await window.TwinActions.rerunMatch();
    setRunning(false);
  };

  return (
    <div className="mf-screen-inner">
      <PanelError data={o.dashboard} what="the admin dashboard" />
      <PanelError data={o.overview} what="the market overview" />

      <SectionLabel note="Counts straight from the platform, not from what these screens happen to have loaded.">
        § MARKET STATE
      </SectionLabel>
      <Grid>
        <Stat value={d.total_users === undefined ? '—' : d.total_users} label="accounts" />
        <Stat value={d.active_profiles === undefined ? '—' : d.active_profiles} label="active profiles" />
        <Stat
          value={pop.synthetic_profiles === undefined ? '—' : pop.synthetic_profiles}
          label="synthetic"
          hint={participants.real !== undefined ? participants.real + ' real' : null}
        />
        <Stat
          value={d.pending_applications === undefined ? '—' : d.pending_applications}
          label="pending approval"
          tone={d.pending_applications ? 'warn' : undefined}
          hint={d.pending_applications ? 'waiting in the approvals queue' : 'nothing waiting'}
        />
      </Grid>

      {d.profiles_by_type ? (
        <>
          <SectionLabel note="Participant types this market defines, and how many profiles sit behind each. A type with no profiles cannot be matched into.">
            § POPULATION BY TYPE
          </SectionLabel>
          <div style={{ marginBottom: 20, border: '1px solid var(--line)' }}>
            {(((d.marketplace || {}).participant_types) || Object.keys(d.profiles_by_type)).map((t, i) => {
              const n = d.profiles_by_type[t] || 0;
              const max = Math.max.apply(null, Object.keys(d.profiles_by_type).map((k) => d.profiles_by_type[k] || 0).concat([1]));
              return (
                <div key={t} style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: '9px 14px',
                  borderTop: i ? '1px solid var(--line)' : 'none',
                  background: n ? 'var(--paper)' : 'var(--paper-2)',
                }}>
                  <span style={{ fontSize: 12.5, minWidth: 210, color: n ? 'var(--ink)' : 'var(--ink-3)' }}>
                    {t.replace(/_/g, ' ')}
                  </span>
                  <span style={{ flex: 1, height: 6, background: 'var(--paper-3, #e8e4d9)', position: 'relative' }}>
                    <span style={{
                      position: 'absolute', left: 0, top: 0, bottom: 0,
                      width: (n / max * 100) + '%', background: n ? 'var(--accent)' : 'transparent',
                    }} />
                  </span>
                  <span className="mono-val" style={{ fontSize: 13, minWidth: 40, textAlign: 'right' }}>{n}</span>
                  {!n && <span className="mono-lbl" style={{ color: 'var(--warn, #b45309)' }}>no supply</span>}
                </div>
              );
            })}
          </div>
        </>
      ) : null}

      {unmet.length ? (
        <>
          <SectionLabel note="These roles are required by deals on this market but have no profiles to fill them. Until one is imported, every deal needing the role stalls at that step.">
            § UNMET FACILITATOR DEMAND
          </SectionLabel>
          <div style={{ marginBottom: 20 }}>
            {unmet.map((f) => (
              <div key={f.role_type} style={{
                display: 'flex', alignItems: 'baseline', gap: 10, padding: '10px 14px',
                background: 'var(--warn-soft, #fdf3e3)', borderLeft: '3px solid var(--warn, #b45309)',
                marginBottom: 6, fontSize: 12.5, lineHeight: 1.5,
              }}>
                <strong style={{ minWidth: 220 }}>{f.role_type.replace(/_/g, ' ')}</strong>
                <span style={{ color: 'var(--ink-2)' }}>
                  needed by {f.demand_needed} deal{f.demand_needed === 1 ? '' : 's'} ·
                  {' '}{f.supply_profiles} profile{f.supply_profiles === 1 ? '' : 's'} on the market
                </span>
              </div>
            ))}
          </div>
        </>
      ) : null}

      <SectionLabel note="Deals opened on this twin, by the state they reached. The brief rate is how many got to a version every required party acknowledged.">
        § DEAL FUNNEL
      </SectionLabel>
      {deals.total === undefined ? (
        <Empty>The overview endpoint returned no deal figures.</Empty>
      ) : (
        <Grid>
          <Stat value={deals.total} label="deals opened" />
          <Stat
            value={deals.brief_reached_rate === undefined ? '—' : Math.round(deals.brief_reached_rate * 100) + '%'}
            label="reached a brief"
            hint="a version every required party acknowledged"
          />
          <Stat
            value={deals.handoff_rate === undefined ? '—' : Math.round(deals.handoff_rate * 100) + '%'}
            label="handed off"
          />
          <Stat
            value={deals.abandoned_rate === undefined ? '—' : Math.round(deals.abandoned_rate * 100) + '%'}
            label="abandoned"
            tone={deals.abandoned_rate ? 'warn' : undefined}
          />
        </Grid>
      )}

      <SectionLabel note="Precompute scores every valid pairing and writes the cache the participant screens read. Re-running is safe: it replaces the cache and appends a run entry, and the ledger keeps the history so a score that changes stays visible.">
        § SHOWCASE CACHE
      </SectionLabel>

      {/* The participant screens read the cache; this panel reads the database.
          When they disagree, the cache is behind, and nobody finds out from the
          participant side — those screens correctly report what the cache says.
          The gap is the operator's to notice, so it is stated here. */}
      <CacheDrift active={d.active_profiles} cached={latest ? latest.personas_cached : null} />
      <div style={{
        border: '1px solid var(--line)', background: 'var(--paper)', padding: '14px 16px',
        display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap', marginBottom: 20,
      }}>
        <div>
          <div className="mono-lbl">last rebuilt</div>
          <div style={{ fontSize: 13, marginTop: 3 }}>{latest ? stamp(latest.finished_at) + ' UTC' : 'never'}</div>
        </div>
        {latest ? (
          <div>
            <div className="mono-lbl">that run produced</div>
            <div style={{ fontSize: 13, marginTop: 3 }}>
              {latest.personas_cached} persona{latest.personas_cached === 1 ? '' : 's'} ·
              {' '}{latest.matches_cached} match set{latest.matches_cached === 1 ? '' : 's'} ·
              {' '}{latest.qa_cached} answer{latest.qa_cached === 1 ? '' : 's'}
            </div>
          </div>
        ) : null}
        <span style={{ flex: 1 }} />
        {window.TwinSession.can('ops.precompute') && (
          <button className="mf-btn sm primary" onClick={runPrecompute} disabled={running}>
            {running ? 'Running…' : 'Rebuild cache'}
          </button>
        )}
      </div>

      <SectionLabel note="Every run, newest first, with what it produced and how long it took.">
        § RUN HISTORY
      </SectionLabel>
      {!runs.length ? (
        <Empty>No precompute has run on this twin yet, so the participant screens have no cache to read.</Empty>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="mf-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr>
                {['run', 'finished', 'personas', 'match sets', 'answers', 'took', 'errors'].map((h) => (
                  <th key={h} className="mono-lbl" style={{
                    textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid var(--line-2)',
                    whiteSpace: 'nowrap',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {runs.map((r, i) => {
                const secs = secondsBetween(r.started_at, r.finished_at);
                const errs = (r.errors || []).length;
                return (
                  <tr key={r.run_id || i} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td className="mono" style={{ padding: '8px 10px', fontSize: 11 }}>
                      {String(r.run_id || '—').slice(0, 8)}
                      {i === 0 ? <span className="mono-lbl" style={{ color: 'var(--accent)', marginLeft: 6 }}>current</span> : null}
                    </td>
                    <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>{stamp(r.finished_at)}</td>
                    <td className="mono-val" style={{ padding: '8px 10px' }}>{r.personas_cached}</td>
                    <td className="mono-val" style={{ padding: '8px 10px' }}>{r.matches_cached}</td>
                    <td className="mono-val" style={{ padding: '8px 10px' }}>{r.qa_cached}</td>
                    <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>{secs === null ? '—' : secs.toFixed(0) + 's'}</td>
                    <td style={{ padding: '8px 10px', color: errs ? 'var(--warn, #b45309)' : 'var(--ink-3)' }}>
                      {errs || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* How far the published cache has fallen behind the database.
 *
 * `active_profiles` is what the platform holds; `personas_cached` is what the
 * newest precompute wrote. A positive difference means profiles exist that no
 * participant screen can see or be matched against. */
function CacheDrift({ active, cached }) {
  if (typeof active !== 'number' || typeof cached !== 'number') return null;
  const behind = active - cached;
  if (behind <= 0) {
    return (
      <div style={{
        background: 'var(--paper)', borderLeft: '3px solid var(--ok, #14532d)',
        border: '1px solid var(--line)', padding: '10px 14px', marginBottom: 14,
        fontSize: 12.5, lineHeight: 1.55, color: 'var(--ink-2)',
      }}>
        The cache covers every active profile ({cached} of {active}). Nothing is waiting on a rebuild.
      </div>
    );
  }
  return (
    <div style={{
      background: 'var(--warn-soft, #fdf3e3)', borderLeft: '3px solid var(--warn, #b45309)',
      padding: '11px 14px', marginBottom: 14, fontSize: 12.5, lineHeight: 1.55, color: 'var(--ink-2)',
    }}>
      <strong>{behind} profile{behind === 1 ? '' : 's'} not in the cache.</strong>{' '}
      The platform holds {active} active profile{active === 1 ? '' : 's'}; the newest precompute
      cached {cached}. Until it is rebuilt, those {behind} cannot be seen or matched from the
      participant screens — which will keep reporting the cache correctly, so the gap only shows here.
    </div>
  );
}

/* --- 2 · event feed ----------------------------------------------------- */

const EVENT_TONE = {
  'population.imported': 'var(--ok)',
  'showcase.precomputed': 'var(--accent)',
  'profile.indexed': 'var(--info)',
};

function Admin_Feed() {
  const tabs = liveTabs();
  const [filter, setFilter] = React.useState('');

  if (!tabs) return <Empty>The operator console needs a live twin and an admin session.</Empty>;

  const all = tabs.activity || [];
  const kinds = [];
  all.forEach((e) => {
    const k = String(e.event || '').split('.')[0];
    if (k && kinds.indexOf(k) === -1) kinds.push(k);
  });
  const events = filter ? all.filter((e) => String(e.event || '').indexOf(filter) === 0) : all;

  return (
    <div className="mf-screen-inner">
      <SectionLabel note="The market's append-only record: imports, cache rebuilds, indexing. This is the operator's view — a participant is shown their own profile's trail instead, which is the only activity they are party to.">
        § MARKET ACTIVITY
      </SectionLabel>

      {!all.length ? (
        <Empty>Nothing recorded on this twin yet.</Empty>
      ) : (
        <>
          {kinds.length > 1 ? (
            <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
              <button className={'mf-btn sm' + (filter ? ' ghost' : '')} onClick={() => setFilter('')}>
                all <span className="mono-lbl">{all.length}</span>
              </button>
              {kinds.map((k) => {
                const n = all.filter((e) => String(e.event || '').indexOf(k) === 0).length;
                return (
                  <button key={k} className={'mf-btn sm' + (filter === k ? '' : ' ghost')}
                    onClick={() => setFilter(filter === k ? '' : k)}>
                    {k} <span className="mono-lbl">{n}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <div style={{ border: '1px solid var(--line)' }}>
            {events.map((e, i) => (
              <div key={e.event_id || i} style={{
                display: 'flex', gap: 12, padding: '11px 14px', alignItems: 'flex-start',
                borderTop: i ? '1px solid var(--line)' : 'none', background: 'var(--paper)',
              }}>
                <span style={{
                  width: 7, height: 7, borderRadius: '50%', marginTop: 6, flexShrink: 0,
                  background: EVENT_TONE[e.event] || 'var(--ink-4)',
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="mono" style={{ fontSize: 12, color: 'var(--ink)', letterSpacing: '0.02em' }}>
                    {e.event}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-2)', marginTop: 3, lineHeight: 1.5 }}>
                    {e.detail || '—'}
                  </div>
                  <div className="mono-lbl" style={{ marginTop: 5, fontSize: 9.5, color: 'var(--ink-4)' }}>
                    {e.subject_type || 'market'}
                    {e.subject_id ? ' · ' + String(e.subject_id).slice(0, 28) : ''}
                    {' · by '}{e.actor_label || (e.actor_id ? String(e.actor_id).slice(0, 8) : 'system')}
                    {e.public ? '' : ' · private'}
                  </div>
                </div>
                <span className="mono-lbl" style={{ fontSize: 9.5, whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {stamp(e.created_at)}
                </span>
              </div>
            ))}
          </div>
          {!events.length ? <Empty>No events of that kind.</Empty> : null}
        </>
      )}
    </div>
  );
}

/* --- 3 · approvals ------------------------------------------------------ */

/* This queue is a gate, not a report: a submitted profile is invisible to
 * matching until an admin approves it. Showing it empty is the point when it is
 * empty — it says the gate is clear, not that the gate is absent. */
function Admin_Approvals() {
  const o = ops();
  const [rows, setRows] = React.useState(null);
  const [busy, setBusy] = React.useState(null);

  if (!o) return <Empty>The operator console needs a live twin and an admin session.</Empty>;

  const raw = rows !== null ? rows : o.applications;
  const list = Array.isArray(raw) ? raw : ((raw && (raw.applications || raw.items)) || []);

  const act = async (id, verb) => {
    setBusy(id + verb);
    try {
      /* Only drop the row if the API accepted the decision. Removing it
       * regardless makes a refused approval look like it worked, and the
       * operator finds out when the profile is still invisible to matching. */
      const ok = await window.TwinActions.decideApplication(id, verb);
      if (ok) setRows(list.filter((r) => (r.id || r._id) !== id));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mf-screen-inner">
      <PanelError data={o.applications} what="the approvals queue" />
      <SectionLabel note="A submitted profile waits here until an operator approves it. Approval is what makes a participant visible to matching, so nothing in this queue is being matched yet.">
        § PENDING APPLICATIONS
      </SectionLabel>

      {!list.length ? (
        <Empty>
          Nothing pending. Every profile on this market has been through the gate —
          this twin&rsquo;s population was imported and approved by the provisioning run.
        </Empty>
      ) : (
        <div style={{ border: '1px solid var(--line)' }}>
          {list.map((r, i) => {
            const id = r.id || r._id;
            return (
              <div key={id || i} style={{
                display: 'flex', gap: 12, padding: '12px 14px', alignItems: 'center',
                borderTop: i ? '1px solid var(--line)' : 'none', background: 'var(--paper)', flexWrap: 'wrap',
              }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontSize: 13, color: 'var(--ink)' }}>
                    {(r.participant_type || 'participant').replace(/_/g, ' ')}
                  </div>
                  <div className="mono-lbl" style={{ marginTop: 3, fontSize: 9.5 }}>
                    {String(id || '—').slice(0, 8)} · submitted {stamp(r.created_at)} · {r.status || 'pending'}
                  </div>
                </div>
                <button className="mf-btn sm ghost" disabled={busy === id + 'reject'}
                  onClick={() => act(id, 'reject')}>Reject</button>
                <button className="mf-btn sm primary" disabled={busy === id + 'approve'}
                  onClick={() => act(id, 'approve')}>Approve</button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* --- 4 · accounts ------------------------------------------------------- */

function Admin_Accounts() {
  const o = ops();
  const [q, setQ] = React.useState('');

  if (!o) return <Empty>The operator console needs a live twin and an admin session.</Empty>;

  const raw = o.users;
  const all = Array.isArray(raw) ? raw : ((raw && (raw.users || raw.items)) || []);
  const list = q
    ? all.filter((u) => String(u.email || '').toLowerCase().indexOf(q.toLowerCase()) !== -1)
    : all;

  const admins = all.filter((u) => u.role === 'admin').length;
  const synthetic = all.filter((u) => u.is_synthetic).length;

  return (
    <div className="mf-screen-inner">
      <PanelError data={o.users} what="the account list" />
      <SectionLabel note="Who holds an account on this market and what role it carries. The role is what the API checks on every request — an account with the user role is refused every operator route.">
        § ACCOUNTS
      </SectionLabel>

      <Grid cols={170}>
        <Stat value={all.length} label="accounts listed" hint="newest first, capped at 50" />
        <Stat value={admins} label="operators" hint="role = admin" />
        <Stat value={synthetic} label="synthetic" hint="imported with a population" />
      </Grid>

      {!all.length ? (
        <Empty>No accounts returned.</Empty>
      ) : (
        <>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by email"
            aria-label="Filter accounts by email"
            style={{
              width: '100%', maxWidth: 340, marginBottom: 12, padding: '7px 10px',
              border: '1px solid var(--line-2)', background: 'var(--paper)',
              fontFamily: 'var(--sans)', fontSize: 12.5,
            }}
          />
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr>
                  {['email', 'role', 'participant type', 'created', 'state'].map((h) => (
                    <th key={h} className="mono-lbl" style={{
                      textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid var(--line-2)', whiteSpace: 'nowrap',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((u, i) => (
                  <tr key={u.id || i} style={{ borderBottom: '1px solid var(--line)' }}>
                    <td style={{ padding: '8px 10px', wordBreak: 'break-all' }}>{u.email}</td>
                    <td style={{ padding: '8px 10px' }}>
                      {u.role === 'admin'
                        ? <span className="mono-lbl" style={{ color: 'var(--accent)' }}>admin</span>
                        : <span className="mono-lbl" style={{ color: 'var(--ink-3)' }}>{u.role || 'user'}</span>}
                    </td>
                    <td style={{ padding: '8px 10px', color: 'var(--ink-2)' }}>
                      {u.participant_type ? u.participant_type.replace(/_/g, ' ') : '—'}
                    </td>
                    <td style={{ padding: '8px 10px', whiteSpace: 'nowrap', color: 'var(--ink-3)' }}>
                      {stamp(u.created_at).slice(0, 10)}
                    </td>
                    <td style={{ padding: '8px 10px' }}>
                      <span className="mono-lbl" style={{ color: u.is_active ? 'var(--ok)' : 'var(--ink-4)' }}>
                        {u.is_active ? 'active' : 'inactive'}
                      </span>
                      {u.is_synthetic ? <span className="mono-lbl" style={{ marginLeft: 6, color: 'var(--ink-4)' }}>synthetic</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!list.length ? <Empty>No account matches &ldquo;{q}&rdquo;.</Empty> : null}
        </>
      )}
    </div>
  );
}

/* --- the screen --------------------------------------------------------- */

function ScreenAdmin({ activeTab }) {
  if (!window.TwinSession.can('ops.console')) {
    /* Unreachable through the nav, which is not rendered for a participant.
     * Kept because a deep link is a URL anyone can type, and the honest answer
     * to one is this rather than a blank screen. */
    return (
      <div className="mf-screen-inner">
        <Empty>
          The operator console is for accounts with the admin role.
          {' '}{window.TwinSession.isAnonymous()
            ? 'You are browsing as a visitor.'
            : 'This account is a participant.'}
          {' '}The API refuses its endpoints the same way — every /api/admin route answers 403.
        </Empty>
      </div>
    );
  }
  if (activeTab === 'feed') return <Admin_Feed />;
  if (activeTab === 'approvals') return <Admin_Approvals />;
  if (activeTab === 'accounts') return <Admin_Accounts />;
  return <Admin_Operations />;
}

Object.assign(window, {
  ScreenAdmin, Admin_Operations, Admin_Feed, Admin_Approvals, Admin_Accounts,
});
})();
