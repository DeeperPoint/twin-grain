// MarketForge — app shell.
//
// Four participant screens and an operator console, each declared with the
// capability it needs. A screen the session is not entitled to is not rendered,
// not in the nav, and its data is not fetched (live/twin-source.jsx). The API
// enforces the same boundary independently; this only decides what is worth
// putting on screen.
//
// There is no view switcher. Which screens exist is a property of the account,
// which is what it is in the product.

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "density": "comfortable",
  "accent": "#c2410c",
  "showGrid": true,
  "showKnowledgeByDefault": true
}/*EDITMODE-END*/;

function useTweaks() {
  const [tweaks, setTweaks] = React.useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('mf-tweaks') || 'null');
      return { ...TWEAK_DEFAULTS, ...(stored || {}) };
    } catch { return TWEAK_DEFAULTS; }
  });
  React.useEffect(() => {
    localStorage.setItem('mf-tweaks', JSON.stringify(tweaks));
    document.documentElement.style.setProperty('--accent', tweaks.accent);
    const hex = tweaks.accent.replace('#', '');
    const r = parseInt(hex.slice(0,2), 16);
    const g = parseInt(hex.slice(2,4), 16);
    const b = parseInt(hex.slice(4,6), 16);
    document.documentElement.style.setProperty('--accent-soft', `rgba(${r},${g},${b},0.18)`);
    document.documentElement.style.setProperty('--accent-ink',
      `rgb(${Math.max(0,r-60)},${Math.max(0,g-30)},${Math.max(0,b-5)})`);
  }, [tweaks]);
  return [tweaks, setTweaks];
}

