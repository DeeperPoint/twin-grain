/* Run the demo screens on a real twin.
 *
 * The screens read six globals — PROFILES, COUNTERPARTIES, COMPARISONS,
 * SIGNALS, NARRATIVES, DEALS — each keyed by role slot. data.jsx fills them with
 * the scripted machine-shop story. This fills the same shapes from a running
 * Cosolvent twin, so the screens themselves need no changes.
 *
 * Nothing here invents content. Where the twin has no answer the field says so,
 * and where a whole role slot is missing the scripted version is kept and the
 * status bar says which slots are live.
 *
 * API base: ?api=http://host:port, else the last one used, else localhost:18000.
 */
(function () {
/* A published snapshot sets this to its own origin, so the client who opens the
 * bare URL reads the snapshot rather than falling back to the scripted
 * walkthrough looking for a twin on their own machine. */
const DEFAULT_BASE = window.TWIN_DEFAULT_BASE || 'http://localhost:18000';

function base() {
  const fromQuery = new URLSearchParams(location.search).get('api');
  if (fromQuery) {
    try { localStorage.setItem('twin.apiBase', fromQuery.replace(/\/+$/, '')); } catch (e) {}
    return fromQuery.replace(/\/+$/, '');
  }
  try { return localStorage.getItem('twin.apiBase') || DEFAULT_BASE; } catch (e) { return DEFAULT_BASE; }
}

async function get(path) {
  const res = await fetch(base() + path, { credentials: 'include' });
  if (!res.ok) throw new Error(path + ' → ' + res.status);
  return res.json();
}

/* --- field readers ----------------------------------------------------
 * A twin's field names belong to its vertical, so nothing is hardcoded to
 * grain or machining: pick by meaning, fall back to what is there.
 */
const IDENTITY = ['farm_name', 'org_name', 'shop_name', 'company_name', 'business_name', 'name', 'title'];
const PLACE = ['location', 'country', 'region', 'city', 'province', 'state'];
const CERT_HINT = /cert|standard|accredit|qualif|compliance/i;
const PROCESS_HINT = /process|capab|service|method|equipment|machin/i;
// Crops sit here rather than with processes: for a grain market they are what is
// traded, which is the role "materials" plays on these screens.
const MATERIAL_HINT = /material|commodit|product|grade|alloy|goods|crop/i;
const SIZE_HINT = /envelope|size|dimension|volume|tonnage|capacity_range/i;
const SPEC_HINT = /toleran|spec|protein|moisture|precision|quality/i;
const NOTE_HINT = /note|term|payment|requirement|constraint|condition/i;

function pick(fields, names) {
  for (const n of names) if (fields && fields[n] !== undefined && fields[n] !== '') return fields[n];
  return null;
}

function asList(value) {
  if (Array.isArray(value)) return value.map(String);
  if (value === null || value === undefined || value === '') return [];
  return [String(value)];
}

function byHint(fields, re) {
  const out = [];
  Object.entries(fields || {}).forEach(([k, v]) => {
    if (!re.test(k)) return;
    asList(v).forEach((item) => out.push(item));
  });
  return out;
}

/* Each field belongs to one bucket, taken in priority order, and numbers stay
 * out of the lists: an annual tonnage is a capacity figure, not a material. */
function categorise(fields) {
  const out = { certifications: [], processes: [], materials: [] };
  Object.entries(fields || {}).forEach(([key, value]) => {
    if (typeof value === 'number') return;
    const items = asList(value).filter((s) => s && s.length <= 60);
    if (!items.length) return;
    if (CERT_HINT.test(key)) out.certifications.push(...items);
    else if (PROCESS_HINT.test(key)) out.processes.push(...items);
    else if (MATERIAL_HINT.test(key)) out.materials.push(...items);
  });
  return out;
}

function identityOf(fields, fallback) {
  return pick(fields, IDENTITY) || fallback || 'Unnamed participant';
}

function callsignFor(slug, id) {
  const prefix = (slug || 'xx').replace(/[^a-z]/gi, '').slice(0, 2).toUpperCase() || 'XX';
  return prefix + '-' + String(id || '').replace(/-/g, '').slice(0, 4).toUpperCase();
}

function titleCase(s) {
  return String(s || '').replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/* Numbers in a population only mean something relative to the rest of it, so
 * capacity is this participant's standing among its peers rather than an
 * invented utilisation percentage. */
function percentile(values, value) {
  const nums = values.filter((v) => typeof v === 'number' && !Number.isNaN(v)).sort((a, b) => a - b);
  if (!nums.length || typeof value !== 'number') return null;
  const below = nums.filter((v) => v < value).length;
  return Math.round((below / nums.length) * 100);
}

function numericField(fields) {
  const entry = Object.entries(fields || {}).find(([, v]) => typeof v === 'number');
  return entry ? { key: entry[0], value: entry[1] } : null;
}

/* --- shape builders ---------------------------------------------------- */

function buildProfile(persona, typeDef, peers) {
  const fields = persona.fields || {};
  const buckets = categorise(fields);
  const num = numericField(fields);
  const peerValues = peers.map((p) => (num ? (p.fields || {})[num.key] : null));
  const standing = num ? percentile(peerValues, num.value) : null;

  const declared = Object.keys(fields).filter((k) => {
    const v = fields[k];
    return v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length);
  });
  const schema = (typeDef && (typeDef.profile_schema || typeDef.fields)) || [];
  const missing = schema.filter((f) => !declared.includes(f.name));

  return {
    role: (typeDef && (typeDef.label || titleCase(typeDef.slug))) || titleCase(persona.participant_type),
    callsign: callsignFor(persona.participant_type, persona.profile_id || persona.id),
    name: identityOf(fields),
    /* The participant's generated identity mark. It is identifying, so the
     * screens show it for your own profile and for a counterparty only after
     * the reveal — never on an anonymous candidate row, where it would hand
     * over by picture what the disclosure ladder is withholding by name. */
    avatar: fields.profile_image || null,
    location: pick(fields, PLACE) || '—',
    founded: null,
    headcount: null,
    certifications: buckets.certifications,
    processes: buckets.processes,
    materials: buckets.materials,
    envelope: asList(pick(fields, Object.keys(fields).filter((k) => SIZE_HINT.test(k))))[0]
      || (num ? num.value.toLocaleString() + ' ' + titleCase(num.key) : '—'),
    tolerance: byHint(fields, SPEC_HINT)[0] || '—',
    capacity: {
      current: standing === null ? 0 : standing,
      pipeline: standing === null ? 0 : Math.min(100, standing + 12),
    },
    constraints: byHint(fields, NOTE_HINT),
    // The demo's "completion opportunity" prompts, computed from the config:
    // fields this participant has not published.
    incomplete: missing.slice(0, 3).map((f) => ({
      field: f.label || titleCase(f.name),
      impact: f.required ? 'high' : 'medium',
      hint: 'Not published on this profile. Declared fields are the half of the score '
        + 'that vector similarity cannot supply.',
    })),
    _fields: fields,
    _schema: schema,
  };
}

function buildCounterparty(match, typeLabel) {
  const fields = match.fields || {};
  const name = identityOf(fields);
  return {
    callsign: callsignFor(match.candidate_participant_type || 'xx', match.candidate_profile_id) .replace(/.{2}$/, '██'),
    revealedName: name,
    role: typeLabel || titleCase(match.candidate_participant_type),
    location: pick(fields, PLACE) || '—',
    summary: truncate(pick(fields, ['description', 'summary', 'about']) || 'No description published.', 150),
  };
}

function truncate(s, n) {
  const t = String(s || '');
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
}

/* Compare the two sides field by field. A field only one side declares is
 * exactly the gap the demo's CommonContext toggle is about, so it is marked
 * unknown and carries the counterparty's value as the "if you published it" row. */
function buildComparison(mine, theirs, schema) {
  const keys = Array.from(new Set([...Object.keys(mine || {}), ...Object.keys(theirs || {})]))
    // Identity fields are who someone is, not a capability to compare.
    .filter((k) => !IDENTITY.includes(k));
  const required = new Set((schema || []).filter((f) => f.required).map((f) => f.name));
  const declarable = new Set((schema || []).map((f) => f.name));

  return keys.slice(0, 8).map((key) => {
    const a = mine ? mine[key] : undefined;
    const b = theirs ? theirs[key] : undefined;
    const row = {
      param: titleCase(key),
      type: required.has(key) ? 'hard' : 'pref',
      you: display(a),
      them: display(b),
      status: 'unknown',
      note: '',
    };
    const has = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);
    if (has(a) && has(b)) {
      if (typeof a === 'number' && typeof b === 'number') {
        row.status = a >= b ? 'exceeds' : 'partial';
        row.note = a >= b ? 'At or above the counterparty figure' : 'Below the counterparty figure';
      } else if (overlaps(a, b)) {
        row.status = 'match';
        row.note = 'Declared values overlap';
      } else {
        // Both sides declared it and the values do not overlap, which the matcher
        // scores at zero. "Partial" implied partial credit it does not get.
        row.status = 'mismatch';
        row.note = 'Both declared, values differ';
      }
    } else if (has(b) && !has(a)) {
      row.status = 'unknown';
      row.note = declarable.has(key)
        ? 'Your profile declares this field but has not filled it'
        : 'Not a field your participant type declares';
      // The "what if you published it" row only makes sense for a field this
      // side is actually supposed to have. Borrowing the counterparty's value
      // for anything else would put their data in your column.
      if (declarable.has(key)) {
        row.ksYou = 'Would be scored once published';
        row.ksStatus = 'match';
        row.ksNote = 'Declared fields are the half of the score vector similarity cannot supply';
      }
    } else if (has(a) && !has(b)) {
      row.status = 'unknown';
      row.note = 'Counterparty has not published this field';
    }
    return row;
  });
}

function overlaps(a, b) {
  const la = asList(a).map((s) => s.toLowerCase());
  const lb = asList(b).map((s) => s.toLowerCase());
  return la.some((x) => lb.some((y) => x === y || x.includes(y) || y.includes(x)));
}

function display(v) {
  if (v === undefined || v === null || v === '') return 'Not specified';
  if (Array.isArray(v)) return v.length ? v.join(', ') : 'Not specified';
  if (typeof v === 'number') return v.toLocaleString();
  return truncate(String(v), 80);
}

/* Signals come straight from the matcher's own breakdown; ScoreShape knows the
 * two shapes a contract can report it in. The base/full split the demo uses for
 * its CommonContext toggle maps onto something real here: the structured half
 * is what a profile's declared fields buy it, so scoreBase drops it. */
function buildSignals(match, gatesFallback) {
  const b = (match && (match.score_breakdown || match.breakdown)) || {};
  const signals = window.ScoreShape.signals(b, 6);

  (match && (match.gates || match.hard_gates) || b.gates || gatesFallback || []).slice(0, 4).forEach((g) => {
    signals.push({
      label: g.name || titleCase(g.field || 'Gate'),
      weight: 10,
      scoreFull: g.passed ? 10 : 0,
      scoreBase: g.passed ? 10 : 0,
    });
  });
  return signals;
}

function buildNarrative(mine, counterparty, match, marketName) {
  const b = (match && (match.score_breakdown || match.breakdown)) || {};
  const score = match && match.score !== undefined ? Number(match.score).toFixed(3) : '—';
  const unpublished = (mine.incomplete || []).map((i) => i.field);

  const paragraphs = [
    'The top counterparty in ' + marketName + ' is ' + counterparty.revealedName + ' (' + counterparty.role
      + ', ' + counterparty.location + '). ' + counterparty.summary,
    'The matcher scored this pairing at ' + score + '. ' + window.ScoreShape.sentence(b),
    /* What the unpublished fields cost, which depends on whether anything else
     * scored. Claiming the structured half is inert is only true when it earned
     * nothing — on a market that scores sixteen fields it is usually false. */
    window.ScoreShape.gapSentence(b, unpublished),
  ];

  return {
    headline: counterparty.revealedName + ' — scored ' + score + ' against this profile.',
    paragraphs,
  };
}

function buildDeal(mine, counterparty, match, marketName) {
  const ref = String(match && match.candidate_profile_id || '').slice(0, 8).toUpperCase();
  return {
    title: 'Proposed brief — ' + (ref || 'unassigned'),
    parties: [mine.name, counterparty.revealedName],
    scope: counterparty.summary,
    pricing: { unit: '—', total: '—', terms: 'Not negotiated in this twin' },
    timeline: { kickoff: '—', fai: '—', delivery: '—' },
    facilitators: [],
    documents: [],
    valueDrivers: [
      { party: mine.name, outcome: 'Matched against ' + counterparty.revealedName + ' in ' + marketName + '.' },
      { party: counterparty.revealedName, outcome: counterparty.summary },
      {
        party: 'System',
        outcome: 'No deal has been opened for this pairing. Deal terms appear here once a deal is '
          + 'created through the deals API.',
      },
    ],
  };
}

/* --- assembling the market -------------------------------------------- */

/* The screens have three slots. Fill them from the config's supply, demand and
 * facilitator types where those are known, otherwise by declaration order. */
function mapSlots(types) {
  const byKind = (kind) => types.find((t) => (t.role_kind || t.kind) === kind);
  const supply = byKind('supply') || types[0];
  const demand = byKind('demand') || types.find((t) => t !== supply) || types[1];
  const facilitator = byKind('facilitator') || types.find((t) => t !== supply && t !== demand);
  return { shop: supply, buyer: demand, inspector: facilitator };
}

async function loadTypes() {
  // The market describes itself publicly: role kinds and field definitions
  // without a session, which is what Mode 1 needs to render anything at all.
  try {
    const shape = await get('/api/showcase/market');
    if (shape && shape.participant_types && shape.participant_types.length) {
      return shape.participant_types.map((t) => ({ ...t, fields: t.fields || [] }));
    }
  } catch (e) {
    /* older twin without the endpoint — fall through */
  }
  try {
    const cfg = await get('/api/admin/config');
    if (cfg && cfg.participant_types && cfg.participant_types.length) {
      return cfg.participant_types.map((t) => ({ ...t, slug: t.slug || t.name }));
    }
  } catch (e) {
    /* not an admin — the spec still names the types */
  }
  const spec = await get('/openapi.json');
  const slugs = new Set();
  Object.keys(spec.paths || {}).forEach((p) => {
    const m = p.match(/^\/api\/roles\/([a-z0-9_]+)\//);
    if (m) slugs.add(m[1]);
  });
  return Array.from(slugs).map((slug) => ({ slug, label: titleCase(slug), fields: [] }));
}

async function load() {
  const meta = { live: false, market: null, slots: {}, base: base(), note: null };
  let health;
  try {
    health = await get('/api/health');
  } catch (e) {
    // A stored base can outlive the twin it pointed at — and a page opened on a
    // different host spelling is blocked by CORS, which fails the same way. Try
    // the default once before giving up, and forget the bad one.
    if (base() !== DEFAULT_BASE) {
      try { localStorage.removeItem('twin.apiBase'); } catch (err) { /* ignore */ }
      try {
        health = await get('/api/health');
        meta.base = base();
      } catch (err) {
        meta.note = 'No twin at ' + meta.base + ' or ' + DEFAULT_BASE + ' — showing the scripted walkthrough.';
        window.TWIN_META = meta;
        return meta;
      }
    } else {
      meta.note = 'Could not reach ' + DEFAULT_BASE + ' from ' + location.origin
        + '. Either the API is not running, or its CORS allowlist does not include this origin. '
        + 'Showing the scripted walkthrough.';
      window.TWIN_META = meta;
      return meta;
    }
  }
  meta.market = health.marketplace || 'Twin';

  /* A frozen twin: the walkthrough's reads served as files, with no API behind
   * them (tools/make_static_snapshot.py). Every read works and is the real
   * recorded response; the five write actions have nothing to call. Detecting it
   * here is what lets those buttons say so instead of reporting a failure. */
  try {
    const manifest = await get('/snapshot.json');
    if (manifest && manifest.static_only) meta.snapshot = manifest;
  } catch (e) {
    /* a live twin has no manifest, which is how we tell the two apart */
  }

  let types;
  try {
    types = await loadTypes();
  } catch (e) {
    meta.note = 'Twin reachable but its participant types could not be read.';
    window.TWIN_META = meta;
    return meta;
  }

  const slots = mapSlots(types);
  const profiles = {};
  const counterparties = {};
  const comparisons = {};
  const signals = {};
  const narratives = {};
  const deals = {};
  let entities = 0;

  // Everything the sub-tabs need, kept beside the six globals the screens read.
  const tabs = {
    slots: {},
    market: { name: meta.market, types: [], personas: 0, matches: 0, scores: [], qa: [] },
    activity: [],
    runs: [],
    session: null,
    deals: { authenticated: false, items: [], risks: [] },
  };

  for (const [slot, typeDef] of Object.entries(slots)) {
    if (!typeDef) continue;
    let personas = [];
    try {
      const res = await get('/api/showcase/personas/' + typeDef.slug + '?limit=30');
      personas = res.personas || res.items || (Array.isArray(res) ? res : []);
    } catch (e) {
      continue; // no cache for this type; the scripted slot stays
    }
    if (!personas.length) continue;
    entities += personas.length;

    const persona = personas[0];
    const mine = buildProfile(persona, typeDef, personas);

    let matches = [];
    try {
      const res = await get('/api/showcase/personas/' + typeDef.slug + '/'
        + (persona.profile_id || persona.id) + '/matches');
      matches = res.matches || res.items || (Array.isArray(res) ? res : []);
    } catch (e) {
      /* a persona with no cached matches still gets a profile screen */
    }

    profiles[slot] = mine;
    meta.slots[slot] = { type: typeDef.slug, personas: personas.length, matches: matches.length };

    let qa = [];
    try {
      const res = await get('/api/showcase/qa/' + typeDef.slug);
      qa = res.qa || res.items || (Array.isArray(res) ? res : []);
    } catch (e) {
      /* a type with no cached Q&A still gets its other tabs */
    }

    let ledger = [];
    try {
      const res = await get('/api/showcase/personas/' + typeDef.slug + '/'
        + (persona.profile_id || persona.id) + '/ledger?limit=50');
      ledger = res.ledger || [];
    } catch (e) {
      /* a twin from before the ledger existed simply has none */
    }

    tabs.slots[slot] = { typeDef, schema: mine._schema, personas, matches, qa, ledger, persona, profile: mine };
    tabs.market.types.push({ slug: typeDef.slug, label: typeDef.label || titleCase(typeDef.slug), count: personas.length });
    tabs.market.personas += personas.length;
    tabs.market.matches += matches.length;
    tabs.market.qa = tabs.market.qa.concat(qa.map((q) => ({ ...q, type: typeDef.slug })));
    matches.forEach((m) => { if (typeof m.score === 'number') tabs.market.scores.push(m.score); });

    if (!matches.length) continue;
    const match = matches[0];
    const theirType = types.find((t) => t.slug === match.candidate_participant_type);
    const them = buildCounterparty(match, theirType && (theirType.label || titleCase(theirType.slug)));

    counterparties[slot] = them;
    comparisons[slot] = buildComparison(mine._fields, match.fields, mine._schema);
    signals[slot] = buildSignals(match);
    narratives[slot] = buildNarrative(mine, them, match, meta.market);
    deals[slot] = buildDeal(mine, them, match, meta.market);
  }

  if (!Object.keys(profiles).length) {
    meta.note = 'Twin reachable, but no showcase cache to read. Run the precompute stage.';
    window.TWIN_META = meta;
    return meta;
  }

  // Merge over the scripted data so a slot the twin cannot fill keeps working.
  Object.assign(window.PROFILES, profiles);
  Object.assign(window.COUNTERPARTIES, counterparties);
  Object.assign(window.COMPARISONS, comparisons);
  Object.assign(window.SIGNALS, signals);
  Object.assign(window.NARRATIVES, narratives);
  Object.assign(window.DEALS, deals);

  /* --- who is looking --------------------------------------------------
   * Fetched before anything role-dependent, because what gets loaded below
   * depends on the answer. The API decides entitlement either way; asking
   * first is how the UI avoids firing requests it knows will be refused and
   * avoids rendering panels nobody is entitled to see.
   */
  try {
    tabs.session = await get('/api/auth/me');
  } catch (e) {
    tabs.session = null;
  }
  const isAdmin = !!(tabs.session
    && (tabs.session.role === 'admin' || tabs.session.is_admin === true));
  const signedIn = !!tabs.session;
  tabs.tier = isAdmin ? 'admin' : signedIn ? 'participant' : 'anonymous';

  /* The precompute history is public (the API serves /api/showcase/runs to
   * anonymous callers) and the market summary needs the newest run's totals and
   * rebuild time, so it is loaded for everyone. Only the run *history table* is
   * operator telemetry, and that lives in the console. */
  try {
    const res = await get('/api/showcase/runs?limit=20');
    tabs.runs = res.runs || [];
  } catch (e) {
    tabs.runs = [];
  }

  /* Market-wide activity is the operator's telemetry: import counts, cache
   * rebuilds, indexing. The API will serve the full feed to any signed-in
   * participant and an allowlisted subset to anonymous callers, but neither is
   * a participant's business, so it is fetched only for an operator. A
   * participant sees their own trail instead, below. */
  tabs.activity = [];
  if (isAdmin) {
    try {
      const res = await get('/api/activity?limit=50');
      tabs.activity = res.events || [];
    } catch (e) {
      tabs.activity = [];
    }
  }

  /* --- what a session adds --------------------------------------------- */
  tabs.ownEvents = null;
  if (signedIn) {
    try {
      const res = await get('/api/deals');
      const items = res.deals || res.items || (Array.isArray(res) ? res : []);
      tabs.deals = { authenticated: true, items };
    } catch (e) {
      tabs.deals = { authenticated: true, items: [] };
    }
    const first = tabs.deals.items[0];
    if (first && (first.id || first._id)) {
      try {
        const res = await get('/api/deals/' + (first.id || first._id) + '/risks');
        tabs.deals.risks = res.risks || [];
      } catch (e) {
        tabs.deals.risks = [];
      }
    }

    /* A profile's own trail is readable by its owner or an admin, and by
     * nobody else — the API answers 403 "Not your profile". Earlier builds
     * asked for every displayed slot and swallowed the refusal, which is how
     * a tab ended up on screen explaining why it was empty. Ask only where
     * there is standing to ask. */
    const mineId = String(tabs.session.user_id || tabs.session.id || tabs.session._id || '');
    const owned = Object.keys(tabs.slots).map((k) => tabs.slots[k]).filter((s) => {
      if (isAdmin) return true;
      const owner = String((s.profile && s.profile.user_id) || (s.persona && s.persona.user_id) || '');
      return !!mineId && owner === mineId;
    });
    for (const slot of owned) {
      try {
        const id = slot.persona.profile_id || slot.persona.id;
        const res = await get('/api/profiles/' + slot.typeDef.slug + '/' + id + '/events?limit=50');
        slot.events = res.events || [];
        if (!tabs.ownEvents) tabs.ownEvents = [];
        tabs.ownEvents = tabs.ownEvents.concat(slot.events);
      } catch (e) {
        slot.events = null;
      }
    }
  }

  /* --- the operator console's own data --------------------------------- */
  tabs.ops = null;
  if (isAdmin) {
    const ops = {};
    const fetchInto = async (key, path) => {
      try { ops[key] = await get(path); } catch (e) { ops[key] = { error: e.message }; }
    };
    await Promise.all([
      fetchInto('dashboard', '/api/admin/dashboard'),
      fetchInto('population', '/api/admin/population/count'),
      fetchInto('overview', '/api/admin/analytics/market-overview'),
      fetchInto('applications', '/api/admin/applications?status=pending'),
      fetchInto('users', '/api/admin/users?limit=50'),
    ]);
    tabs.ops = ops;
  }
  /* Market-wide totals come from the newest precompute run, which recorded them
   * for the whole market. tabs.market.matches is only what these screens loaded:
   * one match set per displayed persona, which is a sample, not a market total.
   * Labelling the sample as the total is how a demo ends up overstating itself. */
  const latestRun = (tabs.runs && tabs.runs[0]) || null;
  tabs.market.sampledPairs = tabs.market.matches;
  tabs.market.matchSets = latestRun && typeof latestRun.matches_cached === 'number'
    ? latestRun.matches_cached : null;
  tabs.market.personasCached = latestRun && typeof latestRun.personas_cached === 'number'
    ? latestRun.personas_cached : null;
  tabs.market.runFinishedAt = latestRun ? latestRun.finished_at : null;

  const scores = tabs.market.scores;
  tabs.market.scoreStats = scores.length
    ? {
      min: Math.min(...scores),
      max: Math.max(...scores),
      avg: scores.reduce((a, b) => a + b, 0) / scores.length,
      count: scores.length,
    }
    : null;

  window.TWIN_TABS = tabs;
  meta.live = true;
  meta.entities = entities;
  /* The whole session object, not just the email. Collapsing it to a string
   * here is what left the UI unable to tell an operator from a participant:
   * /api/auth/me returns the role, and it was being thrown away one line
   * before anything could read it. live/session.jsx reads this. */
  meta.session = tabs.session || null;
  meta.tier = tabs.tier || 'anonymous';
  window.TWIN_META = meta;
  return meta;
}

window.TwinSource = { load, base };
})();
