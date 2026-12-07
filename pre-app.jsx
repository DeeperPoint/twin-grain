// Pre-app screens — Landing → Login → Persona picker. Shown before the windowed twin app.

// ---- Landing ----------------------------------------------------------

function LandingPage({ onTryDemo }) {
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="lp-root">
      {/* Top bar */}
      <header className="lp-top">
        <div className="lp-brand">
          <span className="mark" />
          <span className="name">MarketForge</span>
          <span className="ver">v2026.04 · sim</span>
        </div>
        <nav className="lp-nav">
          <a>Product</a>
          <a>Pipeline</a>
          <a href="guide.html" target="_blank" rel="noopener">Guide</a>
          <a href="live.html">Live console</a>
        </nav>
        <div className="lp-top-cta">
          <button className="mf-btn sm primary" onClick={onTryDemo}>Try live demo →</button>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero">
        <div className="lp-hero-copy">
          <div className="mono-lbl" style={{ color: 'var(--accent)' }}>
            § 01 · Digital twin of your market
          </div>
          <h1 className="lp-h1">
            Find the counterparty<br />
            before you ever introduce&nbsp;yourself.
          </h1>
          <p className="lp-lede">
            MarketForge runs a confidential simulation of your market — shops, buyers, inspectors —
            scored bidirectionally on every signal that matters. Identities stay closed until both sides
            opt in. Deals assemble themselves.
          </p>
          <div className="lp-cta-row">
            <button className="mf-btn primary" onClick={onTryDemo}>
              Try live demo <span className="arr">→</span>
            </button>
          </div>
          <div className="lp-meta">
            <span><span className="lp-dot ok" /> 60 synthetic participants</span>
            <span className="sep">·</span>
            <span>300 precomputed matches</span>
            <span className="sep">·</span>
            <span>no server · no model calls</span>
          </div>
        </div>

        {/* Matching pulse */}
        <div className="lp-hero-card">
          <div className="lp-card-head">
            <span className="mono-lbl">Matching pulse · live frame {String(tick).padStart(4,'0')}</span>
            <span className="mono-lbl" style={{ color: 'var(--accent)' }}>● SIM-4F82A</span>
          </div>
          <div className="lp-pulse">
            <div className="col">
              <div className="mono-lbl" style={{ marginBottom: 8 }}>SUPPLY</div>
              {['MS-0417','MS-2203','MS-0991','MS-1140','MS-0488'].map((n,i) => {
                const hot = (tick + i) % 5 === 0;
                return (
                  <div key={n} className={`node ${hot ? 'hot' : ''}`}>
                    <span>{n}</span>{hot && <span>●</span>}
                  </div>
                );
              })}
            </div>
            <div className="wires">
              <svg width="100%" height="100%" preserveAspectRatio="none">
                {[0,1,2].map(i => {
                  const y1 = 30 + ((tick*3 + i*7) % 5) * 34;
                  const y2 = 30 + ((tick*5 + i*3 + 2) % 5) * 34;
                  return (
                    <g key={`${tick}-${i}`}>
                      <line x1="0" y1={y1} x2="100%" y2={y2}
                        stroke="var(--accent)" strokeWidth="1.2" strokeDasharray="4 3" opacity="0.85" />
                      <circle cx="50%" cy={(y1+y2)/2} r="3" fill="var(--accent)">
                        <animate attributeName="r" values="2;5;2" dur="1.2s" repeatCount="indefinite" />
                      </circle>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="col right">
              <div className="mono-lbl" style={{ marginBottom: 8, textAlign: 'right' }}>DEMAND</div>
              {['BU-2208','BU-0117','BU-4409','BU-1002','BU-3390'].map((n,i) => {
                const hot = (tick + i + 2) % 5 === 0;
                return (
                  <div key={n} className={`node ${hot ? 'hot' : ''}`}>
                    {hot && <span>●</span>}<span style={{ marginLeft: 'auto' }}>{n}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="lp-card-foot">
            <span className="mono-lbl">Bidirectional · confidentiality-preserving · scored /100</span>
          </div>
        </div>
      </section>

      {/* 3-up roles */}
      <section className="lp-roles">
        <div className="lp-section-hd">
          <span className="mono-lbl" style={{ color: 'var(--accent)' }}>§ 02 · Participants</span>
          <h2 className="lp-h2">Three sides. One twin.</h2>
          <p className="lp-sub">
            Every participant is represented as a confidential twin — capabilities, certifications,
            capacity, uncertainty budgets. Matches clear only when every hard requirement is satisfied
            on both sides.
          </p>
        </div>
        <div className="lp-role-grid">
          {[
            { t: 'Machine shops', s: 'Supply side',
              b: 'You hold capacity, tooling and certifications. Surface in programs that fit your cell — without disclosing your book until a match clears.',
              stat: '1,248 shops', stat2: '41% avg. capacity',
            },
            { t: 'Buyers', s: 'Demand side',
              b: 'You have parts to make. Skip three weeks of RFQs — qualified suppliers who clear AS9100, ITAR, tolerance and delivery appear scored.',
              stat: '867 buyers', stat2: '4.2h avg. time-to-match',
            },
            { t: 'Inspectors', s: 'Verification side',
              b: 'You operate an accredited lab. Be surfaced on matches where your scope clears the 10:1 rule and your turnaround fits the buyer window.',
              stat: '312 labs', stat2: '100% accredited',
            },
          ].map(r => (
            <div key={r.t} className="lp-role-card">
              <div className="mono-lbl">{r.s}</div>
              <div className="lp-role-title">{r.t}</div>
              <p>{r.b}</p>
              <div className="lp-role-stats">
                <div><span className="mono-val">{r.stat}</span></div>
                <div><span className="mono-val">{r.stat2}</span></div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pipeline strip */}
      <section className="lp-pipeline">
        <div className="lp-section-hd">
          <span className="mono-lbl" style={{ color: 'var(--accent)' }}>§ 03 · Pipeline</span>
          <h2 className="lp-h2">Four engines. One outcome.</h2>
        </div>
        <div className="lp-pipe-grid">
          {[
            ['ClientSynth',  'v3.2', 'Synthesises twin participants from market priors and observed deltas.'],
            ['CommonContext','v2.1', 'Grounds domain ontology; closes data gaps and lifts match confidence.'],
            ['Cosolvent',    'v7.4', 'Runs bidirectional evaluation and confidentiality-preserving scoring.'],
            ['MarketForge',  '—',    'Orchestrates the pipeline, gates identity, assembles the deal brief.'],
          ].map(([t, v, b], i) => (
            <div key={t} className="lp-pipe">
              <div className="lp-pipe-n">0{i+1}</div>
              <div className="lp-pipe-body">
                <div className="lp-pipe-title">
                  <span>{t}</span>
                  <span className="mono-lbl">{v}</span>
                </div>
                <p>{b}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-foot">
        <div className="lp-brand">
          <span className="mark" />
          <span className="name">MarketForge</span>
        </div>
        <div className="lp-foot-meta">
          <span className="mono-lbl">© 2026 · Simulation environment · sim / read-only</span>
          <span className="mono-lbl">Static showcase build · matches computed once · no model calls</span>
        </div>
        <div className="lp-foot-links">
        </div>
      </footer>
    </div>
  );
}

// ---- Login ------------------------------------------------------------

/* Sign-in talks to the API.
 *
 * This form used to resolve on a 650ms setTimeout and call onSignedIn()
 * regardless of what was typed, with three invented machine-shop addresses
 * pre-filled. None of those accounts exists on any twin, so every one of them
 * would have failed against a real backend — the timer was the only reason it
 * ever appeared to work. It now posts to /api/auth/login and reports what came
 * back.
 *
 * No credentials are pre-filled or suggested. The two ways in that do not need
 * a password are both real endpoints, offered explicitly: a demo seat
 * (/api/auth/demo-persona, open only while the twin runs in demo mode) and
 * carrying on anonymously against the public showcase cache.
 */

function apiBase() {
  if (window.TwinSource && window.TwinSource.base) return window.TwinSource.base();
  const DEFAULT = window.TWIN_DEFAULT_BASE || 'http://localhost:18000';
  try { return localStorage.getItem('twin.apiBase') || DEFAULT; } catch (e) { return DEFAULT; }
}

async function postJSON(path, body) {
  const res = await fetch(apiBase() + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body || {}),
  });
  const ctype = res.headers.get('content-type') || '';
  const payload = ctype.includes('json') ? await res.json().catch(() => null) : await res.text();
  if (!res.ok) {
    const detail = payload && typeof payload === 'object'
      ? (payload.detail || JSON.stringify(payload))
      : String(payload || '');
    const err = new Error(detail || ('HTTP ' + res.status));
    err.status = res.status;
    throw err;
  }
  return payload;
}

function ssoNotice(provider) {
  const msg = provider + ' SSO is not configured on this deployment — sign in with the credential form.';
  if (window.TwinActions && window.TwinActions.toast) window.TwinActions.toast(msg, 'warn');
  else window.alert(msg);
}

function LoginPage({ onBack, onSignedIn, onVisitor, onDemoSeats }) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(null);
  const emailRef = React.useRef(null);

  const twinLive = !!(window.TWIN_META && window.TWIN_META.live);
  const snapshot = !!(window.TWIN_META && window.TWIN_META.snapshot);

  React.useEffect(() => { if (emailRef.current) emailRef.current.focus(); }, []);

  const submit = async (e) => {
    if (e) e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError({ kind: 'input', message: 'Enter an email address and a password.' });
      return;
    }
    if (!twinLive) {
      setError({
        kind: 'offline',
        message: snapshot
          ? 'This is a published snapshot of a twin. Every figure on these screens is a recorded '
            + 'response, but there is no API behind it to authenticate against.'
          : 'No twin is reachable at ' + apiBase() + ', so there is nothing to sign in to. '
            + 'Start a twin, or carry on into the walkthrough below.',
      });
      return;
    }

    setBusy(true);
    try {
      const me = await postJSON('/api/auth/login', { email: email.trim(), password });
      /* The screens read their data once, at boot, so a new session only takes
       * effect on the next load. Reloading is what makes the role actually
       * change what is on screen. */
      onSignedIn(me);
    } catch (err) {
      setBusy(false);
      if (err.status === 401 || err.status === 400) {
        setError({ kind: 'auth', message: 'That email and password were not recognised on this twin.' });
      } else if (err.status === 429) {
        setError({ kind: 'auth', message: 'Too many attempts. Wait a moment and try again.' });
      } else if (err.status === undefined) {
        setError({
          kind: 'network',
          message: 'Could not reach ' + apiBase() + '. Either the API is not running, or its CORS '
            + 'allowlist does not include ' + location.origin + '.',
        });
      } else {
        setError({ kind: 'auth', message: err.message });
      }
    }
  };

  return (
    <div className="lg-root">
      <div className="lg-left">
        <div className="lg-left-top">
          <div className="lp-brand">
            <span className="mark" />
            <span className="name">MarketForge</span>
          </div>
          <button className="mf-btn sm ghost" onClick={onBack}>← Back to site</button>
        </div>

        <div className="lg-form-wrap">
          <div className="mono-lbl" style={{ color: 'var(--accent)', marginBottom: 14 }}>§ SIGN IN</div>
          <h2 className="lp-h2" style={{ marginBottom: 6 }}>Sign in to your market.</h2>
          <p style={{ color: 'var(--ink-3)', fontSize: 13.5, margin: '0 0 28px', maxWidth: 440 }}>
            What you can see is decided by your account. Participants see their own profile, matches
            and deals; market operators also see the operator console.
          </p>

          <form className="lg-form" onSubmit={submit} noValidate>
            <label className="lg-field">
              <span className="mono-lbl">Work email</span>
              <input
                ref={emailRef}
                type="email"
                value={email}
                onChange={e => { setEmail(e.target.value); setError(null); }}
                autoComplete="username"
                spellCheck="false"
                placeholder="you@yourcompany.com"
                aria-invalid={error && error.kind === 'auth' ? 'true' : 'false'}
              />
            </label>
            <label className="lg-field">
              <span className="mono-lbl">Password</span>
              <input
                type="password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError(null); }}
                autoComplete="current-password"
                placeholder="••••••••"
                aria-invalid={error && error.kind === 'auth' ? 'true' : 'false'}
              />
            </label>

            {error && (
              <div role="alert" style={{
                background: error.kind === 'auth' ? 'var(--bad-soft, #fdecec)' : 'var(--warn-soft, #fdf3e3)',
                borderLeft: '3px solid ' + (error.kind === 'auth' ? 'var(--bad, #7f1d1d)' : 'var(--warn, #b45309)'),
                padding: '10px 12px', fontSize: 12.5, lineHeight: 1.5, color: 'var(--ink-2)',
              }}>
                {error.message}
              </div>
            )}

            <button type="submit" className="mf-btn primary"
              style={{ width: '100%', padding: '10px 14px', marginTop: 4 }} disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in →'}
            </button>

            <div className="lg-sso">
              <div className="lg-div"><span>or continue with</span></div>
              <div className="lg-sso-row">
                <button type="button" className="mf-btn" onClick={() => ssoNotice('Okta')}>
                  <span className="sso-mark" style={{ background: '#2f6fed' }} /> Okta
                </button>
                <button type="button" className="mf-btn" onClick={() => ssoNotice('Microsoft Entra')}>
                  <span className="sso-mark" style={{ background: '#161616' }} /> Microsoft Entra
                </button>
                <button type="button" className="mf-btn" onClick={() => ssoNotice('Hardware key')}>
                  <span className="sso-mark" style={{ background: '#c2410c' }} /> Hardware key
                </button>
              </div>
            </div>
          </form>

          <div className="lg-demo">
            <div className="lg-demo-hd">
              <span className="mono-lbl" style={{ color: 'var(--accent)' }}>◆ NO ACCOUNT?</span>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              <button type="button" className="mf-btn" style={{ justifyContent: 'space-between', width: '100%' }}
                onClick={onDemoSeats}>
                <span>Enter as a demo participant</span>
                <span className="mono-lbl">seat →</span>
              </button>
              <button type="button" className="mf-btn ghost" style={{ justifyContent: 'space-between', width: '100%' }}
                onClick={onVisitor}>
                <span>Browse as a visitor</span>
                <span className="mono-lbl">no session →</span>
              </button>
            </div>
            <div className="mono-lbl" style={{ marginTop: 10, color: 'var(--ink-4)', lineHeight: 1.6 }}>
              A demo seat signs you in as one of this market&rsquo;s imported participants.
              A visitor reads the public showcase cache only — no profile, no deals, no console.
            </div>
          </div>
        </div>

        <div className="lg-foot">
          <span className="mono-lbl">&copy; 2026 MarketForge</span>
          <span className="mono-lbl"><a>Privacy</a> · <a>Terms</a> · <a>Status</a></span>
        </div>
      </div>

      <div className="lg-right">
        <div className="lg-right-panel">
          <div className="mono-lbl" style={{ color: 'rgba(247,245,239,0.55)' }}>§ TWIN FABRIC</div>
          <div className="lg-quote serif">
            &ldquo;We cleared a Tier-2 aerospace buyer in four hours. Nothing about us was disclosed until
            the match held on both sides.&rdquo;
          </div>
          <div className="lg-attrib">
            <div className="av">RK</div>
            <div>
              <div style={{ fontWeight: 500 }}>R. Kowalski</div>
              <div className="mono-lbl" style={{ color: 'rgba(247,245,239,0.55)' }}>
                COO · Ardent Precision Works
              </div>
            </div>
          </div>

          <LoginStats />

          {/* Blueprint grid decoration */}
          <div className="lg-grid-dec" />
        </div>
      </div>
    </div>
  );
}

/* The four figures beside the sign-in form were hardcoded — "12,478 entities",
 * "1,204 active matches" — beside a market that holds neither. Against a live
 * twin they come from what the twin actually loaded; with no twin reachable the
 * panel says so instead of quoting numbers. */
function LoginStats() {
  const meta = window.TWIN_META || {};
  const tabs = meta.live ? (window.TWIN_TABS || null) : null;
  if (!tabs) {
    return (
      <div className="mono-lbl" style={{ color: 'rgba(247,245,239,0.55)', lineHeight: 1.7 }}>
        No twin reachable — figures appear here once one is.
      </div>
    );
  }
  const stats = [
    [String(tabs.market.personas), 'participants cached'],
    [tabs.market.matchSets === null ? '—' : String(tabs.market.matchSets), 'match sets'],
    [String((tabs.market.types || []).length), 'participant types'],
    [String((tabs.runs || []).length), 'precompute runs'],
  ];
  return (
    <div className="lg-stats">
      {stats.map(([v, l]) => (
        <div key={l}>
          <div className="mono-val" style={{ fontSize: 18, color: 'var(--paper)' }}>{v}</div>
          <div className="mono-lbl" style={{ color: 'rgba(247,245,239,0.55)' }}>{l}</div>
        </div>
      ))}
    </div>
  );
}

// ---- Persona picker ---------------------------------------------------

/* Taking a seat opens a real session.
 *
 * This used to set a string in localStorage, which is why the "role" it chose
 * could never restrict anything: no session existed, so the twin had no role to
 * enforce and the API saw an anonymous caller. A seat now posts to
 * /api/auth/demo-persona and the twin reloads under that participant — which is
 * also why the shop that appears is a different one each time. Both markets'
 * contracts disable public signup, so this is the only way in without
 * credentials, and it is open only while the twin runs in demo mode.
 */
function PersonaPick({ onPick, onBack }) {
  const [hover, setHover] = React.useState(null);
  const [busy, setBusy] = React.useState(null);
  const [error, setError] = React.useState(null);

  const twinLive = !!(window.TWIN_META && window.TWIN_META.live);

  /* The seat keys below are this walkthrough's own slots. The participant type
   * the API needs is the market's, so it is read off the loaded slot rather
   * than assumed — a grain market has no "machine_shop". */
  const slugFor = (key) => {
    const tabs = twinLive ? (window.TWIN_TABS || null) : null;
    if (!tabs || !tabs.slots) return null;
    const slot = tabs.slots[key];
    return (slot && slot.typeDef && slot.typeDef.slug) || null;
  };

  const take = async (key) => {
    setError(null);
    if (!twinLive) {
      /* No twin: the scripted walkthrough has no session to open, so the seat
       * selects the story slot exactly as it always did. */
      onPick(key);
      return;
    }
    const slug = slugFor(key);
    if (!slug) {
      setError('This market has no participant type behind that seat. Pick one the twin actually loaded.');
      return;
    }
    setBusy(key);
    try {
      const res = await postJSON('/api/auth/demo-persona', { participant_type: slug });
      onPick(key, res);
    } catch (err) {
      setBusy(null);
      if (err.status === 403) {
        setError('Persona sign-in is open only in demo mode. Start the API with DEMO_MODE=live and try again.');
      } else if (err.status === 404) {
        setError('No synthetic ' + slug.replace(/_/g, ' ') + ' available to sign in as — import a population first.');
      } else if (err.status === undefined) {
        setError('Could not reach ' + apiBase() + '. The API may not be running.');
      } else {
        setError(err.message);
      }
    }
  };

  const personas = [
    {
      key: 'shop',
      email: 'joana.mendes@ardent-precision.com',
      callsign: 'MS-0417',
      name: 'Joana Mendes',
      title: 'Operations lead',
      org: 'Ardent Precision Works',
      side: 'Supply side',
      blurb: '5-axis shop, 34 heads. AS9100D + ITAR. Inconel 718 stocking position. Q3 capacity 38% open.',
      stats: [['41%', 'capacity open'], ['6', 'active matches'], ['2', 'knowledge gaps']],
      seen: '3 min ago · Grand Rapids, MI',
    },
    {
      key: 'buyer',
      email: 'lena.park@helios-aero.com',
      callsign: 'BU-2208',
      name: 'Lena Park',
      title: 'Strategic procurement',
      org: 'Helios Aerospace Systems',
      side: 'Demand side',
      blurb: 'Tier-2 aerospace. 210 heads. 12-part Inconel 718 program Q3. Requires AS9100D + ITAR.',
      stats: [['12', 'parts in scope'], ['4', 'candidate shops'], ['1', 'mutual match']],
      seen: 'Yesterday · Torrance, CA',
    },
    {
      key: 'inspector',
      email: 'dmitri.volkov@meridian-metrology.com',
      callsign: 'IN-0091',
      name: 'Dmitri Volkov',
      title: 'Metrology lead',
      org: 'Meridian Metrology Services',
      side: 'Verification side',
      blurb: 'ISO/IEC 17025 lab. Zeiss Prismo CMM. ±0.0001" uncertainty budget. 5-day FAI turnaround.',
      stats: [['±0.0001"', 'uncertainty'], ['5 d', 'turnaround'], ['89', 'FAIs in flight']],
      seen: '12 min ago · Independence, OH',
    },
  ];

  return (
    <div className="pp-root">
      <header className="pp-top">
        <div className="lp-brand">
          <span className="mark" />
          <span className="name">MarketForge</span>
        </div>
        <div className="pp-top-meta">
          <span className="mono-lbl">Live demo · choose a seat to enter</span>
          <button className="mf-btn sm ghost" onClick={onBack}>← Back to landing</button>
        </div>
      </header>

      <div className="pp-body">
        <div className="pp-hd">
          <div className="mono-lbl" style={{ color: 'var(--accent)' }}>§ ENTER AS · 1 OF 3 SEATS</div>
          <h1 className="lp-h1" style={{ fontSize: 40, margin: '8px 0 10px' }}>Which seat are you taking today?</h1>
          <p className="lp-lede" style={{ maxWidth: 680 }}>
            One seat per side of the market. Taking a seat signs you in as one of this market&rsquo;s
            imported participants, so what you can see from here on is what that participant can see.
          </p>
          {error && (
            <div role="alert" style={{
              marginTop: 14, maxWidth: 680, background: 'var(--warn-soft, #fdf3e3)',
              borderLeft: '3px solid var(--warn, #b45309)', padding: '10px 12px',
              fontSize: 12.5, lineHeight: 1.5, color: 'var(--ink-2)',
            }}>{error}</div>
          )}
        </div>

        <div className="pp-grid">
          {personas.map(p => (
            <button
              key={p.key}
              className={`pp-card ${hover === p.key ? 'hov' : ''}`}
              onMouseEnter={() => setHover(p.key)}
              onMouseLeave={() => setHover(null)}
              onClick={() => take(p.key)}
              disabled={!!busy}
              aria-busy={busy === p.key ? 'true' : 'false'}
            >
              <div className="pp-card-top">
                <div className="pp-av">
                  {p.name.split(' ').map(s => s[0]).join('')}
                </div>
                <div style={{ flex: 1 }}>
                  <div className="mono-lbl">{p.side} · {p.callsign}</div>
                  <div className="pp-name">{p.name}</div>
                  <div className="pp-sub">{p.title} · {p.org}</div>
                </div>
                <div className="pp-enter-arrow">→</div>
              </div>
              <p className="pp-blurb">{p.blurb}</p>
              <div className="pp-stats">
                {p.stats.map(([v, l], i) => (
                  <div key={l} style={{ borderRight: i < 2 ? '1px solid var(--line)' : 'none' }}>
                    <div className="mono-val">{v}</div>
                    <div className="mono-lbl">{l}</div>
                  </div>
                ))}
              </div>
              <div className="pp-card-foot">
                <span className="mono-lbl">
                  <span className="lp-dot ok" /> last seen {p.seen}
                </span>
                <span className="mono-lbl">enter →</span>
              </div>
            </button>
          ))}
        </div>

        <div className="pp-hint">
          <span className="mono-lbl" style={{ color: 'var(--ink-3)' }}>
            ◆ Every seat sees a different market. A seat is a participant, not an operator — the
            operator console needs an account with the admin role.
          </span>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { LandingPage, LoginPage, PersonaPick });
