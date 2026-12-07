// The participant app, consolidated.
//
// Seven screens and seventeen tabs became four screens and eleven tabs. Nothing
// was redesigned to get there — three of the removals were the same component
// rendered twice:
//
//   · Overview PIPELINE and Dashboard PIPELINE both rendered
//     <DashboardExtras_Candidates />, the same five rows as ALL CANDIDATES
//   · Profile CERTIFICATIONS rendered two rows already in CAPABILITIES §3.2
//   · Profile AUDIT fell back to live.activity — the market feed — under a name
//     that promises the profile's own trail, and said so in its own body text
//
// Dashboard and Match report are merged: the dashboard's only distinct panel
// was the candidate table, which is where a match report starts anyway.
//
// Identity reveal is no longer a screen. It is the gate at the top of the deal,
// which is what it always was — see DealRevealBand.

/* --- 01 · Market -------------------------------------------------------- */

/* Summary and topology were separate tabs over the same market. Topology is a
 * breakdown of the figures the summary states, so it reads better underneath
 * them than behind a tab. PIPELINE is gone: it rendered the Dashboard's
 * candidate table under a heading that implied something else. */
function Screen_Market({ onNext }) {
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1600);
    return () => clearInterval(id);
  }, []);

  return (
    <div>
      <Overview_Summary tick={tick} onNext={onNext} />
      <div style={{ borderTop: '1px solid var(--line-2)', marginTop: 4 }}>
        <Overview_Topology tick={tick} />
      </div>
    </div>
  );
}

/* --- 02 · Profile ------------------------------------------------------- */

/* The profile's own trail — owner or admin only.
 *
 * The tab this replaces was called AUDIT and, when the viewer had no standing
 * to read the trail, rendered the market-wide activity feed instead. That is a
 * different thing under a misleading name. This asks for nothing it is not
 * entitled to and shows nothing it did not get. */
