/* What the buttons do.
 *
 * The screens render data loaded once at boot; these are the actions that reach
 * back to the API. Each one reports what happened — including when it cannot act,
 * which is most of the interesting cases: an anonymous visitor cannot re-run a
 * precompute, and a pairing with no deal cannot be countersigned.
 *
 * Nothing here pretends. A button that would need an endpoint the platform does
 * not have says so rather than flashing a success toast.
 */
(function () {
const DEFAULT_BASE = 'http://localhost:18000';

function base() {
  if (window.TwinSource && window.TwinSource.base) return window.TwinSource.base();
  try { return localStorage.getItem('twin.apiBase') || DEFAULT_BASE; } catch (e) { return DEFAULT_BASE; }
}

function live() {
  return window.TWIN_META && window.TWIN_META.live ? (window.TWIN_TABS || null) : null;
}

/* --- feedback ---------------------------------------------------------- */

function toast(message, kind) {
  let host = document.getElementById('twin-toasts');
  if (!host) {
    host = document.createElement('div');
    host.id = 'twin-toasts';
    host.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);'
      + 'z-index:9999;display:flex;flex-direction:column;gap:8px;align-items:center;'
      + 'font-family:Inter,system-ui,sans-serif;pointer-events:none;max-width:min(680px,92vw)';
    document.body.appendChild(host);
  }
  const colour = kind === 'bad' ? '#7f1d1d' : kind === 'warn' ? '#b45309' : '#14532d';
  const el = document.createElement('div');
  el.style.cssText = 'background:#1a1a17;color:#f7f5ef;border-left:3px solid ' + colour + ';'
    + 'padding:10px 14px;border-radius:4px;font-size:13px;line-height:1.5;'
    + 'box-shadow:0 8px 24px rgba(0,0,0,.28);opacity:0;transition:opacity 160ms;white-space:pre-wrap';
  el.textContent = message;
  host.appendChild(el);
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 200);
  }, kind === 'bad' ? 7000 : 4500);
}

/* --- plumbing ---------------------------------------------------------- */

async function call(method, path, body) {
  const res = await fetch(base() + path, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const ctype = res.headers.get('content-type') || '';
  const payload = ctype.includes('json') ? await res.json().catch(() => null) : await res.text();
  if (!res.ok) {
    const detail = payload && typeof payload === 'object' ? (payload.detail || JSON.stringify(payload)) : String(payload || '');
    const err = new Error(detail || (method + ' ' + path + ' failed with ' + res.status));
    err.status = res.status;
    throw err;
  }
  return payload;
}

function download(filename, data) {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('Downloaded ' + filename + ' — the API response, not a rendering of it.');
}

async function copy(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    toast(label + ' copied to the clipboard.');
  } catch (e) {
    window.prompt(label + ' — copy this:', text);
  }
}

function slotFor(role) {
  const tabs = live();
  if (!tabs) return null;
  return tabs.slots[role] || tabs.slots[Object.keys(tabs.slots)[0]] || null;
}

function needsLive() {
  if (live()) return false;
  toast('This walkthrough is running on scripted data, so there is no twin to act on.', 'warn');
  return true;
}

/* A frozen twin serves every read but can answer no write, so an action that
 * writes says which one it is rather than failing with a transport error. */
function needsWritableTwin(what) {
  if (needsLive()) return true;
  const snapshot = window.TWIN_META && window.TWIN_META.snapshot;
  if (!snapshot) return false;
  toast('This is a published snapshot of the twin — every figure on these screens is a real '
    + 'recorded response, but there is no API behind it to ' + what + '.\n'
    + 'It needs a running twin: ' + (snapshot.static_only || []).length
    + ' write actions are unavailable here.', 'warn');
  return true;
}

function firstDeal() {
  const tabs = live();
  const deals = tabs && tabs.deals;
  if (!deals || !deals.authenticated) {
    toast('Sign in first — the showcase walkthrough is anonymous, and deals belong to an account.\n'
      + 'Use the console at live.html, Session panel.', 'warn');
    return null;
  }
  const deal = (deals.items || [])[0];
  if (!deal) {
    toast('You are signed in, but have no deal open. Create one and this acts on it.', 'warn');
    return null;
  }
  return deal;
}

