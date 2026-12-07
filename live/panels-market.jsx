/* Deals, conversations, files and reputation — the transacting half. */
(function () {
const M = window.LiveUI;

function DealsPanel() {
  const [dealId, setDealId] = React.useState('');
  const [counterparty, setCounterparty] = React.useState('');
  const [conversationId, setConversationId] = React.useState('');
  const [context, setContext] = React.useState('');
  const [body, setBody] = React.useState('{}');
  const [respondType, setRespondType] = React.useState('acknowledge');

  const list = M.useCall(() => TwinAPI.deals.list());
  const create = M.useCall(() => TwinAPI.deals.create({
    conversation_id: conversationId || null,
    counterparty_user_id: counterparty || null,
    context: context || null,
  }));
  const get = M.useCall(() => TwinAPI.deals.get(dealId));
  const brief = M.useCall(() => TwinAPI.deals.brief(dealId));

  function parsed() {
    if (!body.trim()) return {};
    try { return JSON.parse(body); } catch (e) { throw new Error('body is not valid JSON'); }
  }

  const act = M.useCall((fn) => fn());
  const deal = get.data;
  const versions = (deal && (deal.versions || deal.story_versions)) || [];
  const latest = versions.length ? versions[versions.length - 1] : null;

  const actions = [
    ['respond', () => TwinAPI.deals.respond(dealId, { type: respondType, content_hash: (latest && (latest.content_hash || latest.hash)) || '', ...parsed() })],
    ['advance', () => TwinAPI.deals.advance(dealId, parsed())],
    ['consent', () => TwinAPI.deals.consent(dealId, parsed())],
    ['instrument', () => TwinAPI.deals.instrument(dealId, parsed())],
    ['add facilitator', () => TwinAPI.deals.facilitators(dealId, parsed())],
    ['search facilitators', () => TwinAPI.deals.facilitatorSearch(dealId, parsed())],
    ['handoff', () => TwinAPI.deals.handoff(dealId, parsed())],
    ['rate', () => TwinAPI.deals.rate(dealId, parsed())],
    ['reopen', () => TwinAPI.deals.reopen(dealId, parsed())],
    ['demo agree', () => TwinAPI.deals.demoAgree(dealId, parsed())],
    ['cancel', () => TwinAPI.deals.cancel(dealId, parsed())],
    ['exit', () => TwinAPI.deals.exit(dealId, parsed())],
  ];

  return (
    <div>
      <Section title="My deals" actions={<M.Btn small onClick={list.run}>refresh</M.Btn>}
        subtitle="A deal carries a chain of story versions. Each version is acknowledged, annotated or corrected before the deal can advance.">
        <M.Err error={list.error} />
        <M.Table
          columns={[
            { key: 'id', label: 'id' },
            { key: 'status', label: 'status', render: (r) => <M.Badge tone={tone(r.status)}>{r.status || '—'}</M.Badge> },
            { key: 'stage', label: 'stage' },
            { key: 'updated_at', label: 'updated' },
          ]}
          rows={(list.data && (list.data.deals || list.data.items)) || (Array.isArray(list.data) ? list.data : [])}
          onRowClick={(r) => { setDealId(r.id || r._id); get.run(); }}
          empty="no deals yet — create one below" />
      </Section>

      <Section title="Open a deal"
        subtitle="From a conversation (preferred) or straight against a counterparty user id.">
        <div className="lv-row">
          <Field label="conversation id" value={conversationId} onChange={setConversationId} />
          <Field label="counterparty user id" value={counterparty} onChange={setCounterparty} />
        </div>
        <Field label="context" value={context} onChange={setContext} type="textarea" rows={2} />
        <div className="lv-row">
          <M.Btn kind="primary" onClick={async () => { const d = await create.run(); if (d && (d.id || d._id)) setDealId(d.id || d._id); }}
            disabled={!conversationId && !counterparty}>create deal</M.Btn>
          <M.Spinner on={create.loading} />
        </div>
        <M.Err error={create.error} />
        <M.Json data={create.data} collapsed />
      </Section>

      <Section title="Drive one deal"
        subtitle="Every action on the deal router, against the id below. Bodies that need more than defaults go in the JSON field."
        actions={<span>
          <M.Btn small onClick={get.run} disabled={!dealId}>load</M.Btn>{' '}
          <M.Btn small onClick={brief.run} disabled={!dealId}>deal brief</M.Btn>
        </span>}>
        <div className="lv-row">
          <Field label="deal id" value={dealId} onChange={setDealId} />
          <Field label="respond as" value={respondType} onChange={setRespondType} type="select"
            options={['acknowledge', 'annotate', 'correct']} />
        </div>
        <M.JsonField label="request body (merged into the action)" value={body} onChange={setBody} rows={3}
          hint="e.g. {&quot;note&quot;: &quot;looks right&quot;} — acknowledge fills content_hash from the latest version automatically" />
        <div className="lv-row">
          {actions.map(([label, fn]) => (
            <M.Btn key={label} small disabled={!dealId} onClick={() => act.run(fn)}>{label}</M.Btn>
          ))}
          <M.Spinner on={act.loading} />
        </div>
        <M.Err error={act.error || get.error || brief.error} />
        {deal ? (
          <dl className="lv-kv">
            <dt>status</dt><dd>{deal.status || '—'}</dd>
            <dt>stage</dt><dd>{deal.stage || '—'}</dd>
            <dt>versions</dt><dd>{versions.length}</dd>
            <dt>latest hash</dt><dd>{(latest && (latest.content_hash || latest.hash)) || '—'}</dd>
          </dl>
        ) : null}
        <M.Json data={act.data} collapsed />
        <M.Json data={brief.data} collapsed />
        <M.Json data={deal} collapsed />
      </Section>
    </div>
  );
}

function tone(status) {
  const s = (status || '').toLowerCase();
  if (s.includes('agree') || s.includes('active') || s.includes('handoff')) return 'ok';
  if (s.includes('cancel') || s.includes('exit') || s.includes('reject')) return 'bad';
  if (s.includes('await') || s.includes('pending')) return 'warn';
  return 'neutral';
}

function CommsPanel() {
  const [convId, setConvId] = React.useState('');
  const [text, setText] = React.useState('');
  const [startBody, setStartBody] = React.useState('{}');

  const list = M.useCall(() => TwinAPI.comms.conversations());
  const messages = M.useCall(() => TwinAPI.comms.messages(convId));
  const send = M.useCall(() => TwinAPI.comms.send(convId, { content: text }));
  const start = M.useCall(() => TwinAPI.comms.start(JSON.parse(startBody || '{}')));

  return (
    <div>
      <Section title="Conversations" actions={<M.Btn small onClick={list.run}>refresh</M.Btn>}
        subtitle="Anonymous until both sides consent to reveal; a deal is normally opened from one of these.">
        <M.Err error={list.error} />
        <M.Table columns={[{ key: 'id', label: 'id' }, { key: 'status', label: 'status' },
          { key: 'updated_at', label: 'updated' }]}
          rows={(list.data && (list.data.conversations || list.data.items)) || (Array.isArray(list.data) ? list.data : [])}
          onRowClick={(r) => { setConvId(r.id || r._id); messages.run(); }} empty="none" />
        <M.JsonField label="start a conversation (body)" value={startBody} onChange={setStartBody} rows={2} />
        <M.Btn onClick={start.run}>start</M.Btn>
        <M.Err error={start.error} />
        <M.Json data={start.data} collapsed />
      </Section>

      <Section title="Messages" actions={<M.Btn small onClick={messages.run} disabled={!convId}>load</M.Btn>}>
        <div className="lv-row">
          <Field label="conversation id" value={convId} onChange={setConvId} />
        </div>
        <M.Err error={messages.error || send.error} />
        <M.Table columns={[{ key: 'sender_id', label: 'from' }, { key: 'content', label: 'message' },
          { key: 'created_at', label: 'at' }]}
          rows={(messages.data && (messages.data.messages || messages.data.items)) || (Array.isArray(messages.data) ? messages.data : [])}
          empty="no messages" />
        <div className="lv-row">
          <Field label="new message" value={text} onChange={setText} />
          <M.Btn kind="primary" onClick={async () => { await send.run(); setText(''); messages.run(); }}
            disabled={!convId || !text}>send</M.Btn>
        </div>
      </Section>
    </div>
  );
}

function FilesPanel() {
  const [file, setFile] = React.useState(null);
  const [visibility, setVisibility] = React.useState('private');
  const upload = M.useCall(() => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('visibility', visibility);
    return TwinAPI.files.upload(fd);
  });

  return (
    <Section title="Files"
      subtitle="S3-backed storage with presigned URLs. Needs S3 credentials on the API, otherwise upload returns 500.">
      <div className="lv-row">
        <label className="lv-field">
          <span className="lv-field__label">file</span>
          <input className="lv-input" type="file" onChange={(e) => setFile(e.target.files[0] || null)} />
        </label>
        <Field label="visibility" value={visibility} onChange={setVisibility} type="select"
          options={['private', 'public']} />
        <M.Btn kind="primary" onClick={upload.run} disabled={!file}>upload</M.Btn>
        <M.Spinner on={upload.loading} />
      </div>
      <M.Err error={upload.error} />
      <M.Json data={upload.data} collapsed />
    </Section>
  );
}

function ReputationPanel() {
  const [userId, setUserId] = React.useState('');
  const rep = M.useCall(() => TwinAPI.reputation.get(userId));
  return (
    <Section title="Reputation"
      subtitle="Post-handoff counterparty ratings, summarised per user.">
      <div className="lv-row">
        <Field label="user id" value={userId} onChange={setUserId} />
        <M.Btn kind="primary" onClick={rep.run} disabled={!userId}>load</M.Btn>
        <M.Spinner on={rep.loading} />
      </div>
      <M.Err error={rep.error} />
      <M.Json data={rep.data} />
    </Section>
  );
}

const { Section, Field } = window.LiveUI;
window.LivePanels = Object.assign(window.LivePanels || {}, { DealsPanel, CommsPanel, FilesPanel, ReputationPanel });
})();
