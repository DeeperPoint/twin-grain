/* Admin: the operator's side of the twin. */
(function () {
const A = window.LiveUI;
const { Section, Field } = window.LiveUI;

function AdminPanel({ config, onConfig }) {
  const dashboard = A.useCall(() => TwinAPI.admin.dashboard());
  const overview = A.useCall(() => TwinAPI.admin.marketOverview());
  const density = A.useCall(() => TwinAPI.admin.matchDensity());
  const popCount = A.useCall(() => TwinAPI.population.count());
  const precompute = A.useCall(() => TwinAPI.admin.runShowcase());

  return (
    <div>
      <Section title="Twin at a glance"
        subtitle="Counts straight from the platform. The population count is how many synthetic profiles a provisioning run loaded."
        actions={<span>
          <A.Btn small onClick={dashboard.run}>dashboard</A.Btn>{' '}
          <A.Btn small onClick={popCount.run}>population</A.Btn>{' '}
          <A.Btn small onClick={overview.run}>market</A.Btn>{' '}
          <A.Btn small onClick={density.run}>match density</A.Btn>
        </span>}>
        <A.Err error={dashboard.error || popCount.error || overview.error || density.error} />
        {popCount.data ? (
          <div className="lv-note">synthetic profiles loaded: <strong>{A.fmt(popCount.data.count !== undefined ? popCount.data.count : popCount.data)}</strong></div>
        ) : null}
        <A.Json data={dashboard.data} collapsed />
        <A.Json data={overview.data} collapsed />
        <A.Json data={density.data} collapsed />
      </Section>

      <Section title="Rebuild the showcase cache"
        subtitle="Same work as the provisioning command's precompute stage, over whatever is currently loaded. Personas, matches and Q&A are regenerated; it is safe to re-run."
        actions={<A.Btn kind="primary" small onClick={precompute.run}>run precompute</A.Btn>}>
        <A.Spinner on={precompute.loading} label="precomputing" />
        <A.Err error={precompute.error} />
        {precompute.data ? (
          <dl className="lv-kv">
            <dt>personas</dt><dd>{A.fmt(precompute.data.personas_cached)}</dd>
            <dt>matches</dt><dd>{A.fmt(precompute.data.matches_cached)}</dd>
            <dt>Q&amp;A</dt><dd>{A.fmt(precompute.data.qa_cached)}</dd>
            <dt>errors</dt><dd>{(precompute.data.errors || []).length}</dd>
          </dl>
        ) : null}
        <A.Json data={precompute.data && precompute.data.errors} collapsed />
      </Section>

      <Section title="Marketplace config"
        subtitle="What the compiler produced from marketplace.yaml. Everything this console renders for profiles and types comes from here."
        actions={<A.Btn small onClick={onConfig}>reload</A.Btn>}>
        {config ? (
          <A.Table columns={[
            { key: 'slug', label: 'type', render: (t) => t.slug || t.name },
            { key: 'label', label: 'label' },
            { key: 'kind', label: 'kind', render: (t) => t.role_kind || t.kind || '—' },
            { key: 'fields', label: 'fields', render: (t) => ((t.profile_schema || t.fields || []).length || 0) },
          ]} rows={config.participant_types || []} empty="config has no participant types" />
        ) : <p className="lv-empty">config not loaded</p>}
        <A.Json data={config} collapsed />
      </Section>
    </div>
  );
}

function ApprovalsPanel() {
  const [appId, setAppId] = React.useState('');
  const [feedback, setFeedback] = React.useState('');
  const apps = A.useCall(() => TwinAPI.admin.applications({ status: 'pending' }));
  const approve = A.useCall(() => TwinAPI.admin.approve(appId, { feedback }));
  const reject = A.useCall(() => TwinAPI.admin.reject(appId, { feedback }));
  const users = A.useCall(() => TwinAPI.admin.users({ limit: 50 }));

  const rows = (apps.data && (apps.data.applications || apps.data.items)) || (Array.isArray(apps.data) ? apps.data : []);

  return (
    <div>
      <Section title="Pending applications"
        subtitle="A submitted profile waits here until an admin approves it. Approval is what makes a participant visible to matching."
        actions={<A.Btn small onClick={apps.run}>refresh</A.Btn>}>
        <A.Err error={apps.error} />
        <A.Table columns={[
          { key: 'id', label: 'id' },
          { key: 'participant_type', label: 'type' },
          { key: 'status', label: 'status' },
          { key: 'created_at', label: 'submitted' },
        ]} rows={rows} onRowClick={(r) => setAppId(r.id || r._id)} empty="nothing pending" />
        <div className="lv-row">
          <Field label="application id" value={appId} onChange={setAppId} />
          <Field label="feedback" value={feedback} onChange={setFeedback} />
          <A.Btn kind="primary" onClick={async () => { await approve.run(); apps.run(); }} disabled={!appId}>approve</A.Btn>
          <A.Btn kind="danger" onClick={async () => { await reject.run(); apps.run(); }} disabled={!appId}>reject</A.Btn>
          <A.Spinner on={approve.loading || reject.loading} />
        </div>
        <A.Err error={approve.error || reject.error} />
        <A.Json data={approve.data || reject.data} collapsed />
      </Section>

      <Section title="Users" actions={<A.Btn small onClick={users.run}>load</A.Btn>}>
        <A.Err error={users.error} />
        <A.Table columns={[
          { key: 'email', label: 'email' },
          { key: 'role', label: 'role' },
          { key: 'participant_type', label: 'type' },
          { key: 'is_active', label: 'active' },
        ]} rows={(users.data && (users.data.users || users.data.items)) || (Array.isArray(users.data) ? users.data : [])}
          empty="no users listed" />
      </Section>
    </div>
  );
}

function AiSettingsPanel() {
  const [draft, setDraft] = React.useState('');
  const settings = A.useCall(() => TwinAPI.admin.aiSettings());
  const providers = A.useCall(() => TwinAPI.admin.aiProviders());
  const save = A.useCall(() => TwinAPI.admin.putAiSettings(JSON.parse(draft || '{}')));

  React.useEffect(() => {
    if (settings.data && !draft) setDraft(JSON.stringify(settings.data, null, 2));
  }, [settings.data]);

  return (
    <div>
      <Section title="Providers" actions={<A.Btn small onClick={providers.run}>load</A.Btn>}
        subtitle="Registered chat and embedding providers, and whether each one has a key.">
        <A.Err error={providers.error} />
        <A.Json data={providers.data} collapsed />
      </Section>

      <Section title="LLM and embedding settings"
        subtitle="Embedding provider and dimensions must match the pgvector columns (1536). Changing the provider here is what preflight checks before a provisioning run."
        actions={<span>
          <A.Btn small onClick={settings.run}>load</A.Btn>{' '}
          <A.Btn small kind="primary" onClick={save.run} disabled={!draft}>save</A.Btn>
        </span>}>
        <A.Err error={settings.error || save.error} />
        <A.JsonField label="settings (PUT body)" value={draft} onChange={setDraft} rows={14} />
        <A.Json data={save.data} collapsed />
      </Section>
    </div>
  );
}

function CurationPanel() {
  const [gapId, setGapId] = React.useState('');
  const gaps = A.useCall(() => TwinAPI.admin.knowledgeGaps({ limit: 50 }));
  const resolve = A.useCall(() => TwinAPI.admin.resolveGap(gapId, {}));
  const hatches = A.useCall(() => TwinAPI.admin.escapeHatches({}));
  const faqs = A.useCall(() => TwinAPI.admin.faqs());

  return (
    <div>
      <Section title="Knowledge gaps" actions={<A.Btn small onClick={gaps.run}>load</A.Btn>}
        subtitle="The curation queue: questions the library could not answer, plus gaps the match gates surfaced.">
        <A.Err error={gaps.error || resolve.error} />
        <A.Table columns={[
          { key: 'id', label: 'id' },
          { key: 'query', label: 'question' },
          { key: 'status', label: 'status' },
          { key: 'reason', label: 'reason' },
        ]} rows={(gaps.data && (gaps.data.signals || gaps.data.items)) || (Array.isArray(gaps.data) ? gaps.data : [])}
          onRowClick={(r) => setGapId(r.id || r._id)} empty="no gaps" />
        <div className="lv-row">
          <Field label="gap id" value={gapId} onChange={setGapId} />
          <A.Btn onClick={async () => { await resolve.run(); gaps.run(); }} disabled={!gapId}>mark resolved</A.Btn>
        </div>
      </Section>

      <Section title="Escape hatches" actions={<A.Btn small onClick={hatches.run}>load</A.Btn>}
        subtitle="Alternative routes offered when the market cannot serve a request directly.">
        <A.Err error={hatches.error} />
        <A.Json data={hatches.data} collapsed />
      </Section>

      <Section title="FAQs" actions={<A.Btn small onClick={faqs.run}>load</A.Btn>}>
        <A.Err error={faqs.error} />
        <A.Json data={faqs.data} collapsed />
      </Section>
    </div>
  );
}

window.LivePanels = Object.assign(window.LivePanels || {}, { AdminPanel, ApprovalsPanel, AiSettingsPanel, CurationPanel });
})();
