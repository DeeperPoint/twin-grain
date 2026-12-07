// Sidebar + topbar shell.
//
// The nav is built from the screens the session is entitled to, passed in by
// app.jsx — not from a fixed list with some entries dimmed. A disabled nav item
// that never enables is a dead end wearing a label, and there were four of them
// here (Simulations, CommonContext, Audit log, Settings), none of which went
// anywhere.

function NavIcon({ kind }) {
  const props = { width: 13, height: 13, viewBox: '0 0 13 13', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2 };
  switch (kind) {
    case 'home': return <svg {...props}><path d="M2 6 L6.5 2 L11 6 V11 H2 Z"/><path d="M5 11 V8 H8 V11"/></svg>;
    case 'user': return <svg {...props}><circle cx="6.5" cy="4.5" r="2"/><path d="M2.5 11 a4 3 0 0 1 8 0"/></svg>;
    case 'id':   return <svg {...props}><rect x="1.5" y="2.5" width="10" height="8"/><circle cx="4.5" cy="6.2" r="1.2"/><line x1="7" y1="5" x2="10" y2="5"/><line x1="7" y1="7" x2="10" y2="7"/></svg>;
    case 'grid': return <svg {...props}><rect x="1.5" y="1.5" width="4" height="4"/><rect x="7.5" y="1.5" width="4" height="4"/><rect x="1.5" y="7.5" width="4" height="4"/><rect x="7.5" y="7.5" width="4" height="4"/></svg>;
    case 'link': return <svg {...props}><rect x="1.5" y="4" width="5" height="5" rx="1"/><rect x="6.5" y="4" width="5" height="5" rx="1"/><line x1="4" y1="6.5" x2="9" y2="6.5"/></svg>;
    case 'lock': return <svg {...props}><rect x="2.5" y="5.5" width="8" height="6"/><path d="M4 5.5 V3.5 a2.5 2.5 0 0 1 5 0 V5.5"/></svg>;
    case 'doc':  return <svg {...props}><path d="M3 1.5 H8 L10.5 4 V11.5 H3 Z"/><line x1="4.5" y1="6" x2="9" y2="6"/><line x1="4.5" y1="8" x2="9" y2="8"/><line x1="4.5" y1="10" x2="7" y2="10"/></svg>;
    case 'gear': return <svg {...props}><circle cx="6.5" cy="6.5" r="1.6"/><path d="M6.5 1.5 V3 M6.5 10 V11.5 M1.5 6.5 H3 M10 6.5 H11.5 M3 3 L4 4 M9 9 L10 10 M3 10 L4 9 M9 4 L10 3"/></svg>;
    default: return null;
  }
}

