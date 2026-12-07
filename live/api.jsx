/* Live twin API client.
 *
 * The demo screens in this repo run on fixed data. This talks to a real
 * Cosolvent backend instead: session cookies, the marketplace config, the
 * showcase cache a provisioning run builds, and every module router.
 *
 * Loaded as a plain script (no bundler), so everything hangs off window.
 */
(function () {
const DEFAULT_BASE = 'http://localhost:18000';
const BASE_KEY = 'twin.apiBase';
const KEY_KEY = 'twin.apiKey';

function getBase() {
  try {
    return localStorage.getItem(BASE_KEY) || DEFAULT_BASE;
  } catch (e) {
    return DEFAULT_BASE;
  }
}

function setBase(value) {
  try {
    localStorage.setItem(BASE_KEY, (value || '').replace(/\/+$/, '') || DEFAULT_BASE);
  } catch (e) {
    /* private window: fall back to the default for this session */
  }
}

function getApiKey() {
  try {
    return localStorage.getItem(KEY_KEY) || '';
  } catch (e) {
    return '';
  }
}

function setApiKey(value) {
  try {
    if (value) localStorage.setItem(KEY_KEY, value);
    else localStorage.removeItem(KEY_KEY);
  } catch (e) {
    /* ignore */
  }
}

/* --- request log -------------------------------------------------------
 * Every call is recorded so you can see exactly which endpoint produced
 * what is on screen. Subscribers re-render when it changes.
 */
const log = [];
const listeners = new Set();
let seq = 0;

function pushLog(entry) {
  log.unshift(entry);
  if (log.length > 60) log.length = 60;
  listeners.forEach((fn) => {
    try {
      fn(log);
    } catch (e) {
      /* a broken subscriber must not break the request */
    }
  });
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/* --- the call itself --------------------------------------------------- */

async function request(method, path, { body, query, raw } = {}) {
  let url = path.startsWith('http') ? path : getBase() + path;
  if (query) {
    const qs = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.append(k, v);
    });
    const s = qs.toString();
    if (s) url += (url.includes('?') ? '&' : '?') + s;
  }

  const headers = {};
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const apiKey = getApiKey();
  if (apiKey) headers['X-API-Key'] = apiKey;

  const started = performance.now();
  const id = ++seq;
  let res;
  let payload;
  let error = null;

  try {
    res = await fetch(url, {
      method,
      headers,
      credentials: 'include', // session_token is an HttpOnly cookie
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch (e) {
    // A network-level failure here is almost always one of two things, and
    // guessing wrong wastes a lot of time — so say both.
    error = new Error(
      'Could not reach ' + getBase() + '. Either the API is not running, or its ' +
      'CORS allowlist does not include this page’s origin (' + location.origin + ').'
    );
    error.kind = 'network';
    pushLog({ id, method, path, status: 0, ms: Math.round(performance.now() - started), error: error.message });
    throw error;
  }

  const ms = Math.round(performance.now() - started);
  const ctype = res.headers.get('content-type') || '';

  if (raw) {
    payload = await res.blob();
  } else if (ctype.includes('application/json')) {
    payload = await res.json().catch(() => null);
  } else {
    payload = await res.text();
  }

  pushLog({ id, method, path, status: res.status, ms, ok: res.ok });

  if (!res.ok) {
    const detail =
      payload && typeof payload === 'object'
        ? payload.detail || payload.message || JSON.stringify(payload)
        : String(payload || '').slice(0, 400);
    const err = new Error(method + ' ' + path + ' → ' + res.status + (detail ? ': ' + detail : ''));
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

const api = {
  get: (p, opts) => request('GET', p, opts),
  post: (p, body, opts) => request('POST', p, { ...(opts || {}), body }),
  put: (p, body, opts) => request('PUT', p, { ...(opts || {}), body }),
  patch: (p, body, opts) => request('PATCH', p, { ...(opts || {}), body }),
  del: (p, opts) => request('DELETE', p, opts),
};

/* --- named endpoints --------------------------------------------------
 * Grouped the way the backend is, so a panel reads like the module it drives.
 */
const TwinAPI = {
  base: { get: getBase, set: setBase },
  apiKey: { get: getApiKey, set: setApiKey },
  log: { entries: () => log, subscribe },
  raw: api,

  health: () => api.get('/api/health'),
  openapi: () => api.get('/openapi.json'),

  auth: {
    signup: (b) => api.post('/api/auth/signup', b),
    login: (b) => api.post('/api/auth/login', b),
    logout: () => api.post('/api/auth/logout'),
    me: () => api.get('/api/auth/me'),
    bootstrap: (b) => api.post('/api/auth/bootstrap', b),
    demoPersona: (b) => api.post('/api/auth/demo-persona', b || {}),
    apiKeys: {
      list: () => api.get('/api/auth/api-keys'),
      create: (b) => api.post('/api/auth/api-keys', b),
      revoke: (id) => api.del('/api/auth/api-keys/' + encodeURIComponent(id)),
    },
  },

  profiles: {
    register: (type, b) => api.post('/api/profiles/' + type + '/register', b),
    registerExtract: (type, b) => api.post('/api/profiles/' + type + '/register/extract', b),
    getDraft: (type) => api.get('/api/profiles/' + type + '/draft'),
    putDraft: (type, b) => api.put('/api/profiles/' + type + '/draft', b),
    submitDraft: (type, b) => api.post('/api/profiles/' + type + '/draft/submit', b || {}),
    me: (type) => api.get('/api/profiles/' + type + '/me'),
    extractFromProse: (type, b) => api.post('/api/profiles/' + type + '/me/extract', b),
    getClarify: (type) => api.get('/api/profiles/' + type + '/me/clarify'),
    answerClarify: (type, b) => api.post('/api/profiles/' + type + '/me/clarify', b),
    get: (type, id) => api.get('/api/profiles/' + type + '/' + id),
    update: (type, id, b) => api.put('/api/profiles/' + type + '/' + id, b),
    aiGenerate: (type, id, b) => api.post('/api/profiles/' + type + '/' + id + '/ai-generate', b || {}),
    aiApprove: (type, id, b) => api.post('/api/profiles/' + type + '/' + id + '/ai-approve', b || {}),
    aiReject: (type, id, b) => api.post('/api/profiles/' + type + '/' + id + '/ai-reject', b || {}),
    suggestedMatches: (type, id, limit) =>
      api.get('/api/profiles/' + type + '/' + id + '/suggested-matches', { query: { limit } }),
  },

  discovery: {
    search: (b) => api.post('/api/search', b),
    searchType: (type, b) => api.post('/api/search/' + type, b),
  },

  deals: {
    list: (query) => api.get('/api/deals', { query }),
    create: (b) => api.post('/api/deals', b),
    get: (id) => api.get('/api/deals/' + id),
    respond: (id, b) => api.post('/api/deals/' + id + '/respond', b),
    advance: (id, b) => api.post('/api/deals/' + id + '/advance', b || {}),
    consent: (id, b) => api.post('/api/deals/' + id + '/consent', b || {}),
    instrument: (id, b) => api.post('/api/deals/' + id + '/instrument', b),
    facilitators: (id, b) => api.post('/api/deals/' + id + '/facilitators', b),
    facilitatorSearch: (id, b) => api.post('/api/deals/' + id + '/facilitators/search', b || {}),
    reopen: (id, b) => api.post('/api/deals/' + id + '/reopen', b || {}),
    revive: (id, versionId, b) => api.post('/api/deals/' + id + '/versions/' + versionId + '/revive', b || {}),
    brief: (id) => api.get('/api/deals/' + id + '/brief'),
    handoff: (id, b) => api.post('/api/deals/' + id + '/handoff', b || {}),
    cancel: (id, b) => api.post('/api/deals/' + id + '/cancel', b || {}),
    exit: (id, b) => api.post('/api/deals/' + id + '/exit', b || {}),
    rate: (id, b) => api.post('/api/deals/' + id + '/rate', b),
    demoAgree: (id, b) => api.post('/api/deals/' + id + '/demo/agree', b || {}),
  },

  knowledge: {
    ask: (b) => api.post('/api/knowledge/ask', b),
    gaps: (query) => api.get('/api/knowledge/gaps', { query }),
  },

  showcase: {
    personas: (type, limit) => api.get('/api/showcase/personas/' + type, { query: { limit } }),
    matches: (type, profileId) => api.get('/api/showcase/personas/' + type + '/' + profileId + '/matches'),
    qa: (type) => api.get('/api/showcase/qa/' + type),
  },

  reputation: {
    get: (userId) => api.get('/api/reputation/' + userId),
  },

  comms: {
    conversations: () => api.get('/api/conversations'),
    messages: (id) => api.get('/api/conversations/' + id + '/messages'),
    send: (id, b) => api.post('/api/conversations/' + id + '/messages', b),
    start: (b) => api.post('/api/conversations', b),
  },

  files: {
    upload: (formData) => api.post('/api/files/upload', formData),
    list: () => api.get('/api/files'),
  },

  ai: {
    query: (b) => api.post('/api/ai/query', b),
    followUp: (b) => api.post('/api/ai/follow-up', b),
    knowledge: (b) => api.post('/api/ai/knowledge', b),
    models: () => api.get('/api/ai/models'),
    providers: () => api.get('/api/ai/providers'),
    settings: () => api.get('/api/ai/settings'),
  },

  admin: {
    config: () => api.get('/api/admin/config'),
    dashboard: () => api.get('/api/admin/dashboard'),
    marketOverview: () => api.get('/api/admin/analytics/market-overview'),
    matchDensity: () => api.get('/api/admin/analytics/match-density'),
    runShowcase: () => api.post('/api/admin/showcase/run'),
    users: (query) => api.get('/api/admin/users', { query }),
    setUserRole: (id, b) => api.put('/api/admin/users/' + id + '/role', b),
    applications: (query) => api.get('/api/admin/applications', { query }),
    approve: (id, b) => api.post('/api/admin/applications/' + id + '/approve', b || {}),
    reject: (id, b) => api.post('/api/admin/applications/' + id + '/reject', b || {}),
    profileStatus: (id, b) => api.put('/api/admin/profiles/' + id + '/status', b),
    knowledgeGaps: (query) => api.get('/api/admin/knowledge-gaps', { query }),
    resolveGap: (id, b) => api.post('/api/admin/knowledge-gaps/' + id + '/resolve', b || {}),
    escapeHatches: (query) => api.get('/api/admin/escape-hatches', { query }),
    aiSettings: () => api.get('/api/admin/ai/settings'),
    putAiSettings: (b) => api.put('/api/admin/ai/settings', b),
    aiProviders: () => api.get('/api/admin/ai/providers'),
    faqs: () => api.get('/api/admin/faqs'),
    conversations: () => api.get('/api/admin/conversations'),
  },

  population: {
    count: () => api.get('/api/admin/population/count'),
  },
};

window.TwinAPI = TwinAPI;
})();
