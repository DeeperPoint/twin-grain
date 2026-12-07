/* Session, profile and discovery panels. */
(function () {
const { useCall, Btn, Field, Json, Err, Spinner, Badge, Section, Table, SchemaField } = window.LiveUI;

/* ---------------------------------------------------------------- session */

function SessionPanel({ session, onSession, config }) {
  const types = (config && config.participant_types ? config.participant_types.map((t) => t.slug || t.name) : []);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [type, setType] = React.useState(types[0] || '');
  const [keyName, setKeyName] = React.useState('console');

  React.useEffect(() => { if (!type && types.length) setType(types[0]); }, [types.join(',')]);

  const signup = useCall(() => TwinAPI.auth.signup({ email, password, participant_type: type }));
  const login = useCall(() => TwinAPI.auth.login({ email, password }));
  const bootstrap = useCall(() => TwinAPI.auth.bootstrap({ email, password }));
  const persona = useCall(() => TwinAPI.auth.demoPersona({ participant_type: type }));
  const logout = useCall(() => TwinAPI.auth.logout());
  const keys = useCall(() => TwinAPI.auth.apiKeys.list());
  const createKey = useCall(() => TwinAPI.auth.apiKeys.create({ name: keyName }));

  async function after(call) {
    const out = await call.run();
    if (out) onSession();
    return out;
  }

  return (
    <div>
      <Section title="Who am I"
        subtitle="The session lives in an HttpOnly cookie, so the console cannot read it directly — it asks the API."
        actions={<Btn onClick={onSession} small>refresh</Btn>}>
        {session ? (
          <dl className="lv-kv">
            <dt>email</dt><dd>{session.email}</dd>
            <dt>role</dt><dd>{session.role || '—'} {session.is_admin ? <Badge tone="warn">admin</Badge> : null}</dd>
            <dt>participant type</dt><dd>{session.participant_type || '—'}</dd>
            <dt>user id</dt><dd>{session.id || session._id || '—'}</dd>
          </dl>
        ) : (
          <p className="lv-empty">not signed in</p>
        )}
      </Section>

      <Section title="Sign in or sign up"
        subtitle="Signup needs a participant type; the list comes from the marketplace config.">
        <div className="lv-row">
          <Field label="email" value={email} onChange={setEmail} type="email" placeholder="someone@example.com" />
          <Field label="password" value={password} onChange={setPassword} type="password" />
          <Field label="participant type" value={type} onChange={setType} type="select" options={types} />
        </div>
        <div className="lv-row">
          <Btn kind="primary" onClick={() => after(login)} disabled={!email || !password}>log in</Btn>
          <Btn onClick={() => after(signup)} disabled={!email || !password || !type}>sign up</Btn>
          <Btn onClick={() => after(bootstrap)} disabled={!email || !password}
            title="First admin — only works while no admin exists">bootstrap admin</Btn>
          <Btn onClick={() => after(persona)} disabled={!type}
            title="Demo mode: assume a synthetic persona of this type">assume demo persona</Btn>
          <Btn kind="danger" onClick={() => after(logout)} disabled={!session}>log out</Btn>
          <Spinner on={login.loading || signup.loading || persona.loading || bootstrap.loading} />
        </div>
        <Err error={login.error || signup.error || bootstrap.error || persona.error || logout.error} />
        <Json data={persona.data || signup.data || login.data} collapsed />
      </Section>

      <Section title="API keys"
        subtitle="A key lets the console call as this user without the cookie. Paste it into the header field to use it."
        actions={<Btn small onClick={keys.run}>list</Btn>}>
        <div className="lv-row">
          <Field label="name" value={keyName} onChange={setKeyName} />
          <Btn onClick={createKey.run} disabled={!keyName}>create key</Btn>
        </div>
        <Err error={keys.error || createKey.error} />
        {createKey.data ? (
          <div className="lv-note">
            New key (shown once): <code>{createKey.data.api_key}</code>
          </div>
        ) : null}
        <Table columns={[{ key: 'name', label: 'name' }, { key: 'scopes', label: 'scopes' },
          { key: 'expires_at', label: 'expires' }]} rows={keys.data || []} empty="no keys listed yet" />
      </Section>
    </div>
  );
}

/* ---------------------------------------------------------------- profile */

function ProfilePanel({ session, config }) {
  const typeDefs = (config && config.participant_types) || [];
  const [type, setType] = React.useState('');
  const [fields, setFields] = React.useState({});
  const [prose, setProse] = React.useState('');

  React.useEffect(() => {
    if (!type && typeDefs.length) setType(typeDefs[0].slug || typeDefs[0].name);
  }, [typeDefs.length]);

  const activeDef = typeDefs.find((t) => (t.slug || t.name) === type);
  const fieldDefs = (activeDef && (activeDef.profile_schema || activeDef.fields)) || [];

  const me = useCall(() => TwinAPI.profiles.me(type));
  const draft = useCall(() => TwinAPI.profiles.getDraft(type));
  const saveDraft = useCall(() => TwinAPI.profiles.putDraft(type, { fields }));
  const submit = useCall(() => TwinAPI.profiles.submitDraft(type));
  const register = useCall(() => TwinAPI.profiles.register(type, { fields }));
  const extract = useCall(() => TwinAPI.profiles.registerExtract(type, { prose }));
  const proseUpdate = useCall(() => TwinAPI.profiles.extractFromProse(type, { prose }));
  const clarify = useCall(() => TwinAPI.profiles.getClarify(type));
  const aiGen = useCall((id) => TwinAPI.profiles.aiGenerate(type, id));

  const profileId = (me.data && (me.data.id || me.data._id)) || '';

  function loadInto(payload) {
    const f = (payload && (payload.fields || (payload.profile && payload.profile.fields))) || null;
    if (f) setFields(f);
  }

  return (
    <div>
      <Section title="Participant type"
        subtitle="Field list, types and options come from the compiled marketplace config — not from this page.">
        <div className="lv-row">
          <Field label="type" value={type} onChange={(v) => { setType(v); setFields({}); }} type="select"
            options={typeDefs.map((t) => ({ value: t.slug || t.name, label: (t.label || t.name) + ' (' + (t.slug || t.name) + ')' }))} />
          <Btn onClick={async () => loadInto(await me.run())}>load my profile</Btn>
          <Btn onClick={async () => loadInto(await draft.run())}>load my draft</Btn>
          <Spinner on={me.loading || draft.loading} />
        </div>
        <Err error={me.error || draft.error} />
        {me.data ? (
          <dl className="lv-kv">
            <dt>profile id</dt><dd>{profileId || '—'}</dd>
            <dt>status</dt><dd><Badge tone={me.data.status === 'active' ? 'ok' : 'neutral'}>{me.data.status || '—'}</Badge></dd>
            <dt>ai profile</dt><dd>{me.data.ai_profile_status || 'none'}</dd>
          </dl>
        ) : null}
      </Section>

      <Section title="Register by paragraph"
        subtitle="Own-voice intake: write prose, the backend extracts structured fields from it. Loop-1 clarification follows when something is ambiguous.">
        <Field label="prose" value={prose} onChange={setProse} type="textarea" rows={5}
          placeholder="Describe the business in your own words…" />
        <div className="lv-row">
          <Btn kind="primary" onClick={async () => loadInto(await extract.run())} disabled={!prose || !type}>
            extract into fields
          </Btn>
          <Btn onClick={async () => loadInto(await proseUpdate.run())} disabled={!prose || !profileId}>
            extract into my existing profile
          </Btn>
          <Btn onClick={clarify.run} disabled={!type}>get clarifying question</Btn>
          <Spinner on={extract.loading || proseUpdate.loading || clarify.loading} />
        </div>
        <Err error={extract.error || proseUpdate.error || clarify.error} />
        <Json data={extract.data || proseUpdate.data} collapsed />
        <Json data={clarify.data} collapsed />
      </Section>

      <Section title="Fields"
        subtitle={fieldDefs.length ? fieldDefs.length + ' field(s) declared for this type' : 'no field schema in the config response — use the JSON view below'}
        actions={<Btn small onClick={() => setFields({})}>clear</Btn>}>
        {fieldDefs.length ? (
          <div className="lv-grid">
            {fieldDefs.map((def) => (
              <SchemaField key={def.name} def={def} value={fields[def.name]}
                onChange={(v) => setFields({ ...fields, [def.name]: v })} />
            ))}
          </div>
        ) : null}
        <div className="lv-row" style={{ marginTop: 12 }}>
          <Btn kind="primary" onClick={register.run} disabled={!type}>register</Btn>
          <Btn onClick={saveDraft.run} disabled={!type}>save draft</Btn>
          <Btn onClick={submit.run} disabled={!type}>submit draft for review</Btn>
          <Btn onClick={() => aiGen.run(profileId)} disabled={!profileId}>generate AI profile</Btn>
          <Spinner on={register.loading || saveDraft.loading || submit.loading || aiGen.loading} />
        </div>
        <Err error={register.error || saveDraft.error || submit.error || aiGen.error} />
        <Json data={register.data || saveDraft.data || submit.data || aiGen.data} collapsed />
        <Json data={fields} collapsed />
      </Section>
    </div>
  );
}

/* -------------------------------------------------------------- discovery */

function DiscoveryPanel({ config }) {
  const typeDefs = (config && config.participant_types) || [];
  const [query, setQuery] = React.useState('');
  const [type, setType] = React.useState('');
  const [filters, setFilters] = React.useState('');
  const [profileId, setProfileId] = React.useState('');
  const [selected, setSelected] = React.useState(null);

  const search = useCall(() => {
    let f = null;
    if (filters.trim()) { try { f = JSON.parse(filters); } catch (e) { throw new Error('filters is not valid JSON'); } }
    const body = { query: query || null, filters: f, page: 1, page_size: 20 };
    return type ? TwinAPI.discovery.searchType(type, body) : TwinAPI.discovery.search(body);
  });
  const matches = useCall(() => TwinAPI.profiles.suggestedMatches(type, profileId, 10));

  const results = (search.data && (search.data.results || search.data.items)) || (Array.isArray(search.data) ? search.data : []);
  const matchRows = (matches.data && (matches.data.matches || matches.data.results)) || (Array.isArray(matches.data) ? matches.data : []);

  return (
    <div>
      <Section title="Search the market"
        subtitle="Vector search over indexed profiles, with optional metadata filters. Only types marked searchable in the config return results.">
        <div className="lv-row">
          <Field label="query" value={query} onChange={setQuery} placeholder="malting barley, 13% protein…" />
          <Field label="type (optional)" value={type} onChange={setType} type="select"
            options={typeDefs.map((t) => t.slug || t.name)} />
          <Btn kind="primary" onClick={search.run}>search</Btn>
          <Spinner on={search.loading} />
        </div>
        <Field label="filters (JSON)" value={filters} onChange={setFilters} type="textarea" rows={2}
          placeholder='{"country": "Canada"}' />
        <Err error={search.error} />
        <Table
          columns={[
            { key: 'score', label: 'score', render: (r) => (r.score === null || r.score === undefined ? '—' : Number(r.score).toFixed(4)) },
            { key: 'participant_type', label: 'type' },
            { key: 'name', label: 'identity', render: (r) => summarise(r.fields) },
            { key: 'id', label: 'profile id' },
          ]}
          rows={results} onRowClick={(r) => { setSelected(r); setProfileId(r.id); }} empty="no results" />
        {selected ? <Json data={selected} collapsed /> : null}
      </Section>

      <Section title="Suggested matches for one profile"
        subtitle="The weighted matcher: vector similarity plus field overlap, with hard gates. The breakdown shows what each half contributed.">
        <div className="lv-row">
          <Field label="participant type" value={type} onChange={setType} type="select"
            options={typeDefs.map((t) => t.slug || t.name)} />
          <Field label="profile id" value={profileId} onChange={setProfileId} placeholder="click a search result above" />
          <Btn kind="primary" onClick={matches.run} disabled={!type || !profileId}>get matches</Btn>
          <Spinner on={matches.loading} />
        </div>
        <Err error={matches.error} />
        <Table
          columns={[
            { key: 'score', label: 'score', render: (r) => (r.score === undefined ? '—' : Number(r.score).toFixed(4)) },
            { key: 'vector', label: 'vector', render: (r) => part(r, 'vector') },
            { key: 'overlap', label: 'declared fields', render: (r) => window.ScoreShape.cell(r) },
            { key: 'who', label: 'counterparty', render: (r) => summarise(r.fields) },
            { key: 'gates', label: 'gates', render: (r) => gateSummary(r) },
          ]}
          rows={matchRows} empty="no matches — check the profile is indexed and the config makes the other side searchable" />
        <Json data={matches.data} collapsed />
      </Section>
    </div>
  );
}

function summarise(fields) {
  if (!fields) return '—';
  const key = ['farm_name', 'org_name', 'shop_name', 'company_name', 'name', 'title']
    .find((k) => fields[k]);
  return key ? String(fields[key]) : Object.keys(fields).slice(0, 2).map((k) => k + '=' + fields[k]).join(', ');
}

function part(row, name) {
  const b = row.score_breakdown || row.breakdown;
  if (!b || b[name] === undefined) return '—';
  return Number(b[name]).toFixed(3);
}

function gateSummary(row) {
  const gates = row.gates || row.hard_gates;
  if (!gates || !gates.length) return '—';
  const failed = gates.filter((g) => g.passed === false).length;
  return failed ? failed + ' failed' : gates.length + ' passed';
}

window.LivePanels = Object.assign(window.LivePanels || {}, { SessionPanel, ProfilePanel, DiscoveryPanel });
})();