function Sidebar({ screens, screenKey, onGo, role, user, onSwitchRole, onLogout, onSignIn }) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const live = !!(window.TWIN_META && window.TWIN_META.live);
  const session = window.TwinSession.session();
  const tier = window.TwinSession.tier();

  // Group the entitled screens in the order they were declared.
  const groups = [];
  screens.forEach((s) => {
    const g = groups.find((x) => x.name === (s.group || 'TWIN'));
    if (g) g.items.push(s);
    else groups.push({ name: s.group || 'TWIN', items: [s] });
  });

  const roleOpts = [
    { key: 'shop', label: 'Producer', sub: '30 in the showcase cache' },
    { key: 'buyer', label: 'Buyer', sub: '30 in the showcase cache' },
  ];

  return (
    <aside className="mf-sidebar">
      {groups.map((group) => (
        <div key={group.name}>
          <div className="sb-group">
            {group.name}
            {group.name === 'OPERATOR' && (
              <span style={{ float: 'right', color: 'var(--accent)' }}>admin</span>
            )}
            {group.name === 'TWIN' && live && (
              <span style={{ float: 'right', color: 'var(--accent)' }}>live</span>
            )}
          </div>
          {group.items.map((item) => (
            <div
              key={item.key}
              className={`sb-item ${screenKey === item.key ? 'active' : ''}`}
              onClick={() => onGo(item.key)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onGo(item.key); } }}
              aria-current={screenKey === item.key ? 'page' : undefined}
              style={{ cursor: 'pointer' }}
            >
              <span className="num">{item.num}</span>
              <span className="icon"><NavIcon kind={item.icon} /></span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      ))}

      {/* What this session cannot reach, said once rather than shown as dead
          nav. A visitor should know a sign-in exists; they should not be shown
          four greyed-out destinations that never light up. */}
      {live && tier === 'anonymous' && (
        <div style={{ padding: '14px 14px 0' }}>
          <div className="sb-group" style={{ paddingLeft: 0 }}>SIGNED OUT</div>
          <div style={{ fontSize: 11.5, color: 'var(--ink-3)', lineHeight: 1.6, marginBottom: 10 }}>
            Deals and your own activity need an account. The market, participants and match
            reports are public.
          </div>
          <button className="mf-btn sm primary" style={{ width: '100%' }} onClick={onSignIn}>Sign in</button>
        </div>
      )}

      <div className="sb-foot" style={{ position: 'relative' }}>
        {menuOpen && (
          <div className="sb-menu" onClick={(e) => e.stopPropagation()}>
            {onSwitchRole && (
              <>
                <div className="sb-menu-hd"><span className="mono-lbl">Switch persona · same twin, other side</span></div>
                {roleOpts.map((r) => (
                  <div key={r.key}
                    className={`sb-menu-item ${role === r.key ? 'on' : ''}`}
                    onClick={() => { onSwitchRole(r.key); setMenuOpen(false); }}>
                    <div className="av">{{ shop: 'PR', buyer: 'BU' }[r.key]}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="lbl">{r.label}</div>
                      <div className="sub">{r.sub}</div>
                    </div>
                    {role === r.key && <span style={{ color: 'var(--accent)' }}>●</span>}
                  </div>
                ))}
                <div className="sb-menu-divider" />
              </>
            )}
            {live && !session ? (
              <div className="sb-menu-item" onClick={() => { setMenuOpen(false); onSignIn(); }}>
                <div className="av">→</div>
                <div style={{ flex: 1 }}>
                  <div className="lbl">Sign in</div>
                  <div className="sub">Open a session on this market</div>
                </div>
              </div>
            ) : (
              <div className="sb-menu-item logout" style={{ display: (window.TWIN_META && window.TWIN_META.snapshot) ? 'none' : undefined }} onClick={() => { setMenuOpen(false); onLogout && onLogout(); }}>
                <div className="av logout-av">↩</div>
                <div style={{ flex: 1 }}>
                  <div className="lbl">{live && session ? 'Sign out' : 'Log out'}</div>
                  <div className="sub">{live && session ? 'Ends the session on the server' : 'Return to landing page'}</div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="usr" onClick={(e) => { e.stopPropagation(); setMenuOpen((o) => !o); }}
          role="button" tabIndex={0} aria-expanded={menuOpen}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMenuOpen((o) => !o); } }}
          style={{ cursor: 'pointer' }}>
          <div className="avatar">{user.initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--sans)', fontSize: 12, color: 'var(--ink)', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.name}
            </div>
            <div style={{ fontSize: 10, color: 'var(--ink-3)', marginTop: 1 }}>{user.role}</div>
          </div>
          <span style={{ color: 'var(--ink-4)', transform: menuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 160ms' }}>⌄</span>
        </div>

        {/* This said "Org · <persona>" for everyone, naming whichever profile
            the screens happened to be displaying. For an operator that is not
            their org, and for a participant it is usually somebody else's — the
            displayed slot comes from the showcase cache, not from the session. */}
        {live ? (
          <div>Market · <span style={{ color: 'var(--ink-2)' }}>
            {(window.TWIN_META && window.TWIN_META.market) || 'twin'}
          </span></div>
        ) : (
          <div>Org · <span style={{ color: 'var(--ink-2)' }}>{PROFILES[role].name}</span></div>
        )}
        <div>Access · <span style={{ color: 'var(--accent)' }}>
          {tier === 'admin' ? 'operator' : tier === 'participant' ? 'participant' : 'public read-only'}
        </span></div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>Build 2026.11</span>
          {/* Said "log out" and called onSignIn in the scripted walkthrough,
              where there is nothing to sign in to. The label and the action
              now agree in all three states. */}
          <span onClick={!live || session ? onLogout : onSignIn}
            style={{ color: 'var(--ink-3)', cursor: 'pointer' }}
            onMouseEnter={(e) => e.currentTarget.style.color = 'var(--accent)'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--ink-3)'}>
            {live && session ? 'sign out ↩' : live ? 'sign in →' : 'log out ↩'}
          </span>
        </div>
      </div>
    </aside>
  );
}

function TopBar({ role, screen, user, notifOpen, setNotifOpen }) {
  const live = !!(window.TWIN_META && window.TWIN_META.live);
  const tier = window.TwinSession.tier();
  const market = (window.TWIN_META && window.TWIN_META.market) || 'Workspace';

  /* A breadcrumb should say where you are. This one used to insert the
   * displayed persona's name as the middle step on every screen, including the
   * operator console, which sits under no participant at all. */
  const crumbs = [[live ? market : 'Workspace', null]];
  if (screen.key === 'profile') crumbs.push([PROFILES[role].name, null]);
  crumbs.push([screen.label, 'current']);

  /* The bell used to show market telemetry to everyone. What it shows now
   * depends on standing: an operator sees the market record, a participant sees
   * their own profile's trail, and a visitor has neither — so there is nothing
   * to ring about and no bell. */
  const feed = notifFeed();

  return (
    <div className="mf-topbar">
      <div className="logo-slot">
        <span className="mark" />
        <span className="name">MarketForge</span>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--ink-4)', letterSpacing: '0.1em' }}>
          v2026.11
        </span>
      </div>

      <nav className="crumbs" aria-label="Breadcrumb">
        {crumbs.map(([t, cur], i) => (
          <React.Fragment key={i}>
            {i > 0 && <span className="sep">/</span>}
            <a className={cur ? 'cur' : ''} aria-current={cur ? 'page' : undefined}>{t}</a>
          </React.Fragment>
        ))}
      </nav>

      {window.TwinSession.can('search.live') ? (
        <div className="search" style={{ cursor: 'pointer' }} title="Search the twin's indexed profiles"
          role="button" tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') window.TwinActions.search(role); }}
          onClick={() => window.TwinActions && window.TwinActions.search(role)}>
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.2">
            <circle cx="5" cy="5" r="3.5"/><line x1="7.5" y1="7.5" x2="10" y2="10"/>
          </svg>
          <span>Search twin · callsigns, certs, materials</span>
          <span className="kbd">⌘K</span>
        </div>
      ) : <span className="spacer" />}

      <span className="spacer" />

      <span className="session-pill" title={
        tier === 'admin' ? 'Signed in as a market operator'
          : tier === 'participant' ? 'Signed in as a participant'
            : 'No session — reading the public showcase cache'
      }>
        <span className="dot" />
        {live
          ? (tier === 'admin' ? 'OPERATOR' : tier === 'participant' ? 'PARTICIPANT' : 'VISITOR')
          : 'SIM-4F82A · ' + PROFILES[role].callsign}
      </span>

      {feed ? (
        <span className="tb-item" onClick={() => setNotifOpen(!notifOpen)}
          role="button" tabIndex={0} aria-expanded={notifOpen}
          onKeyDown={(e) => { if (e.key === 'Enter') setNotifOpen(!notifOpen); }}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2">
            <path d="M3 9 V5.5 a3 3 0 0 1 6 0 V9"/><path d="M2 9 H10"/><path d="M5 10.5 a1 1 0 0 0 2 0"/>
          </svg>
          <span>{feed.label}</span>
          {feed.items.length ? <span className="bd">{feed.items.length}</span> : null}
        </span>
      ) : null}

      <span className="tb-item" style={{ paddingRight: 14 }}>
        <div style={{
          width: 20, height: 20, background: 'var(--ink)', color: 'var(--paper)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 9, fontWeight: 600, fontFamily: 'var(--mono)',
        }}>{user.initials}</div>
      </span>
    </div>
  );
}

/* One place decides what the bell holds, so the popover and the badge can never
 * disagree about it. */
function notifFeed() {
  const meta = window.TWIN_META || {};
  const tabs = meta.live ? (window.TWIN_TABS || null) : null;

  if (!tabs) {
    // Scripted walkthrough: the story's own notifications.
    return {
      label: 'Activity',
      scope: 'scripted',
      items: [
        { t: '08:12:04', dot: 'var(--ok)',     title: 'Mutual match opened', body: 'BU-████ cleared all hard requirements · MF-2026-04-0412', tag: 'match' },
        { t: '08:09:18', dot: 'var(--accent)', title: 'CommonContext applied', body: 'Tolerance field + surface finish signal now scoring', tag: 'ks' },
        { t: '08:04:55', dot: 'var(--info)',   title: 'Identity reveal queued', body: 'Awaiting counterparty consent on MF-2026-04-0388', tag: 'reveal' },
        { t: '07:52:11', dot: 'var(--ink-4)',  title: 'Twin re-simulated', body: '12,478 synthetic entities · 342 deltas since 04:00', tag: 'sync' },
      ],
    };
  }

  const asItem = (e) => ({
    t: String(e.created_at || '').slice(11, 19) || '—',
    dot: ({
      'population.imported': 'var(--ok)',
      'showcase.precomputed': 'var(--accent)',
      'profile.indexed': 'var(--info)',
    })[e.event] || 'var(--ink-4)',
    title: e.event,
    body: e.detail || '—',
    tag: String(e.event || '').split('.')[0],
  });

  if (window.TwinSession.can('ops.feed')) {
    return { label: 'Market activity', scope: 'market', items: (tabs.activity || []).slice(0, 6).map(asItem) };
  }
  if (window.TwinSession.can('activity.own') && tabs.ownEvents) {
    return { label: 'Your activity', scope: 'own', items: (tabs.ownEvents || []).slice(0, 6).map(asItem) };
  }
  // A visitor has no activity of their own and no standing to read the market's.
  return null;
}

function NotifPopover({ onClose }) {
  const feed = notifFeed();
  if (!feed) return null;
  const items = feed.items.slice();
  if (!items.length) {
    items.push({ t: '—', dot: 'var(--ink-4)', title: 'nothing recorded yet', body: 'No activity on this twin.', tag: 'idle' });
  }
  return (
    <div className="notif-pop" onClick={(e) => e.stopPropagation()}>
      <div className="hd">
        <span className="mono-lbl" style={{ color: 'var(--ink)' }}>
          {feed.scope === 'own' ? 'Your profile · recent' : feed.scope === 'market' ? 'Market · recent' : 'Activity · last 24h'}
        </span>
        <span className="mono-lbl" style={{ color: 'var(--ink-4)' }}>{feed.scope}</span>
      </div>
      {items.map((n, i) => (
        <div key={i} className="item">
          <span style={{ width: 6, height: 6, background: n.dot, borderRadius: '50%', marginTop: 6 }} />
          <div>
            <div style={{ fontWeight: 500, color: 'var(--ink)', marginBottom: 2 }}>{n.title}</div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-3)', lineHeight: 1.4 }}>{n.body}</div>
            <div className="mono-lbl" style={{ marginTop: 4, fontSize: 9 }}>{n.tag}</div>
          </div>
          <span className="mono-lbl" style={{ fontSize: 9 }}>{n.t}</span>
        </div>
      ))}
    </div>
  );
}

Object.assign(window, { Sidebar, TopBar, NotifPopover, notifFeed });
