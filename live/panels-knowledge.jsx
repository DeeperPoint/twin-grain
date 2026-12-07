/* Knowledge Q&A and the Mode-1 showcase cache. */
(function () {
const K = window.LiveUI;

function KnowledgePanel({ config }) {
  const [query, setQuery] = React.useState('');
  const [vertical, setVertical] = React.useState('');
  const [topK, setTopK] = React.useState(8);
  const [filters, setFilters] = React.useState('');

  const ask = K.useCall(() => {
    let f = null;
    if (filters.trim()) { try { f = JSON.parse(filters); } catch (e) { throw new Error('filters is not valid JSON'); } }
    return TwinAPI.knowledge.ask({ query, vertical: vertical || null, top_k: Number(topK) || 8, filters: f });
  });
  const gaps = K.useCall(() => TwinAPI.knowledge.gaps({ limit: 25 }));

  const res = ask.data;
  const citations = (res && res.citations) || [];

  return (
    <div>
      <Section title="Ask the reference library"
        subtitle="Retrieval over curated wiki chunks and raw source documents, answered with citations. An unanswerable question is recorded as a gap signal rather than guessed at.">
        <div className="lv-row">
          <Field label="question" value={query} onChange={setQuery}
            placeholder="What moisture limit applies to barley shipped CIF?" />
          <Field label="vertical (optional)" value={vertical} onChange={setVertical} width={180} />
          <Field label="top k" value={topK} onChange={setTopK} type="number" width={90} />
          <K.Btn kind="primary" onClick={ask.run} disabled={!query}>ask</K.Btn>
          <K.Spinner on={ask.loading} label="retrieving" />
        </div>
        <Field label="metadata filters (JSON)" value={filters} onChange={setFilters} type="textarea" rows={2}
          placeholder='{"doc_type": "contract", "standard": "GAFTA"}' />
        <K.Err error={ask.error} />
        {res ? (
          <div>
            <p>
              {res.answered ? <K.Badge tone="ok">answered</K.Badge> : <K.Badge tone="warn">not answered</K.Badge>}
              {' '}<K.Badge tone="neutral">{citations.length} citation(s)</K.Badge>
            </p>
            <div className="lv-note">{res.answer || '(no answer text)'}</div>
            <K.Table columns={[
              { key: 'source_doc_id', label: 'source' },
              { key: 'excerpt', label: 'excerpt', render: (c) => K.fmt(c.excerpt || c.chunk_text) },
              { key: 'score', label: 'score', render: (c) => (c.score === undefined ? '—' : Number(c.score).toFixed(3)) },
            ]} rows={citations} empty="no citations" />
          </div>
        ) : null}
      </Section>

      <Section title="Knowledge gaps" actions={<K.Btn small onClick={gaps.run}>load</K.Btn>}
        subtitle="Questions the library could not answer well. This is the curation queue — what to acquire next.">
        <K.Err error={gaps.error} />
        <K.Table columns={[
          { key: 'query', label: 'question' },
          { key: 'reason', label: 'reason' },
          { key: 'vertical', label: 'vertical' },
          { key: 'created_at', label: 'at' },
        ]} rows={(gaps.data && (gaps.data.signals || gaps.data.items)) || (Array.isArray(gaps.data) ? gaps.data : [])}
          empty="no gap signals recorded" />
      </Section>
    </div>
  );
}

function ShowcasePanel({ config }) {
  const typeDefs = (config && config.participant_types) || [];
  const [type, setType] = React.useState('');
  const [selected, setSelected] = React.useState(null);

  React.useEffect(() => {
    if (!type && typeDefs.length) setType(typeDefs[0].slug || typeDefs[0].name);
  }, [typeDefs.length]);

  const personas = K.useCall(() => TwinAPI.showcase.personas(type, 30));
  const matches = K.useCall((id) => TwinAPI.showcase.matches(type, id));
  const qa = K.useCall(() => TwinAPI.showcase.qa(type));

  // Mode 1 is the anonymous walkthrough: it should show the market on arrival,
  // not wait for a click. The cache is precomputed, so this costs one cheap read.
  React.useEffect(() => {
    if (!type) return;
    setSelected(null);
    personas.run();
    qa.run();
  }, [type]);

  const personaRows = (personas.data && (personas.data.personas || personas.data.items)) || (Array.isArray(personas.data) ? personas.data : []);
  const matchRows = (matches.data && (matches.data.matches || matches.data.items)) || (Array.isArray(matches.data) ? matches.data : []);
  const qaRows = (qa.data && (qa.data.qa || qa.data.items)) || (Array.isArray(qa.data) ? qa.data : []);

  return (
    <div>
      <div className="lv-note">
        This reads the precomputed cache that <code>provision-twin</code>'s <code>precompute</code> stage builds.
        It costs nothing per visitor and needs no session — which is the point of Mode 1. Empty tables mean the
        stage has not run for this type, or the population is not indexed.
      </div>

      <Section title="Personas"
        actions={<span>
          <K.Btn small onClick={personas.run} disabled={!type}>load personas</K.Btn>{' '}
          <K.Btn small onClick={qa.run} disabled={!type}>load Q&amp;A</K.Btn>
        </span>}>
        <div className="lv-row">
          <Field label="participant type" value={type} onChange={setType} type="select"
            options={typeDefs.map((t) => t.slug || t.name)} />
          <K.Spinner on={personas.loading} />
        </div>
        <K.Err error={personas.error} />
        <K.Table columns={[
          { key: 'who', label: 'identity', render: (p) => identity(p) },
          { key: 'participant_type', label: 'type', render: (p) => p.participant_type || type },
          { key: 'profile_id', label: 'profile id' },
        ]} rows={personaRows}
          onRowClick={(p) => { setSelected(p); matches.run(p.profile_id || p.id); }}
          empty="no personas cached for this type" />
      </Section>

      {selected ? (
        <Section title={'Matches for ' + identity(selected)}
          subtitle="Cached counterparties for this persona, in the order the matcher ranked them.">
          <K.Err error={matches.error} />
          <K.Table columns={[
            { key: 'score', label: 'score', render: (m) => (m.score === undefined ? '—' : Number(m.score).toFixed(4)) },
            { key: 'who', label: 'counterparty', render: (m) => identity(m) },
            { key: 'vector', label: 'vector', render: (m) => breakdown(m, 'vector') },
            { key: 'overlap', label: 'declared fields', render: (m) => window.ScoreShape.cell(m) },
          ]} rows={matchRows} empty="no cached matches for this persona" />
          <K.Json data={selected.fields} collapsed />
        </Section>
      ) : null}

      <Section title="Precomputed Q&amp;A">
        <K.Err error={qa.error} />
        <K.Table columns={[
          { key: 'query', label: 'question' },
          { key: 'answered', label: 'answered', render: (r) => (r.answered ? 'yes' : 'no') },
          { key: 'answer', label: 'answer', render: (r) => K.fmt(r.answer) },
        ]} rows={qaRows} empty="no cached Q&A for this type" />
      </Section>
    </div>
  );
}

function identity(row) {
  const f = row.fields || row;
  const key = ['farm_name', 'org_name', 'shop_name', 'company_name', 'name'].find((k) => f && f[k]);
  return key ? String(f[key]) : (row.profile_id || row.id || '—');
}

function breakdown(row, name) {
  const b = row.score_breakdown || row.breakdown;
  if (!b || b[name] === undefined) return '—';
  return Number(b[name]).toFixed(3);
}

const { Section, Field } = window.LiveUI;
window.LivePanels = Object.assign(window.LivePanels || {}, { KnowledgePanel, ShowcasePanel });
})();
