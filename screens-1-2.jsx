// Market screen — summary and topology.
//
// Composed by Screen_Market in screens-merged.jsx, which stacks the two.
// Role selection and the duplicate pipeline view that used to live here are
// gone; see screens-merged.jsx for why.

function Overview_Summary({ tick, onNext }) {
  const live = TABS_LIVE();
  // Node labels are real participants of each side, shortened the same way the
  // rest of the walkthrough shortens them.
  const callsigns = (slotKey, fallback) => {
    const s = live && live.slots[slotKey];
    if (!s || !s.personas.length) return fallback;
    return s.personas.slice(0, 6).map((p) => {
      const id = String(p.profile_id || p.id || '').replace(/-/g, '').slice(0, 4).toUpperCase();
      return String(s.typeDef.slug || 'xx').slice(0, 2).toUpperCase() + '-' + id;
    });
  };
  const leftNodes = callsigns('shop', ['MS-0417','MS-2203','MS-0991','MS-1140','MS-0488','MS-3312']);
  const rightNodes = callsigns('buyer', ['BU-2208','BU-0117','BU-4409','BU-1002','BU-3390','BU-0055']);
  const activeMatches = React.useMemo(() => {
    const pairs = [];
    for (let i = 0; i < 3; i++) {
      pairs.push([(tick*3+i*7+i) % leftNodes.length, (tick*5+i*3+2) % rightNodes.length, i]);
    }
    return pairs;
  }, [tick]);

  const stats = live && live.market.scoreStats;
  const kpis = live ? [
    // Named for its source. This is the published cache, which can hold fewer
    // participants than the market does — these screens read at most 30 per
    // type, and a precompute that has not re-run since the last import leaves
    // the rest out. Calling it "Participants (twin)" implied the market total.
    ['Participants in cache', String(live.market.personas),
      live.market.types.map((t) => (t.label || t.slug) + ' ' + t.count).join(' · '), 'ok'],
    live.market.matchSets !== null
      ? ['Cached match sets', String(live.market.matchSets), 'one per persona, latest run', 'info']
      : ['Cached pairings (loaded)', String(live.market.sampledPairs), 'these screens only', 'info'],
    ['Avg. confidence', stats ? Math.round(stats.avg * 100) + '/100' : '—',
      stats ? 'across ' + stats.count + ' pairs' : 'none cached', 'accent'],
    ['Confidence range', stats ? Math.round(stats.min * 100) + '–' + Math.round(stats.max * 100) : '—',
      'min–max', 'ghost'],
    // Scoped, because the run history in the console counts answers across
    // every declared type (14 here) while these screens only load the types
    // that have personas (3, so 6 answers). Both are right; an unlabelled 6
    // beside an unlabelled 14 is what makes them look like a contradiction.
    ['Cached answers', String(live.market.qa.length),
      'across ' + live.market.types.length + ' loaded types', 'ok'],
    ['Deals', live.deals.authenticated ? String(live.deals.items.length) : 'sign in',
      live.deals.authenticated ? 'visible to you' : 'anonymous view', 'ghost'],
  ] : [
    ['Participants (twin)', '12,478', '+342 today',  'ok'],
    ['Active matches',       '1,204',  '+14 last hr', 'info'],
    ['Pending reveals',      '86',      'bilateral',  'accent'],
    ['Deals assembled',      '312',    'this quarter','ok'],
    ['Avg. time-to-match',   '4.2h',   '−12% MoM',    'ok'],
    ['Rejection floor',      '41/100', 'policy.v2',   'ghost'],
  ];

  return (
    <div className="mf-screen-inner">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 0, border: '1px solid var(--line)', marginBottom: 22 }}>
        {/* data-kpi makes each tile addressable, so the recording guide's
            figures can be checked against what the screen actually rendered
            instead of being retyped from a reading of it. */}
        {kpis.map((k, i) => (
          <div key={k[0]} data-kpi={k[0]} data-kpi-value={k[1]} data-kpi-sub={k[2]} style={{
            padding: '12px 14px',
            borderRight: i < 5 ? '1px solid var(--line)' : 'none',
            background: 'var(--paper)',
          }}>
            <div className="mono-lbl">{k[0]}</div>
            <div className="mono" style={{ fontSize: 20, fontWeight: 500, marginTop: 4 }}>{k[1]}</div>
            <span className={`chip ${k[3]}`} style={{ fontSize: 9, marginTop: 6 }}>{k[2]}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 20 }}>
        <div style={{ background: 'var(--paper)', border: '1px solid var(--line)', padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
            <span className="mono-lbl">Matching pulse · last 60 seconds</span>
            <span className="mono-lbl" style={{ color: 'var(--accent)' }}>● live · frame {String(tick).padStart(4,'0')}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 0, minHeight: 300 }}>
            <div>
              <div className="mono-lbl" style={{ marginBottom: 8 }}>SUPPLY · {live && live.slots.shop ? live.slots.shop.personas.length : leftNodes.length * 208}</div>
              {leftNodes.map((n,i) => {
                const hot = activeMatches.some(([l]) => l === i);
                return (
                  <div key={n} style={{
                    padding: '6px 10px', marginBottom: 6,
                    background: hot ? 'var(--accent-soft)' : 'var(--paper-2)',
                    border: `1px solid ${hot ? 'var(--accent)' : 'var(--line)'}`,
                    fontFamily: 'var(--mono)', fontSize: 11,
                    color: hot ? 'var(--accent-ink)' : 'var(--ink-2)',
                    transition: 'all 400ms ease',
                    display: 'flex', justifyContent: 'space-between',
                  }}>
                    <span>{n}</span>{hot && <span>●</span>}
                  </div>
                );
              })}
            </div>
            <div style={{ position: 'relative' }}>
              <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0 }}>
                {activeMatches.map(([l, r, i]) => {
                  const y1 = 28 + l * 34;
                  const y2 = 28 + r * 34;
                  return (
                    <g key={`${tick}-${i}`}>
                      <line x1="0" y1={y1} x2="100%" y2={y2}
                        stroke="var(--accent)" strokeWidth="1.2" strokeDasharray="4 3"
                        style={{ opacity: 0.85 }} />
                      <circle cx="50%" cy={(y1+y2)/2} r="3" fill="var(--accent)">
                        <animate attributeName="r" values="2;5;2" dur="1.2s" repeatCount="indefinite" />
                      </circle>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div>
              <div className="mono-lbl" style={{ marginBottom: 8, textAlign: 'right' }}>DEMAND · {live && live.slots.buyer ? live.slots.buyer.personas.length : rightNodes.length * 146}</div>
              {rightNodes.map((n,i) => {
                const hot = activeMatches.some(([_, r]) => r === i);
                return (
                  <div key={n} style={{
                    padding: '6px 10px', marginBottom: 6,
                    background: hot ? 'var(--accent-soft)' : 'var(--paper-2)',
                    border: `1px solid ${hot ? 'var(--accent)' : 'var(--line)'}`,
                    fontFamily: 'var(--mono)', fontSize: 11,
                    color: hot ? 'var(--accent-ink)' : 'var(--ink-2)',
                    display: 'flex', justifyContent: 'space-between',
                  }}>
                    {hot && <span>●</span>}<span style={{ marginLeft: 'auto' }}>{n}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ background: 'var(--ink)', color: 'var(--paper)', padding: 18 }}>
            <div className="mono-lbl" style={{ color: 'rgba(247,245,239,0.5)' }}>CONTINUE</div>
            <div style={{ fontFamily: 'var(--serif)', fontSize: 18, margin: '6px 0 10px', lineHeight: 1.3 }}>
              {live && live.market.scoreStats
                ? 'You have ' + live.market.scoreStats.count + ' cached matches. The strongest scores '
                  + Math.round(live.market.scoreStats.max * 100) + '/100.'
                : 'You have 1 new mutual match with confidence 83/100.'}
            </div>
            <p style={{ fontSize: 12, color: 'rgba(247,245,239,0.7)', lineHeight: 1.6, marginTop: 0 }}>
              Identity remains confidential until both sides opt in.
            </p>
            {/* Pointed at the role-selection screen, which no longer exists —
                your participant type is a property of your account, not a step
                in the walkthrough. It goes to the matches it just counted. */}
            <button className="mf-btn accent" style={{ width: '100%' }} onClick={onNext}>
              See the matches →
            </button>
          </div>
          <div style={{ background: 'var(--paper)', border: '1px solid var(--line)', padding: 14 }}>
            <div className="mono-lbl" style={{ marginBottom: 10 }}>Pipeline stack</div>
            {(live ? [
              ['ClientSynth',   'signed', live.market.personas + ' participants exported and watermarked'],
              ['CommonContext', 'cached', live.market.qa.length + ' answers with citations'],
              ['Cosolvent',     'scored', live.market.matches + ' pairings evaluated'],
              ['MarketForge',   'live',   'serves these screens from the precomputed cache'],
            ] : [
              ['ClientSynth',   'v3.2', 'synthesises twin participants from market priors'],
              ['CommonContext', 'v2.1', 'grounds domain ontology · closes data gaps'],
              ['Cosolvent',     'v7.4', 'runs bidirectional evaluation & scoring'],
              ['MarketForge',   '—',    'orchestrates, gates identity, assembles deals'],
            ]).map(([t, v, sub]) => (
              <div key={t} style={{ padding: '8px 0', borderBottom: '1px dashed var(--line)', display: 'grid', gridTemplateColumns: '110px 50px 1fr', gap: 10 }}>
                <div style={{ fontWeight: 500, fontSize: 12 }}>{t}</div>
                <div className="mono" style={{ fontSize: 10, color: 'var(--ink-3)' }}>{v}</div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-2)' }}>{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* Market topology.
 *
 * The live branch of this panel used to borrow the scripted one's shape and
 * mislabel real data into it: a participant count was drawn as "supply", the
 * count of cached match sets was drawn as "demand", the average confidence was
 * labelled "fill %", and both bars were scaled `value / 5` — calibrated for
 * scripted segment counts in the hundreds, so against a live market of 30 and 5
 * they rendered 6% and 1% wide. Beside it sat a "Geographic distribution · US
 * regions" table of five hardcoded percentages and the conclusion "Midwest
 * over-supplied vs demand", none of which any twin has ever reported.
 *
 * A twin knows its participant types, how many profiles sit behind each, how
 * many pairings were cached for them, and how those pairings scored. That is
 * what this shows now. The scripted walkthrough keeps its own story panel.
 */
function Overview_Topology({ tick }) {
  const live = TABS_LIVE();
  if (live && live.market.types.length) return <Topology_Live live={live} />;
  return <Topology_Scripted tick={tick} />;
}

function Topology_Live({ live }) {
  const rows = live.market.types.map((t) => {
    const key = Object.keys(live.slots).find((k) => live.slots[k].typeDef.slug === t.slug);
    const slot = key ? live.slots[key] : null;
    const scores = ((slot && slot.matches) || [])
      .map((m) => m.score)
      .filter((n) => typeof n === 'number');
    return {
      label: t.label || t.slug,
      profiles: t.count,
      pairings: (slot && slot.matches.length) || 0,
      avg: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
      min: scores.length ? Math.min.apply(null, scores) : null,
      max: scores.length ? Math.max.apply(null, scores) : null,
    };
  });

  const maxProfiles = Math.max.apply(null, rows.map((r) => r.profiles).concat([1]));
  const pct = (n) => Math.round(n * 100);

  /* Score distribution over the pairings these screens loaded. Ten-point
   * buckets, counted — not modelled. */
  const scores = live.market.scores || [];
  const buckets = [];
  for (let i = 0; i < 10; i++) buckets.push(0);
  scores.forEach((s) => {
    const b = Math.min(9, Math.max(0, Math.floor(s * 10)));
    buckets[b] += 1;
  });
  const maxBucket = Math.max.apply(null, buckets.concat([1]));

  return (
    <div className="mf-screen-inner">
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20 }}>
        <div>
          <div className="mono-lbl" style={{ marginBottom: 4 }}>
            Participant types · showcase cache
          </div>
          {/* These counts are the cache's, not the market's. The cache holds
              what the last precompute wrote and these screens read at most 30
              personas per type, so a type can hold more profiles than appear
              here — the operator console reports the market's own totals. */}
          <div style={{ fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.55, marginBottom: 10 }}>
            Types with personas in the published cache. A type the cache does not carry cannot be
            matched into from these screens, however many deals ask for it.
          </div>
          <div style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}>
            {rows.map((r, i) => (
              <div key={r.label} style={{ padding: '13px 18px', borderTop: i > 0 ? '1px solid var(--line)' : 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7, fontSize: 12, gap: 10 }}>
                  <span style={{ fontWeight: 500, color: r.profiles ? 'var(--ink)' : 'var(--ink-3)' }}>{r.label}</span>
                  <span className="mono" style={{ fontSize: 10, color: 'var(--ink-3)', whiteSpace: 'nowrap' }}>
                    {r.profiles} in cache
                    {r.pairings ? ' · ' + r.pairings + ' pairing' + (r.pairings === 1 ? '' : 's') : ''}
                    {r.avg === null ? '' : ' · avg ' + pct(r.avg) + '/100'}
                  </span>
                </div>
                <div style={{ height: 10, background: 'var(--paper-3, #e8e4d9)', position: 'relative' }}>
                  <div style={{
                    position: 'absolute', left: 0, top: 0, height: '100%',
                    width: Math.max(r.profiles ? 1.5 : 0, (r.profiles / maxProfiles) * 100) + '%',
                    background: r.profiles ? 'var(--info)' : 'transparent',
                  }} />
                  {/* The average confidence used to be laid over this bar as a
                      marker. The bar is a population and the mark was a score —
                      two unrelated scales on one line, so a full-width bar at
                      100% of the population sat under a mark at 52% of a score.
                      Confidence has its own axis below. */}
                </div>
                {r.avg === null ? (
                  <div className="mono-lbl" style={{ marginTop: 6, color: r.profiles ? 'var(--ink-4)' : 'var(--warn, #b45309)' }}>
                    {r.profiles ? 'no pairings cached for this type' : 'nothing cached for this type'}
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 7 }}>
                    <span className="mono-lbl" style={{ width: 62, color: 'var(--ink-4)' }}>confidence</span>
                    <span style={{ flex: 1, height: 5, background: 'var(--paper-3, #e8e4d9)', position: 'relative' }}
                      title={'average ' + pct(r.avg) + '/100 · observed ' + pct(r.min) + '-' + pct(r.max)}>
                      {/* The observed range as a band, the average marked in it. */}
                      <span style={{
                        position: 'absolute', top: 0, bottom: 0,
                        left: pct(r.min) + '%', width: Math.max(1, pct(r.max) - pct(r.min)) + '%',
                        background: 'var(--accent-soft, rgba(194,65,12,0.18))',
                      }} />
                      <span style={{
                        position: 'absolute', top: -2, bottom: -2, width: 2,
                        left: pct(r.avg) + '%', background: 'var(--accent)',
                      }} />
                    </span>
                    <span className="mono-lbl" style={{ color: 'var(--ink-4)', whiteSpace: 'nowrap' }}>
                      {pct(r.min)}–{pct(r.max)}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: 'var(--paper)', border: '1px solid var(--line)', padding: 16 }}>
          <div className="mono-lbl" style={{ marginBottom: 4 }}>Confidence distribution</div>
          <div style={{ fontSize: 12, color: 'var(--ink-3)', lineHeight: 1.55, marginBottom: 12 }}>
            {scores.length
              ? scores.length + ' pairing' + (scores.length === 1 ? '' : 's') + ' loaded by these screens, in ten-point bands.'
              : 'No pairings loaded, so there is nothing to distribute.'}
          </div>
          {scores.length ? buckets.map((n, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0' }}>
              <span className="mono" style={{ fontSize: 9.5, color: 'var(--ink-4)', width: 44, textAlign: 'right' }}>
                {i * 10}–{i * 10 + 9}
              </span>
              <span style={{ flex: 1, height: 8, background: 'var(--paper-3, #e8e4d9)', position: 'relative' }}>
                <span style={{
                  position: 'absolute', left: 0, top: 0, bottom: 0,
                  width: (n / maxBucket) * 100 + '%',
                  background: n ? 'var(--accent)' : 'transparent',
                }} />
              </span>
              <span className="mono" style={{ fontSize: 9.5, color: n ? 'var(--ink-2)' : 'var(--ink-4)', width: 18 }}>{n || ''}</span>
            </div>
          )) : null}
          {live.market.scoreStats ? (
            <div className="mono-lbl" style={{ marginTop: 14, color: 'var(--ink-4)', lineHeight: 1.7 }}>
              min {pct(live.market.scoreStats.min)} · avg {pct(live.market.scoreStats.avg)} · max {pct(live.market.scoreStats.max)}
            </div>
          ) : null}
          <div className="mono-lbl" style={{ marginTop: 10, color: 'var(--ink-4)', lineHeight: 1.7 }}>
            This twin publishes no geographic field, so there is no regional breakdown to draw.
          </div>
        </div>
      </div>
    </div>
  );
}

/* The scripted walkthrough's market. These figures belong to the machine-shop
 * story and are only ever shown when no twin is reachable. */
function Topology_Scripted({ tick }) {
  const segments = [
    ['Aerospace · tier-1/2',      480, 312,  84],
    ['Defense · ITAR required',   210, 188,  71],
    ['Medical device',            184, 162,  62],
    ['Energy · oil & gas',        118,  94,  54],
    ['Industrial · precision',    256, 240,  61],
  ];
  return (
    <div className="mf-screen-inner">
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 20 }}>
        <div>
          <div className="mono-lbl" style={{ marginBottom: 10 }}>Market segments · supply vs demand density</div>
          <div style={{ background: 'var(--paper)', border: '1px solid var(--line)' }}>
            {segments.map(([n, supply, demand, fill], i) => (
              <div key={n} style={{ padding: '14px 18px', borderTop: i > 0 ? '1px solid var(--line)' : 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                  <span style={{ fontWeight: 500 }}>{n}</span>
                  <span className="mono" style={{ fontSize: 10, color: 'var(--ink-3)' }}>{supply}S · {demand}D · fill {fill}%</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2px 1fr', gap: 0 }}>
                  <div style={{ height: 10, background: 'var(--paper-3)', position: 'relative' }}>
                    <div style={{ position: 'absolute', right: 0, top: 0, height: '100%', width: `${supply / 5}%`, background: 'var(--info)' }} />
                  </div>
                  <div style={{ background: 'var(--ink-4)' }} />
                  <div style={{ height: 10, background: 'var(--paper-3)', position: 'relative' }}>
                    <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${demand / 5}%`, background: 'var(--accent)' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ background: 'var(--paper)', border: '1px solid var(--line)', padding: 16 }}>
          <div className="mono-lbl" style={{ marginBottom: 10 }}>Geographic distribution · US regions</div>
          {[
            ['Northeast',  41, 36],
            ['Midwest',    52, 58],
            ['South',      38, 44],
            ['West',       30, 37],
            ['Mountain',   12, 15],
          ].map(([r, s, d]) => (
            <div key={r} style={{ padding: '8px 0', borderBottom: '1px dashed var(--line)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span>{r}</span>
                <span className="mono" style={{ fontSize: 10, color: 'var(--ink-3)' }}>{s}% supply · {d}% demand</span>
              </div>
            </div>
          ))}
          <div className="mono-lbl" style={{ marginTop: 16, color: 'var(--accent)' }}>
            ◆ Midwest over-supplied vs demand · surfacing adjacent-market opportunities
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Screen 2 — role selection --------------------------------

Object.assign(window, { Overview_Summary, Overview_Topology });