function Profile_Activity({ role }) {
  const live = TABS_LIVE();
  const slot = live ? liveSlot(role) : null;
  const events = (slot && slot.events) || null;

  if (!live) {
    return (
      <div style={{ fontSize: 12.5, color: 'var(--ink-3)', lineHeight: 1.6 }}>
        A profile&rsquo;s trail is recorded per profile on a running twin. This walkthrough has no twin behind it.
      </div>
    );
  }
  if (!events) {
    return (
      <div style={{
        border: '1px dashed var(--line-2)', padding: '22px 20px',
        fontSize: 12.5, color: 'var(--ink-3)', lineHeight: 1.6,
      }}>
        This trail belongs to the profile&rsquo;s owner. You are signed in as a different
        participant, so the API does not release it — it answers 403 &ldquo;Not your profile&rdquo;.
      </div>
    );
  }
  if (!events.length) {
    return (
      <div style={{
        border: '1px dashed var(--line-2)', padding: '22px 20px',
        fontSize: 12.5, color: 'var(--ink-3)', lineHeight: 1.6,
      }}>
        Nothing recorded against this profile yet.
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontSize: 12.5, color: 'var(--ink-3)', marginBottom: 10, lineHeight: 1.6 }}>
        This profile&rsquo;s own trail, append-only. Readable by its owner and by a market
        operator, and by nobody else.
      </div>
      <table className="data-tbl">
        <thead>
          <tr>
            <th style={{ width: 200 }}>Timestamp</th>
            <th style={{ width: 130 }}>Actor</th>
            <th style={{ width: 170 }}>Event</th>
            <th>Detail</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e, i) => (
            <tr key={e.event_id || i}>
              <td className="mono" style={{ color: 'var(--ink-3)' }}>
                {String(e.created_at || '').replace('T', ' ').slice(0, 19)}
              </td>
              <td className="mono">{e.actor_label || e.actor_id || 'system'}</td>
              <td><span className="chip ghost">{e.event}</span></td>
              <td>{e.detail || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Screen_Profile({ role, ksOn, onToggleKS, activeTab, onNext }) {
  if (activeTab === 'equipment') {
    return <div className="mf-screen-inner"><ProfileExtras_Equipment role={role} /></div>;
  }
  if (activeTab === 'knowledge') {
    return <ProfileKnowledge role={role} ksOn={ksOn} onToggleKS={onToggleKS} />;
  }
  if (activeTab === 'activity') {
    return <div className="mf-screen-inner"><Profile_Activity role={role} /></div>;
  }
  return <Screen3_Profile role={role} ksOn={ksOn} onToggleKS={onToggleKS} activeTab="capabilities" onNext={onNext} />;
}

/* --- 03 · Matches ------------------------------------------------------- */

/* Dashboard and Match report, merged.
 *
 * The dashboard had three tabs: PIPELINE (the candidate table), ALL CANDIDATES
 * (the same table) and EVENT FEED (market telemetry, now in the console). What
 * is left is the candidate table, and picking a candidate is how a match report
 * begins — so they are one screen.
 *
 * PROVENANCE stays here, on the participant side. A participant is entitled to
 * know how their own match was scored and what attests to it; that is not
 * operator telemetry. The market-wide attestation posture is a separate thing
 * and lives in the console. */
function Screen_Matches({ role, ksOn, onToggleKS, activeTab, onOpenDeal }) {
  if (activeTab === 'compare') {
    return <Screen5_Match role={role} ksOn={ksOn} onToggleKS={onToggleKS} activeTab="compare" onNext={onOpenDeal} />;
  }
  if (activeTab === 'provenance') {
    return <Match_Provenance role={role} ksOn={ksOn} />;
  }
  if (activeTab === 'ledger') {
    return <div className="mf-screen-inner"><MatchExtras_Ledger role={role} /></div>;
  }
  return <div className="mf-screen-inner"><DashboardExtras_Candidates role={role} /></div>;
}

/* --- 04 · Deal ---------------------------------------------------------- */

/* The identity gate, read off the deal rather than acted out.
 *
 * On a live twin the only honest signal is the deal's own `disclosure_level`.
 * The server advances it when *every* principal has consented
 * (story.all_principals_consented), and not before, so a level that is still
 * the first one is itself the statement that mutual consent has not completed.
 * The deal object exposes no per-party consent list, so this never claims to
 * know whether the counterparty has opted in — an earlier build asserted that
 * on a 1.2s timer, which was a dramatisation standing in for a fact.
 *
 * There is a second, earlier gate the backend enforces: consent is refused with
 * 409 until the deal reaches its first milestone — a version every required
 * party has acknowledged. Nothing can be revealed before there is something
 * agreed to reveal. Both gates are reported here as they are.
 */
function DealRevealBand({ onOptIn, youOpted }) {
  const live = TABS_LIVE();
  const deal = live && live.deals && live.deals.authenticated
    ? (live.deals.items || [])[0] : null;

  if (!live) {
    /* Scripted walkthrough: the counterparty is a character, and the opt-in
     * mirror is the story beat. Kept as it was, and only here. */
    return null;
  }

  if (!deal) {
    return (
      <div style={{
        border: '1px solid var(--line-2)', background: 'var(--paper-2)',
        padding: '18px 20px', marginBottom: 18,
      }}>
        <div className="mono-lbl" style={{ color: 'var(--accent)', marginBottom: 6 }}>§ IDENTITY GATE</div>
        <div style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.6, maxWidth: 680 }}>
          No deal is open on this account, so there is no identity to release. A deal is what
          two matched parties open to begin agreeing on something; the gate below belongs to it.
        </div>
        <button className="mf-btn sm primary" style={{ marginTop: 14 }}
          onClick={() => window.TwinActions.openDeal()}>Open a deal</button>
      </div>
    );
  }

  const level = deal.disclosure_level || 'anonymous';
  const milestone = deal.current_milestone || null;
  const open = level !== 'anonymous';

  return (
    <div style={{
      border: '1px solid ' + (open ? 'var(--ok, #14532d)' : 'var(--line-2)'),
      borderLeft: '3px solid ' + (open ? 'var(--ok, #14532d)' : 'var(--accent)'),
      background: 'var(--paper)', padding: '16px 20px', marginBottom: 18,
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <div className="mono-lbl" style={{ color: 'var(--accent)' }}>§ IDENTITY GATE</div>
        <div className="mono" style={{ fontSize: 12, color: 'var(--ink-2)' }}>
          disclosure level · <strong style={{ color: open ? 'var(--ok, #14532d)' : 'var(--ink)' }}>{level}</strong>
        </div>
        <span style={{ flex: 1 }} />
        {!open && (
          <button className="mf-btn sm accent" onClick={onOptIn} disabled={youOpted}>
            {youOpted ? 'Your consent recorded' : '◉ Opt in to reveal identity'}
          </button>
        )}
      </div>

      <div style={{ fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 1.6, marginTop: 10, maxWidth: 760 }}>
        {open ? (
          <>
            Both principals consented, so the server advanced this deal past <code>anonymous</code>.
            Identity is released to the counterparty from here, and the release is recorded.
          </>
        ) : (
          <>
            Names are held server-side while this deal sits at <code>anonymous</code>. The level
            advances only once <strong>every principal</strong> has consented — so the level you see
            is the answer: mutual consent has not completed. This screen cannot tell you whether the
            counterparty has opted in, because the deal does not publish who consented, and guessing
            would be worse than not saying.
          </>
        )}
      </div>

      {!open && !milestone && (
        <div style={{
          marginTop: 12, background: 'var(--warn-soft, #fdf3e3)',
          borderLeft: '3px solid var(--warn, #b45309)', padding: '10px 12px',
          fontSize: 12.5, lineHeight: 1.55, color: 'var(--ink-2)',
        }}>
          <strong>Blocked earlier than consent.</strong> This deal has not reached a milestone — a
          version every required party has acknowledged — so the API refuses the reveal outright
          (409). There is nothing agreed for an identity to attach to yet. Acknowledge a version on
          the brief below and the gate moves to consent.
        </div>
      )}
    </div>
  );
}

/* Clauses and approvals were two tabs over one agreement: the terms, and who
 * has signed off on them. They read as one. */
function Deal_Terms() {
  return (
    <div className="mf-screen-inner">
      <DealExtras_Clauses />
      <div style={{ borderTop: '1px solid var(--line-2)', marginTop: 26, paddingTop: 22 }}>
        <DealExtras_Approvals />
      </div>
    </div>
  );
}

function Screen_Deal({ role, activeTab, onRestart, reveal, setReveal }) {
  const live = TABS_LIVE();

  /* Scripted: the mirrored opt-in cards are the story beat, and within the
   * story the gate is real — the brief stays shut until both sides opt in and
   * the reveal completes. Unchanged from the screen it used to be; it is just
   * no longer a separate destination in the nav. */
  if (!live && !reveal.done) {
    return (
      <Screen6_Reveal
        role={role}
        onNext={() => setReveal((r) => ({ ...r, done: true }))}
      />
    );
  }

  /* Live: the brief itself is not gated on identity, and should not be — the
   * server anonymises what the current disclosure level withholds, and
   * acknowledging a version on the brief is how the deal reaches the milestone
   * that *unblocks* consent. Gating the brief would deadlock the chain. The
   * band states where the gate stands. */

  const optIn = async () => {
    /* Only record it locally if the server took it. The band otherwise reads
     * "your consent recorded" over a 409 that refused the whole thing. */
    const ok = await window.TwinActions.requestReveal();
    if (ok) setReveal((r) => ({ ...r, you: true }));
  };

  const body = activeTab === 'terms'
    ? <Deal_Terms />
    : activeTab === 'risk'
      ? <div className="mf-screen-inner"><DealExtras_Risk /></div>
      : <Screen7_Deal role={role} activeTab="brief" onRestart={onRestart} />;

  return (
    <div>
      <div className="mf-screen-inner" style={{ paddingBottom: 0 }}>
        <DealRevealBand onOptIn={optIn} youOpted={reveal.you} />
      </div>
      {body}
    </div>
  );
}

Object.assign(window, {
  Screen_Market, Screen_Profile, Screen_Matches, Screen_Deal,
  Profile_Activity, Deal_Terms, DealRevealBand,
});