function TweaksPanel({ tweaks, setTweaks, visible, onClose }) {
  if (!visible) return null;
  const update = (patch) => {
    setTweaks(t => ({ ...t, ...patch }));
    window.parent.postMessage({ type: '__edit_mode_set_keys', edits: patch }, '*');
  };
  return (
    <div className="tweaks-panel">
      <div className="hd">
        <h4>Tweaks</h4>
        <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--ink-3)', fontSize: 14 }}>×</button>
      </div>
      <div className="bd">
        <div className="row">
          <label>Accent</label>
          <div className="seg">
            {[['#c2410c','Amber'],['#0f5f4e','Jade'],['#1f4b6b','Steel'],['#7a2d5a','Plum']].map(([c,n]) => (
              <button key={c} className={tweaks.accent === c ? 'on' : ''} onClick={() => update({ accent: c })}
                style={{ display:'flex', alignItems:'center', gap:6, justifyContent:'center' }}>
                <span style={{ width:10, height:10, background:c, display:'inline-block' }} />{n}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <label>Density</label>
          <div className="seg">
            {['compact','comfortable','spacious'].map(d => (
              <button key={d} className={tweaks.density === d ? 'on' : ''} onClick={() => update({ density: d })}>{d}</button>
            ))}
          </div>
        </div>
        <div className="row">
          <div className={`toggle ${tweaks.showGrid ? 'on' : ''}`} onClick={() => update({ showGrid: !tweaks.showGrid })}>
            <span>Blueprint grid</span><div className="sw" />
          </div>
        </div>
        <div className="row">
          <div className={`toggle ${tweaks.showKnowledgeByDefault ? 'on' : ''}`} onClick={() => update({ showKnowledgeByDefault: !tweaks.showKnowledgeByDefault })}>
            <span>CommonContext default</span><div className="sw" />
          </div>
        </div>
      </div>
    </div>
  );
}

// The scripted walkthrough's operators. On a live twin the viewer is whoever is
// signed in, or nobody; live/session.jsx answers that instead.
const USERS = {
  shop:      { initials: 'JM', name: 'Joana Mendes',   role: 'Ops lead · Ardent Precision' },
  buyer:     { initials: 'LP', name: 'Lena Park',      role: 'Procurement · Helios Aero' },
  inspector: { initials: 'DV', name: 'Dmitri Volkov',  role: 'Metrology lead · Meridian' },
};

/* --- the screens --------------------------------------------------------
 *
 * `cap` is the capability a session needs for the screen to exist at all; a
 * tab may carry its own. Everything else here is presentation.
 */
const SCREENS = [
  {
    key: 'market', num: '01', label: 'Market', icon: 'home', group: 'TWIN',
    cap: 'market.view',
    title: 'Market',
    sub: () => {
      const live = TABS_LIVE();
      if (!live) return 'Market-wide twin state — scripted walkthrough.';
      const at = live.market.runFinishedAt;
      return 'Market-wide state from the showcase cache'
        + (at ? ', last rebuilt ' + String(at).replace('T', ' ').slice(0, 19) + ' UTC.' : '.');
    },
    tabs: null,
  },
  {
    key: 'profile', num: '02', label: 'Profile', icon: 'id', group: 'TWIN',
    cap: 'participants.view',
    title: (role) => PROFILES[role].name,
    sub: (role) => `${PROFILES[role].role} · ${PROFILES[role].callsign} · ${PROFILES[role].location}`,
    tabs: [
      { key: 'capabilities', label: 'CAPABILITIES' },
      { key: 'equipment',    label: 'EQUIPMENT' },
      { key: 'knowledge',    label: 'COMMONCONTEXT' },
      // Replaces the old AUDIT tab, which rendered the market feed when the
      // viewer had no standing to read the profile's own trail.
      { key: 'activity',     label: 'ACTIVITY', cap: 'activity.own' },
    ],
  },
  {
    key: 'matches', num: '03', label: 'Matches', icon: 'link', group: 'MATCHING',
    cap: 'matches.view',
    title: 'Matches',
    sub: 'Bidirectional evaluation · confidentiality preserved until mutual consent',
    tabs: [
      { key: 'candidates', label: 'CANDIDATES' },
      { key: 'compare',    label: 'COMPARISON' },
      { key: 'provenance', label: 'PROVENANCE' },
      { key: 'ledger',     label: 'LEDGER' },
    ],
  },
  {
    key: 'deal', num: '04', label: 'Deal', icon: 'doc', group: 'MATCHING',
    cap: 'deal.view',
    title: (role) => DEALS[role].title,
    sub: 'Identity gate, terms, approvals and risk',
    tabs: [
      { key: 'brief', label: 'BRIEF' },
      // Clauses and approvals were two tabs over one agreement.
      { key: 'terms', label: 'TERMS' },
      { key: 'risk',  label: 'RISK REGISTER' },
    ],
  },
  {
    key: 'console', num: '05', label: 'Operator console', icon: 'gear', group: 'OPERATOR',
    cap: 'ops.console',
    title: 'Operator console',
    sub: 'How this market is run — population, cache, approvals and accounts',
    tabs: [
      { key: 'operations', label: 'OPERATIONS', cap: 'ops.runs' },
      { key: 'feed',       label: 'EVENT FEED', cap: 'ops.feed' },
      { key: 'approvals',  label: 'APPROVALS',  cap: 'ops.approvals' },
      { key: 'accounts',   label: 'ACCOUNTS',   cap: 'ops.users' },
    ],
  },
];

function visibleScreens() {
  return SCREENS.filter((s) => window.TwinSession.can(s.cap));
}

function visibleTabs(screen, role) {
  if (!screen.tabs) return [];
  return withCounts(screen.tabs.filter((t) => !t.cap || window.TwinSession.can(t.cap)), role);
}

/* Tab badges carry the twin's real number or none at all. A stale count beside
 * a real market reads as a real number, which is the worst kind of wrong on a
 * screen like this. Counts are only shown where the number is a reason to
 * click; a count of "1 comparison" tells nobody anything. */
function withCounts(tabs, role) {
  const live = window.TWIN_META && window.TWIN_META.live ? window.TWIN_TABS : null;
  if (!live) return tabs;
  const slot = live.slots[role] || live.slots[Object.keys(live.slots)[0]] || null;
  const counts = {
    equipment:  slot ? (slot.schema || []).length || Object.keys((slot.persona || {}).fields || {}).length : null,
    knowledge:  slot ? slot.qa.length : null,
    candidates: slot ? slot.matches.length : null,
    ledger:     slot ? (slot.ledger || []).length : null,
    activity:   slot && slot.events ? slot.events.length : null,
    risk:       (live.deals && live.deals.risks || []).length,
    feed:       (live.activity || []).length,
    approvals:  live.ops && live.ops.dashboard ? live.ops.dashboard.pending_applications : null,
    accounts:   live.ops && Array.isArray(live.ops.users) ? live.ops.users.length : null,
  };
  return tabs.map((t) => {
    if (!(t.key in counts)) return { ...t, count: undefined };
    const n = counts[t.key];
    return { ...t, count: n || undefined };
  });
}

// --- Reset state on restart ---------------------------------------------
if (window.location.search.includes('restart=true') || window.location.hash.includes('restart')) {
  localStorage.removeItem('mf-stage');
  localStorage.removeItem('mf-screen');
  localStorage.removeItem('mf-role');
}

/* Old links used a numeric screen index over the seven-screen layout. Keeping
 * them working costs one map and saves every bookmark and every line of the
 * recording guide that points at one. */
const LEGACY_SCREEN = ['market', 'market', 'profile', 'matches', 'matches', 'deal', 'deal'];

// --- App ----------------------------------------------------------------

function App() {
  const [tweaks, setTweaks] = useTweaks();
  const [tweaksVisible, setTweaksVisible] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);

  const params = React.useMemo(() => new URLSearchParams(location.search), []);
  const [stage, setStage] = React.useState(() => {
    const s = params.get('stage') || localStorage.getItem('mf-stage') || 'landing';
    return s === 'login' ? 'signin' : s;
  });

  const [screenKey, setScreenKey] = React.useState(() => {
    const raw = params.get('screen') || localStorage.getItem('mf-screen') || 'market';
    if (/^\d+$/.test(raw)) return LEGACY_SCREEN[parseInt(raw, 10)] || 'market';
    return raw;
  });

  const [role, setRole] = React.useState(() => params.get('role') || localStorage.getItem('mf-role') || 'shop');
  const [ksOn, setKsOn] = React.useState(tweaks.showKnowledgeByDefault);
  const [subTab, setSubTab] = React.useState({});
  // The scripted story's identity reveal. `done` is set when the reveal
  // completes, which is what opens the deal behind it.
  const [reveal, setReveal] = React.useState({ you: false, them: false, done: false });

  const screens = visibleScreens();
  // A session that loses a capability (signing out of an admin account) must
  // not leave the app pointed at a screen that no longer exists.
  const screen = screens.find((s) => s.key === screenKey) || screens[0];
  const screenIdx = screens.indexOf(screen);

  const tabs = visibleTabs(screen, role);
  const tabKeys = tabs.map((t) => t.key);
  const tabParam = params.get('tab');
  const paramTab = tabParam && tabKeys.includes(tabParam) ? tabParam : null;
  const activeTab = (subTab[screen.key] && tabKeys.includes(subTab[screen.key]) ? subTab[screen.key] : null)
    || paramTab || (tabKeys.length ? tabKeys[0] : null);
  const setTab = (k) => setSubTab((s) => ({ ...s, [screen.key]: k }));

  const go = (key) => setScreenKey(key);
  const goIdx = (i) => {
    const next = screens[Math.max(0, Math.min(screens.length - 1, i))];
    if (next) setScreenKey(next.key);
  };

  React.useEffect(() => { localStorage.setItem('mf-screen', screen.key); }, [screen.key]);
  React.useEffect(() => { localStorage.setItem('mf-role', role); }, [role]);
  React.useEffect(() => { localStorage.setItem('mf-stage', stage); }, [stage]);

  React.useEffect(() => {
    const onMsg = (e) => {
      const t = e.data && e.data.type;
      if (t === '__activate_edit_mode') setTweaksVisible(true);
      if (t === '__deactivate_edit_mode') setTweaksVisible(false);
    };
    window.addEventListener('message', onMsg);
    window.parent.postMessage({ type: '__edit_mode_available' }, '*');
    return () => window.removeEventListener('message', onMsg);
  }, []);

  // Keyboard shortcuts, bounded by what this session can actually reach.
  React.useEffect(() => {
    if (stage !== 'app') return undefined;
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
      if (e.metaKey || e.ctrlKey) {
        if (e.key === 'k') { e.preventDefault(); window.TwinActions.search(role); }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'j') goIdx(screenIdx + 1);
      if (e.key === 'ArrowLeft'  || e.key === 'k') goIdx(screenIdx - 1);
      if (e.key >= '1' && e.key <= String(Math.min(9, screens.length))) goIdx(parseInt(e.key, 10) - 1);
      if (e.key === '[' && tabKeys.length) setTab(tabKeys[Math.max(0, tabKeys.indexOf(activeTab) - 1)]);
      if (e.key === ']' && tabKeys.length) setTab(tabKeys[Math.min(tabKeys.length - 1, tabKeys.indexOf(activeTab) + 1)]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, screenIdx, screens.length, activeTab, tabKeys.join(','), role]);

  const toLanding = () => { setStage('landing'); setScreenKey('market'); };
  const restart = toLanding;

  /* Signing out has to reach the API — the session is an HttpOnly cookie, so
   * dropping local state alone would leave the caller authenticated and the
   * next load would sign them back in. */
  const logout = () => {
    if (window.TWIN_META && window.TWIN_META.live && window.TwinSession.session()) {
      window.TwinActions.signOut();
      return;
    }
    toLanding();
  };

  const switchRole = (r) => { setRole(r); setScreenKey('market'); };

  // ---- pre-app stages
  if (stage === 'landing') {
    return <LandingPage onTryDemo={() => setStage('signin')} />;
  }
  if (stage === 'signin') {
    return <LoginPage
      onBack={() => setStage('landing')}
      onSignedIn={() => { localStorage.setItem('mf-stage', 'app'); location.reload(); }}
      onDemoSeats={() => setStage('pick')}
      onVisitor={() => setStage('app')}
    />;
  }
  if (stage === 'pick') {
    return <PersonaPick
      onBack={() => setStage('signin')}
      onPick={(r, session) => {
        setRole(r);
        setScreenKey('market');
        localStorage.setItem('mf-role', r);
        localStorage.setItem('mf-stage', 'app');
        // A real session only changes what is on screen on the next load,
        // because the screens read their data once at boot.
        if (session) location.reload();
        else setStage('app');
      }}
    />;
  }

  // ---- the app
  const densityPad = { compact: 0.9, comfortable: 1, spacious: 1.1 }[tweaks.density] || 1;
  const screenProps = { role, ksOn, onToggleKS: () => setKsOn((k) => !k) };
  const twin = window.TWIN_META || {};
  const live = !!twin.live;
  const ident = window.TwinSession.identity();
  const user = live
    ? { initials: ident.initials, name: ident.name, role: ident.role, badge: ident.badge }
    : USERS[role];

  const body = (() => {
    switch (screen.key) {
      case 'market':  return <Screen_Market onNext={() => go('matches')} />;
      case 'profile': return <Screen_Profile {...screenProps} activeTab={activeTab} onNext={() => go('matches')} />;
      case 'matches': return <Screen_Matches {...screenProps} activeTab={activeTab} onOpenDeal={() => go('deal')} />;
      case 'deal':    return <Screen_Deal role={role} activeTab={activeTab} onRestart={restart}
                               reveal={reveal} setReveal={setReveal} />;
      case 'console': return <ScreenAdmin activeTab={activeTab} />;
      default: return null;
    }
  })();

  const title = typeof screen.title === 'function' ? screen.title(role) : screen.title;
  const sub   = typeof screen.sub   === 'function' ? screen.sub(role)   : screen.sub;

  /* The scripted walkthrough's identity gate blocks the whole deal until both
   * sides opt in, so every deal tab renders the gate while it is closed.
   * Leaving the strip up offered three tabs that all did the same thing; the
   * gate held, but the navigation lied about being available. */
  const dealGated = !live && screen.key === 'deal' && !reveal.done;

  /* One primary action per screen, secondaries beside it. The old header put up
   * to three equal-weight buttons on a screen and left the eye to pick. */
  const actions = (() => {
    const can = (c) => window.TwinSession.can(c);
    switch (screen.key) {
      case 'market':
        return {
          ghost: can('search.live') ? [['Search twin', () => TwinActions.search(role)]] : [],
          primary: ['See candidates →', () => go('matches')],
        };
      case 'profile':
        return {
          ghost: [
            ...(can('profile.export') ? [['Export profile', () => TwinActions.exportProfile(role)]] : []),
            ['View public twin', () => TwinActions.viewPublicTwin(role)],
          ],
          primary: ['See matches →', () => go('matches')],
        };
      case 'matches':
        return {
          ghost: [['Download report', () => TwinActions.downloadReport(role)],
                  ['Share internally', () => TwinActions.shareInternally()]],
          primary: can('deal.view')
            ? ['Open deal →', () => go('deal')]
            : ['Sign in to open a deal', () => { setStage('signin'); }],
        };
      case 'deal':
        return {
          ghost: [
            ...(can('deal.act') ? [['Redline', () => TwinActions.redline()]] : []),
            ['Download', () => TwinActions.downloadBrief()],
          ],
          primary: can('deal.act') ? ['Countersign', () => TwinActions.countersign()] : null,
        };
      case 'console':
        return {
          ghost: [['Reload console', () => location.reload()]],
          primary: null,
        };
      default:
        return { ghost: [], primary: null };
    }
  })();

  return (
    <div className="mf-viewport">
      {/* The fake browser chrome is gone. It framed the product as a picture of
          itself and cost ~90px of vertical space on every screen. */}
      <div className={`mf-app mf-app-full ${tweaks.showGrid ? 'mf-grid-bg' : ''}`}
        style={{ fontSize: `${densityPad}em` }}
        onClick={() => { if (notifOpen) setNotifOpen(false); }}
        data-screen-label={`${screen.num} ${typeof title === 'string' ? title : 'Screen'}`}
      >
        <TopBar role={role} screen={screen} user={user} notifOpen={notifOpen} setNotifOpen={setNotifOpen} />

        <Sidebar screens={screens} screenKey={screen.key} onGo={go} role={role} user={user}
          onSwitchRole={switchRole} onLogout={logout} onSignIn={() => setStage('signin')} />

        <main className="mf-main">
          <div className="mf-main-head">
            <div className="row1">
              <div>
                <div className="mono-lbl" style={{ marginBottom: 6, color: 'var(--accent)' }}>
                  § {screen.num} · {screen.key.toUpperCase()}
                </div>
                <h1>{title}</h1>
                <div className="sub">{sub}</div>
              </div>
              <div className="actions">
                {!dealGated && actions.ghost.map(([label, fn]) => (
                  <button key={label} className="mf-btn sm ghost" onClick={fn}>{label}</button>
                ))}
                {!dealGated && actions.primary && (
                  <button className="mf-btn sm primary" onClick={actions.primary[1]}>{actions.primary[0]}</button>
                )}
                {dealGated && (
                  <span className="mono-lbl" style={{ color: 'var(--accent)' }}>
                    ◉ awaiting mutual consent
                  </span>
                )}
              </div>
            </div>

            {!dealGated && tabs.length > 1 && <Tabs tabs={tabs} active={activeTab} onChange={setTab} />}
          </div>

          {/* Falling back to scripted data must be obvious. */}
          {!live && twin.note ? (
            <div style={{
              margin: '0 0 2px', padding: '9px 20px', background: 'var(--warn-soft, #fdf3e3)',
              borderTop: '1px solid var(--line)', borderBottom: '2px solid var(--warn, #b45309)',
              fontSize: 12.5, color: 'var(--ink-2)', lineHeight: 1.5,
            }}>
              <strong style={{ color: 'var(--warn, #b45309)' }}>Scripted data.</strong>{' '}{twin.note}
            </div>
          ) : null}

          <div className="mf-screen" key={`${screen.key}-${activeTab}`}>
            {body}
          </div>

          <div className="mf-foot">
            <span className="dot" />
            <span>{live ? 'TWIN LIVE' : 'SCRIPTED'}</span>
            <span className="sep">|</span>
            <span>{live ? twin.market : 'SIM-4F82A'}</span>
            <span className="sep">|</span>
            <span>{user.name}{user.badge ? ' · ' + user.badge : ''}</span>
            <span className="sep">|</span>
            <span>{live ? twin.entities + ' entities' : '12,478 entities'}</span>
            <span className="sep">|</span>
            <span title={
              twin.snapshot
                ? 'Screens are reading a published snapshot of a real twin: every figure is a '
                  + 'recorded API response, but the write actions have no API to call.'
                : live ? 'Screens are reading a running twin at ' + twin.base
                  : twin.note || 'Scripted data'
            }>
              {twin.snapshot ? 'twin snapshot' : live ? 'live twin' : 'scripted'}
            </span>
            <span className="spacer" />
            <span className="shortcut"><span className="kbd">←</span><span className="kbd">→</span> screen</span>
            <span className="sep">|</span>
            <span className="shortcut"><span className="kbd">[</span><span className="kbd">]</span> tab</span>
            <span className="sep">|</span>
            <span className="shortcut"><span className="kbd">1</span>–<span className="kbd">{screens.length}</span> jump</span>
            <span className="sep">|</span>
            <span className="shortcut"><span className="kbd">⌘K</span> search</span>
            <span className="sep">|</span>
            <span onClick={restart} style={{ cursor: 'pointer' }}>↺ restart</span>
          </div>
        </main>

        {notifOpen && <NotifPopover onClose={() => setNotifOpen(false)} />}
      </div>

      <TweaksPanel tweaks={tweaks} setTweaks={setTweaks} visible={tweaksVisible} onClose={() => setTweaksVisible(false)} />
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));

// Fill the screens from a running twin before the first paint. With no twin
// reachable the scripted walkthrough renders exactly as it did, so the demo
// never depends on a backend being up.
if (window.TwinSource) {
  window.TwinSource.load().catch(() => null).then(() => root.render(<App />));
} else {
  root.render(<App />);
}
