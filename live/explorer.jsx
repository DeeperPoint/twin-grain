/* Every endpoint, driven from the live OpenAPI document.
 *
 * The purpose-built panels cover the journeys worth walking through. This covers
 * the rest: the backend publishes its own spec, so the console does not need to
 * know an endpoint exists in advance to let you call it.
 */
(function () {
const E = window.LiveUI;
const { Section, Field } = window.LiveUI;

function ExplorerPanel() {
  const spec = E.useCall(() => TwinAPI.openapi(), { auto: true });
  const [tag, setTag] = React.useState('');
  const [selected, setSelected] = React.useState(null);
  const [pathValues, setPathValues] = React.useState({});
  const [queryValues, setQueryValues] = React.useState({});
  const [body, setBody] = React.useState('');
  const [localErr, setLocalErr] = React.useState('');
  const call = E.useCall((method, url, payload) =>
    TwinAPI.raw[method === 'delete' ? 'del' : method](url, payload));

  const ops = React.useMemo(() => flatten(spec.data), [spec.data]);
  const tags = React.useMemo(() => {
    const set = new Set();
    ops.forEach((o) => o.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [ops]);

  const visible = tag ? ops.filter((o) => o.tags.includes(tag)) : ops;

  function choose(op) {
    setSelected(op);
    setPathValues({});
    setQueryValues({});
    setBody(op.bodyExample ? JSON.stringify(op.bodyExample, null, 2) : '');
    call.setData(null);
  }

  function send() {
    if (!selected) return;
    setLocalErr('');
    let url = selected.path;
    (selected.pathParams || []).forEach((p) => {
      url = url.replace('{' + p.name + '}', encodeURIComponent(pathValues[p.name] || ''));
    });
    const method = selected.method;
    const hasBody = ['post', 'put', 'patch'].includes(method);
    let payload;
    if (hasBody) {
      let parsed = undefined;
      if (body.trim()) {
        try {
          parsed = JSON.parse(body);
        } catch (e) {
          setLocalErr('The request body is not valid JSON, so nothing was sent.');
          return;
        }
      }
      payload = parsed;
      return call.run(method, url + queryString(queryValues), payload);
    }
    return call.run(method, url + queryString(queryValues));
  }

  return (
    <div>
      <div className="lv-note">
        Read live from <code>/openapi.json</code>. {ops.length} operation(s) across {tags.length} tag(s) — the
        purpose-built panels cover the main journeys, this covers everything else.
      </div>

      <Section title="Pick an endpoint"
        actions={<E.Btn small onClick={spec.run}>reload spec</E.Btn>}>
        <E.Err error={spec.error} />
        <E.Spinner on={spec.loading} label="loading spec" />
        <div className="lv-row">
          <Field label="tag" value={tag} onChange={setTag} type="select" options={tags} />
        </div>
        <E.Table columns={[
          { key: 'method', label: 'method', render: (o) => o.method.toUpperCase() },
          { key: 'path', label: 'path' },
          { key: 'summary', label: 'summary' },
        ]} rows={visible} onRowClick={choose} empty="spec not loaded" />
      </Section>

      {selected ? (
        <Section title={selected.method.toUpperCase() + ' ' + selected.path}
          subtitle={selected.summary || selected.description || undefined}
          actions={<E.Btn kind="primary" small onClick={send}>send</E.Btn>}>
          {(selected.pathParams || []).length ? (
            <div className="lv-grid">
              {selected.pathParams.map((p) => (
                <Field key={p.name} label={'path: ' + p.name} value={pathValues[p.name] || ''}
                  onChange={(v) => setPathValues({ ...pathValues, [p.name]: v })} hint={p.schema && p.schema.type} />
              ))}
            </div>
          ) : null}
          {(selected.queryParams || []).length ? (
            <div className="lv-grid">
              {selected.queryParams.map((p) => (
                <Field key={p.name} label={'query: ' + p.name} value={queryValues[p.name] || ''}
                  onChange={(v) => setQueryValues({ ...queryValues, [p.name]: v })}
                  hint={(p.schema && p.schema.type) + (p.required ? ' · required' : '')} />
              ))}
            </div>
          ) : null}
          {['post', 'put', 'patch'].includes(selected.method) ? (
            <E.JsonField label="request body" value={body} onChange={setBody} rows={10}
              hint={selected.bodyExample ? 'pre-filled from the schema — edit before sending' : 'no schema found; send {} or a raw object'} />
          ) : null}
          <E.Spinner on={call.loading} />
          <E.Err error={localErr || call.error} />
          <E.Json data={call.data} />
        </Section>
      ) : null}
    </div>
  );
}

function queryString(values) {
  const qs = new URLSearchParams();
  Object.entries(values).forEach(([k, v]) => {
    if (v !== '' && v !== undefined && v !== null) qs.append(k, v);
  });
  const s = qs.toString();
  return s ? '?' + s : '';
}

/* Turn the spec into a flat operation list, resolving just enough $ref to build
 * a starting request body. */
function flatten(spec) {
  if (!spec || !spec.paths) return [];
  const out = [];
  Object.entries(spec.paths).forEach(([path, methods]) => {
    Object.entries(methods).forEach(([method, op]) => {
      if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) return;
      const params = op.parameters || [];
      out.push({
        id: method + ' ' + path,
        method,
        path,
        summary: op.summary || '',
        description: op.description || '',
        tags: op.tags || ['untagged'],
        pathParams: params.filter((p) => p.in === 'path'),
        queryParams: params.filter((p) => p.in === 'query'),
        bodyExample: exampleFor(op, spec),
      });
    });
  });
  return out.sort((a, b) => (a.tags[0] + a.path).localeCompare(b.tags[0] + b.path));
}

function exampleFor(op, spec) {
  const content = op.requestBody && op.requestBody.content && op.requestBody.content['application/json'];
  if (!content || !content.schema) return null;
  return sample(content.schema, spec, 0);
}

function sample(schema, spec, depth) {
  if (!schema || depth > 4) return null;
  if (schema.$ref) {
    const name = schema.$ref.split('/').pop();
    const target = spec.components && spec.components.schemas && spec.components.schemas[name];
    return sample(target, spec, depth + 1);
  }
  if (schema.anyOf || schema.oneOf) {
    const first = (schema.anyOf || schema.oneOf).find((s) => s.type !== 'null') || {};
    return sample(first, spec, depth + 1);
  }
  if (schema.type === 'object' || schema.properties) {
    const out = {};
    Object.entries(schema.properties || {}).forEach(([key, prop]) => {
      out[key] = sample(prop, spec, depth + 1);
    });
    return out;
  }
  if (schema.type === 'array') return [];
  if (schema.default !== undefined) return schema.default;
  if (schema.enum) return schema.enum[0];
  if (schema.type === 'integer' || schema.type === 'number') return 0;
  if (schema.type === 'boolean') return false;
  return '';
}

window.LivePanels = Object.assign(window.LivePanels || {}, { ExplorerPanel });
})();