/* --- the actions ------------------------------------------------------- */

const TwinActions = {
  toast,

  /* Dashboard */
  async rerunMatch() {
    if (needsWritableTwin('re-run the matcher')) return;
    toast('Re-running precompute over the loaded population…');
    try {
      const res = await call('POST', '/api/admin/showcase/run');
      toast('Precompute finished: ' + res.personas_cached + ' persona(s), '
        + res.matches_cached + ' match set(s), ' + res.qa_cached + ' answer(s). Reload to see it.');
    } catch (e) {
      if (e.status === 401) {
        toast('Re-running the match is an admin action, and this walkthrough is anonymous.\n'
          + 'Sign in as an admin (console → Session → bootstrap admin) and press it again.', 'warn');
      } else if (e.status === 403) {
        toast('Signed in, but precompute is an admin action and this account is a participant.\n'
          + 'A participant can read the cache; rebuilding it belongs to whoever runs the market.', 'warn');
      } else {
        toast('Could not re-run: ' + e.message, 'bad');
      }
    }
  },

  async search(role, query) {
    if (needsWritableTwin('run a live search')) return;

    /* can_search is a per-role permission, so it only decides anything once
     * there is a session to carry a role. A market may also open discovery to
     * anonymous visitors (discovery.access.anonymous_search_enabled), and this
     * one does — so pre-empting an anonymous search because the role on display
     * lacks the permission would refuse what the market actually allows. Check
     * it only when signed in as that type; otherwise let the API decide. */
    const slot = slotFor(role);
    const session = (live() && live().session) || null;
    const signedInAsThisRole = !!(session && slot && slot.typeDef
      && session.participant_type === slot.typeDef.slug);
    const perms = (slot && slot.typeDef && slot.typeDef.permissions) || null;
    if (signedInAsThisRole && perms && perms.can_search === false) {
      const allowed = ((live() && live().market && live().market.types) || [])
        .map((t) => t.slug)
        .filter((sl) => {
          const def = Object.values(live().slots).find((x) => x.typeDef.slug === sl);
          return def && def.typeDef.permissions && def.typeDef.permissions.can_search;
        });
      toast('This market does not give ' + (slot.typeDef.label || slot.typeDef.slug)
        + ' the can_search permission, so the backend would refuse this.'
        + (allowed.length ? '\nOn this market that is ' + allowed.join(', ') + '.' : '')
        + '\nMatching still runs for this role — it is discovery that is one-directional here.', 'warn');
      return;
    }

    const term = query !== undefined ? query : window.prompt('Search the twin — free text over indexed profiles:');
    if (!term) return;
    try {
      const res = await call('POST', '/api/search', { query: term, page: 1, page_size: 10 });
      const results = res.results || res.items || (Array.isArray(res) ? res : []);
      if (!results.length) {
        toast('No matches for "' + term + '". Only types the config marks searchable are returned.', 'warn');
        return;
      }
      const lines = results.slice(0, 5).map((r) => {
        const f = r.fields || {};
        const key = ['company_name', 'farm_name', 'org_name', 'shop_name', 'name'].find((k) => f[k]);
        return '· ' + (key ? f[key] : r.id) + '  ' + (r.score === undefined ? '' : Number(r.score).toFixed(3));
      });
      toast(results.length + ' result(s) for "' + term + '":\n' + lines.join('\n'));
    } catch (e) {
      if (e.status === 401) {
        toast('Search needs a session: it reads live vectors rather than the public cache.\n'
          + 'The showcase walkthrough is anonymous by design.', 'warn');
      } else if (e.status === 403) {
        toast('Signed in, but this role is not permitted to search on this market '
          + '(can_search is off for it).', 'warn');
      } else {
        toast('Search failed: ' + e.message, 'bad');
      }
    }
  },

  /* Profile */
  exportProfile(role) {
    if (needsLive()) return;
    const slot = slotFor(role);
    if (!slot) return toast('No participant loaded for this role.', 'warn');
    download('profile-' + (slot.typeDef.slug || role) + '.json', slot.persona);
  },

  viewPublicTwin(role) {
    const slot = slotFor(role);
    const type = slot ? slot.typeDef.slug : '';
    window.open(base() + '/api/showcase/personas/' + type + '?limit=30', '_blank', 'noopener');
    toast('Opened the public showcase feed — what an anonymous visitor can read.');
  },

  /* Match report */
  downloadReport(role) {
    if (needsLive()) return;
    const slot = slotFor(role);
    if (!slot) return toast('No participant loaded for this role.', 'warn');
    download('match-report-' + (slot.typeDef.slug || role) + '.json', {
      participant: slot.persona,
      matches: slot.matches,
      ledger: slot.ledger,
    });
  },

  shareInternally() {
    copy(location.href, 'A link to this exact screen');
  },

  /* Returns whether consent was actually recorded, so the caller does not
   * light up "your consent recorded" over a refusal. The body is empty on
   * purpose: scope defaults to disclosure_advance, which is the identity
   * reveal. */
  async requestReveal() {
    if (needsWritableTwin('record consent')) return false;
    const deal = firstDeal();
    if (!deal) return false;
    const id = deal.id || deal._id;
    try {
      await call('POST', '/api/deals/' + id + '/consent', {});
      toast('Consent recorded on deal ' + String(id).slice(0, 8) + '. Identity opens when both sides consent.');
      return true;
    } catch (e) {
      // Disclosure is gated on the story chain, not on a button: a reveal
      // cannot run before the parties have agreed on anything to reveal.
      if (e.status === 409) {
        toast('Not yet: ' + e.message + '.\n'
          + 'A milestone is a version every required party has acknowledged. Until there is one, '
          + 'there is nothing agreed for a reveal to attach to.', 'warn');
      } else {
        toast('Could not record consent: ' + e.message, 'bad');
      }
      return false;
    }
  },

  /* Session and deal setup.
   *
   * Both markets' contracts disable public signup, so there is no account to
   * create here. In Mode 2 the twin instead lends out one of its own imported
   * participants through /api/auth/demo-persona — which is also why the identity
   * that appears is a different shop each time. */
  async signIn(participantType) {
    if (needsWritableTwin('open a session')) return;
    const tabs = live();
    const slot = tabs && tabs.slots[Object.keys(tabs.slots)[0]];
    const type = participantType || (slot && slot.typeDef.slug);
    if (!type) return toast('No participant type loaded to sign in as.', 'warn');
    try {
      const res = await call('POST', '/api/auth/demo-persona', { participant_type: type });
      const name = (res.persona && res.persona.fields
        && (res.persona.fields.company_name || res.persona.fields.farm_name)) || res.email;
      // The screens read their data once, at boot. Telling the operator to reload
      // meant the click appeared to do nothing at all until they did.
      toast('Signed in as ' + name + ' (' + type + '). Reloading…');
      setTimeout(() => location.reload(), 900);
    } catch (e) {
      if (e.status === 403) {
        toast('Persona sign-in is only open in demo mode. Start the API with DEMO_MODE=live '
          + '(tools/run_demo.sh does) and press it again.', 'warn');
      } else if (e.status === 404) {
        toast('No synthetic ' + type + ' available to sign in as — import a population first.', 'warn');
      } else {
        toast('Could not sign in: ' + e.message, 'bad');
      }
    }
  },

  async openDeal() {
    if (needsWritableTwin('open a deal')) return;
    const tabs = live();
    if (!tabs.deals || !tabs.deals.authenticated) {
      return toast('Sign in first — a deal belongs to an account.', 'warn');
    }
    /* The counterparty is chosen server-side. It has to be: a deal needs a
     * counterparty's user id, and the anonymous showcase cache these screens
     * read withholds those on purpose. */
    try {
      const deal = await call('POST', '/api/deals/demo/open');
      toast('Deal ' + String(deal.id || deal._id).slice(0, 8) + ' opened with a '
        + (deal.counterparty_participant_type || 'counterparty')
        + '. Reloading…');
      setTimeout(() => location.reload(), 900);
    } catch (e) {
      if (e.status === 403) {
        toast('Opening a deal from here is a demo-mode action. Start the API with DEMO_MODE=live '
          + '(tools/run_demo.sh does) and press it again.', 'warn');
      } else if (e.status === 404) {
        toast('No synthetic counterparty with an account on the other side of this market '
          + '— import a population for it first.', 'warn');
      } else {
        toast('Could not open a deal: ' + e.message, 'bad');
      }
    }
  },

  /* Deal */
  async downloadBrief() {
    if (needsWritableTwin('read a deal')) return;
    const deal = firstDeal();
    if (!deal) return;
    const id = deal.id || deal._id;
    try {
      const brief = await call('GET', '/api/deals/' + id + '/brief');
      download('deal-brief-' + String(id).slice(0, 8) + '.json', brief);
    } catch (e) {
      // A new deal has no brief yet, and that is the model rather than a fault:
      // the brief is the milestone every party has acknowledged under final
      // wording, so it only exists once the chain reaches one.
      if (e.status === 404) {
        toast('No Deal Brief yet: ' + e.message + '.\n'
          + 'The brief is a milestone every party has acknowledged, not a document generated '
          + 'on request — advance the deal and it appears.', 'warn');
      } else {
        toast('Could not fetch the brief: ' + e.message, 'bad');
      }
    }
  },

  async redline() {
    if (needsWritableTwin('record an annotation')) return;
    const deal = firstDeal();
    if (!deal) return;
    const note = window.prompt('Annotate the current version — what needs changing?');
    if (!note) return;
    await respond(deal, 'annotate', note);
  },

  async countersign() {
    if (needsWritableTwin('acknowledge a version')) return;
    const deal = firstDeal();
    if (!deal) return;
    await respond(deal, 'acknowledge', '');
  },

  /* --- operator console -------------------------------------------------
   * Admin-only, and the API says so: every /api/admin route answers 401 to an
   * anonymous caller and 403 to a participant. These report that distinction
   * rather than collapsing both into "failed".
   */
  async decideApplication(id, verb) {
    if (needsWritableTwin('decide an application')) return false;
    if (!id) {
      toast('No application id to act on.', 'warn');
      return false;
    }
    try {
      await call('POST', '/api/admin/applications/' + encodeURIComponent(id) + '/' + verb, {});
      toast(verb === 'approve'
        ? 'Approved ' + String(id).slice(0, 8) + '. That profile is now visible to matching.'
        : 'Rejected ' + String(id).slice(0, 8) + '. It stays invisible to matching.');
      return true;
    } catch (e) {
      if (e.status === 401) {
        toast('Deciding an application needs a session, and this one is anonymous.', 'warn');
      } else if (e.status === 403) {
        toast('Signed in, but approvals belong to the market operator and this account is a participant.', 'warn');
      } else {
        toast('Could not ' + verb + ': ' + e.message, 'bad');
      }
      return false;
    }
  },

  /* Signing out has to reach the API: the session lives in an HttpOnly cookie,
   * so clearing local state would leave the caller still authenticated and the
   * next reload would silently sign them back in. */
  async signOut() {
    if (!live()) {
      toast('Nothing to sign out of — this walkthrough is running on scripted data.', 'warn');
      return false;
    }
    try {
      await call('POST', '/api/auth/logout');
    } catch (e) {
      /* An expired or already-deleted session is the state we wanted anyway. */
    }
    toast('Signed out. Reloading as a visitor…');
    setTimeout(() => location.reload(), 700);
    return true;
  },
};

async function respond(deal, type, note) {
  const id = deal.id || deal._id;
  const versions = deal.versions || deal.story_versions || [];
  const latest = versions.length ? versions[versions.length - 1] : null;
  const hash = (latest && (latest.content_hash || latest.hash)) || '';
  if (!hash) {
    toast('This deal has no published version to respond to yet.', 'warn');
    return;
  }
  try {
    await call('POST', '/api/deals/' + id + '/respond', { type, content_hash: hash, note });
    toast(type === 'acknowledge'
      ? 'Acknowledged version ' + hash.slice(0, 8) + '. The deal advances once every party has.'
      : 'Annotation recorded on version ' + hash.slice(0, 8) + '.');
  } catch (e) {
    toast('Could not ' + type + ': ' + e.message, 'bad');
  }
}

window.TwinActions = TwinActions;
})();
