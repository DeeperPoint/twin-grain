/* Who is looking, and what that entitles them to see.
 *
 * The backend already decides this correctly and is not changed by anything
 * here. Measured against a running twin:
 *
 *                            anon   participant   admin
 *   /api/activity/public      200       200        200
 *   /api/showcase/runs        200       200        200
 *   /api/activity             401       200        200
 *   /api/deals                401       200        200
 *   /api/admin/*              401       403        200
 *
 * This module is the *front end's* reading of the same three tiers, so the UI
 * stops showing a panel it has no business showing and stops firing a request
 * it knows will be refused. Where it is stricter than the API, that is
 * deliberate and marked: the market-wide activity feed and the precompute run
 * history are readable by any signed-in participant (and `runs` by anyone at
 * all), but they are the market operator's telemetry, not a participant's
 * business, so the console is where they live.
 *
 * Nothing here is a security boundary. The boundary is the API's. This only
 * decides what is worth putting on screen.
 */
(function () {

/* --- the three tiers ---------------------------------------------------- */

const ANONYMOUS = 'anonymous';
const PARTICIPANT = 'participant';
const ADMIN = 'admin';

/* Capabilities, grouped by the tier that unlocks them. A capability is a thing
 * a screen or a tab needs, not an endpoint — several of these are satisfied by
 * the public showcase cache and need no session at all. */
const GRANTS = {
  [ANONYMOUS]: [
    'market.view',       // the market summary and its topology
    'participants.view', // the showcase persona list
    'matches.view',      // cached match sets, their breakdowns and attestation
  ],
  [PARTICIPANT]: [
    'deal.view',         // /api/deals — 401 for anonymous
    'deal.act',          // consent, annotate, acknowledge
    'activity.own',      // this profile's own trail: owner or admin only
    'search.live',       // /api/search reads live vectors, not the cache
    'profile.export',
  ],
  [ADMIN]: [
    'ops.console',       // the operator console exists at all
    'ops.runs',          // precompute history    (API: public;      ours: admin)
    'ops.feed',          // market-wide activity  (API: any session; ours: admin)
    'ops.approvals',     // the application queue that gates visibility
    'ops.users',         // accounts and their roles
    'ops.precompute',    // POST /api/admin/showcase/run
  ],
};

/* Every capability above is checked somewhere. Declaring one that nothing reads
 * claims the UI gates more finely than it does, so the list is kept to what is
 * actually enforced: the console's four tabs and its one write action carry
 * their own, which is what would let a role between participant and operator
 * exist without touching anything else. */

/* Tiers are cumulative: an admin can do everything a participant can. */
const CHAIN = {
  [ANONYMOUS]: [ANONYMOUS],
  [PARTICIPANT]: [ANONYMOUS, PARTICIPANT],
  [ADMIN]: [ANONYMOUS, PARTICIPANT, ADMIN],
};

function grantsFor(tier) {
  return (CHAIN[tier] || CHAIN[ANONYMOUS]).reduce((acc, t) => acc.concat(GRANTS[t]), []);
}

/* --- reading the session ------------------------------------------------ */

/* The twin stores whatever /api/auth/me returned, or null. Older builds
 * collapsed it to an email string before the role could be read, which is why
 * nothing in the UI could gate on one; a string is still accepted here so a
 * stale snapshot renders as a participant rather than throwing. */
function raw() {
  const meta = window.TWIN_META || {};
  const s = meta.session;
  if (!s) return null;
  if (typeof s === 'string') return { email: s, role: 'user' };
  return s;
}

function tierOf(s) {
  if (s) {
    if (s.role === 'admin' || s.is_admin === true) return ADMIN;
    return PARTICIPANT;
  }
  /* With no twin reachable the app is the scripted walkthrough, whose whole
   * premise is that you are the participant it follows. There is no session to
   * read and no API to refuse anything, so treating that viewer as anonymous
   * would hide the story from itself. Never ADMIN: the console shows real
   * operational state, and there is none to show. */
  if (!(window.TWIN_META && window.TWIN_META.live)) return PARTICIPANT;
  return ANONYMOUS;
}

/* --- what the rest of the app calls ------------------------------------- */

const TwinSession = {
  ANONYMOUS, PARTICIPANT, ADMIN,

  session: raw,
  tier() { return tierOf(raw()); },

  is(tier) { return tierOf(raw()) === tier; },
  isAnonymous() { return tierOf(raw()) === ANONYMOUS; },
  isParticipant() { return tierOf(raw()) === PARTICIPANT; },
  isAdmin() { return tierOf(raw()) === ADMIN; },

  /* The one call the screens make. */
  can(capability) {
    return grantsFor(tierOf(raw())).indexOf(capability) !== -1;
  },

  /* Owning a profile is narrower than being a participant: a signed-in shop may
   * read its own trail and not another shop's. The API enforces this (403 "Not
   * your profile"); this keeps the UI from offering the tab in the first place. */
  ownsProfile(profile) {
    const s = raw();
    if (!s) return false;
    if (tierOf(s) === ADMIN) return true;
    if (!profile) return false;
    const mine = String(s.user_id || s.id || s._id || '');
    const theirs = String(profile.user_id || (profile.persona && profile.persona.user_id) || '');
    return !!mine && mine === theirs;
  },

  /* What to put beside the avatar. Never invents a person: an anonymous
   * visitor is called one. */
  identity() {
    const s = raw();
    const market = (window.TWIN_META && window.TWIN_META.market) || 'twin';
    if (!s) {
      return {
        tier: ANONYMOUS,
        name: 'Anonymous visitor',
        initials: '··',
        role: 'Public showcase · ' + market,
        badge: null,
      };
    }
    const tier = tierOf(s);
    const email = s.email || 'signed in';
    const local = String(email).split('@')[0].replace(/[^a-zA-Z0-9]+/g, ' ').trim();
    return {
      tier,
      name: email,
      initials: (local.slice(0, 2) || '··').toUpperCase(),
      role: tier === ADMIN
        ? 'Market operator · ' + market
        : (s.participant_type ? s.participant_type.replace(/_/g, ' ') : 'Participant') + ' · ' + market,
      badge: tier === ADMIN ? 'admin' : null,
    };
  },
};

window.TwinSession = TwinSession;
})();
