/* The console shell: navigation, connection settings, and the request log.
 *
 * Boot sequence is deliberately forgiving. The API may be down, you may not be
 * signed in, and you may not be an admin — none of those should leave a blank
 * page, so each probe degrades on its own.
 */
(function () {
const L = window.LiveUI;
const P = window.LivePanels;

const NAV = [
  ['participant', [
    ['session', 'Session'],
    ['profile', 'Profile & intake'],
    ['discovery', 'Discovery & matching'],
    ['deals', 'Deals'],
    ['comms', 'Conversations'],
    ['files', 'Files'],
    ['reputation', 'Reputation'],
  ]],
  ['knowledge', [
    ['knowledge', 'Ask the library'],
    ['showcase', 'Showcase cache'],
  ]],
  ['operator', [
    ['admin', 'Twin overview'],
    ['approvals', 'Approvals & users'],
    ['ai', 'Providers & settings'],
    ['curation', 'Gaps & routes'],
  ]],
  ['everything', [
    ['explorer', 'API explorer'],
  ]],
];

function LogDrawer({ open, onToggle }) {
  const [entries, setEntries] = React.useState(TwinAPI.log.entries());
  React.useEffect(() => TwinAPI.log.subscribe((list) => setEntries(list.slice())), []);
  return (
    <div className="lv-logdrawer" style={open ? undefined : { maxHeight: 34 }}>
      <div className="lv-logdrawer__head">
        <h4>request log</h4>
        <L.Badge tone="neutral">{entries.length}</L.Badge>
        <div style={{ flex: 1 }} />
        <L.Btn small onClick={onToggle}>{open ? 'hide' : 'show'}</L.Btn>
      </div>
      {open
        ? entries.map((e) => (
            <div className="lv-logline" key={e.id}>
              <span className={'s' + String(e.status)[0]}>{e.status || 'ERR'}</span>
              <span>{e.method}</span>
              <span>{e.path}</span>
              <span>{e.ms}ms</span>
            </div>
          ))
        : null}
    </div>
  );
}

function App() {
  // The panel lives in the hash so a link can point at one, and so a reload
  // keeps you where you were.
  const [panel, setPanelState] = React.useState(location.hash.replace('#', '') || 'showcase');
  const setPanel = React.useCallback((id) => {
    setPanelState(id);
    if (location.hash !== '#' + id) location.hash = id;
  }, []);
  React.useEffect(() => {
    const onHash = () => setPanelState(location.hash.replace('#', '') || 'showcase');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const [base, setBase] = React.useState(TwinAPI.base.get());
  const [apiKey, setApiKey] = React.useState(TwinAPI.apiKey.get());
  const [session, setSession] = React.useState(null);
  const [config, setConfig] = React.useState(null);
  const [health, setHealth] = React.useState('unknown');
  const [logOpen, setLogOpen] = React.useState(false);

  const loadSession = React.useCallback(async () => {
    try {
      setSession(await TwinAPI.auth.me());
    } catch (e) {
      setSession(null); // a 401 here is the normal anonymous case
    }
  }, []);

  const loadConfig = React.useCallback(async () => {
    try {
      setConfig(await TwinAPI.admin.config());
      return;
    } catch (e) {
      /* not an admin, or not signed in — fall back to the published spec */
    }
    try {
      const spec = await TwinAPI.openapi();
      const slugs = new Set();
      Object.keys(spec.paths || {}).forEach((p) => {
        const m = p.match(/^\/api\/roles\/([a-z0-9_]+)\//);
        if (m) slugs.add(m[1]);
      });
      if (slugs.size) {
        setConfig({
          participant_types: Array.from(slugs).map((s) => ({ slug: s, label: s, fields: [] })),
          _source: 'openapi',
        });
      }
    } catch (e) {
      /* leave config null; panels show their own empty states */
    }
  }, []);

  const boot = React.useCallback(async () => {
    try {
      await TwinAPI.health();
      setHealth('up');
    } catch (e) {
      setHealth('down');
      return;
    }
    await loadSession();
    await loadConfig();
  }, [loadSession, loadConfig]);

  React.useEffect(() => { boot(); }, [boot]);

  function applyConnection() {
    TwinAPI.base.set(base);
    TwinAPI.apiKey.set(apiKey);
    setBase(TwinAPI.base.get());
    boot();
  }

  const shared = { session, config, onSession: loadSession, onConfig: loadConfig };
  const panels = {
    session: <P.SessionPanel {...shared} />,
    profile: <P.ProfilePanel {...shared} />,
    discovery: <P.DiscoveryPanel {...shared} />,
    deals: <P.DealsPanel {...shared} />,
    comms: <P.CommsPanel {...shared} />,
    files: <P.FilesPanel {...shared} />,
    reputation: <P.ReputationPanel {...shared} />,
    knowledge: <P.KnowledgePanel {...shared} />,
    showcase: <P.ShowcasePanel {...shared} />,
    admin: <P.AdminPanel {...shared} />,
    approvals: <P.ApprovalsPanel {...shared} />,
    ai: <P.AiSettingsPanel {...shared} />,
    curation: <P.CurationPanel {...shared} />,
    explorer: <P.ExplorerPanel {...shared} />,
  };

  return (
    <div className="lv-app">
      <aside className="lv-side">
        <div className="lv-side__brand">Twin console</div>
        {NAV.map(([group, items]) => (
          <div key={group}>
            <div className="lv-side__group">{group}</div>
            {items.map(([id, label]) => (
              <button key={id} type="button" className={'lv-nav' + (panel === id ? ' is-on' : '')}
                onClick={() => setPanel(id)}>{label}</button>
            ))}
          </div>
        ))}
        <div className="lv-side__group">demo</div>
        <a className="lv-nav" href="index.html">Scripted screens →</a>
      </aside>

      <main className="lv-main">
        <div className="lv-top">
          <L.Field label="api base" value={base} onChange={setBase} width={230} />
          <L.Field label="api key (optional)" value={apiKey} onChange={setApiKey} width={200} />
          <L.Btn onClick={applyConnection}>connect</L.Btn>
          <L.Badge tone={health === 'up' ? 'ok' : health === 'down' ? 'bad' : 'neutral'}>api {health}</L.Badge>
          {session
            ? <L.Badge tone="ok">{session.email}{session.is_admin ? ' · admin' : ''}</L.Badge>
            : <L.Badge tone="neutral">anonymous</L.Badge>}
          {config && config._source === 'openapi'
            ? <L.Badge tone="warn">types from spec — sign in as admin for field schemas</L.Badge>
            : null}
          <div className="lv-top__spacer" />
        </div>

        <div className="lv-body">
          {health === 'down' ? (
            <div className="lv-err">
              No API at {base}. Start the backend, then press connect.{'\n'}
              Serve this page from an origin the backend's CORS allowlist contains — http://localhost:3000 is
              allowed by default, so `python -m http.server 3000` in this folder works out of the box.
            </div>
          ) : null}
          {panels[panel] || panels.showcase}
        </div>

        <LogDrawer open={logOpen} onToggle={() => setLogOpen(!logOpen)} />
      </main>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
})();
