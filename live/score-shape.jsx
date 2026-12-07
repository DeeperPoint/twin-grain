/* How to read a match's score breakdown, in whichever shape the market's
 * contract reports it.
 *
 * Two shapes exist. A contract that declares no per-field slots yields one
 * aggregate `field_overlap` with its own weight. A contract that declares them
 * — the machining market declares sixteen — yields a weight and a score per
 * slot, and no `field_overlap` at all. Reading only the first shape against the
 * second reports a declared-field contribution of zero on a market where the
 * declared fields are what separate the top match from the fifth, so every
 * screen that renders a breakdown goes through here.
 *
 * Shared by the demo screens and the operator console, which load different
 * script sets.
 */
(function () {
  const titleCase = (s) => String(s || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const bd = (record) => (record && (record.score_breakdown || record.breakdown)) || {};

  /* Per-field slots, dropping any the contract weights at zero. */
  function slotEntries(b) {
    return Object.entries((b && b.slots) || {})
      .map(([name, v]) => ({
        label: titleCase(String(name).replace(/_fit$/, '')),
        weight: Number((v && v.weight) || 0),
        score: Number((v && v.score) || 0),
      }))
      .filter((e) => e.weight > 0);
  }

  const totalWeight = (entries) => entries.reduce((a, e) => a + e.weight, 0);
  const earned = (entries) => entries.reduce((a, e) => a + e.score * e.weight, 0);

  /* Slot weights are fractions of the whole score alongside vector_weight, so
   * they are rescaled onto the 100 points the signal bars are drawn against. */
  function signals(b, keep) {
    const entries = slotEntries(b);
    if (!entries.length) return overlapSignals(b);

    const vw = b.vector_weight !== undefined ? Number(b.vector_weight) : 0.7;
    const sorted = entries.slice().sort((a, c) => (c.weight - a.weight) || (c.score - a.score));
    const total = vw + totalWeight(entries);
    const scale = total > 0 ? 100 / total : 0;
    const pts = (x) => Math.round(x * scale);

    const vector = pts((b.vector || 0) * vw);
    const rows = [{ label: 'Semantic fit', weight: pts(vw), scoreFull: vector, scoreBase: vector }];

    sorted.slice(0, keep).forEach((e) => {
      rows.push({
        label: e.label,
        weight: pts(e.weight),
        scoreFull: pts(e.score * e.weight),
        scoreBase: 0,
      });
    });

    const rest = sorted.slice(keep);
    if (rest.length) {
      rows.push({
        label: 'Other declared fields (' + rest.length + ')',
        weight: pts(totalWeight(rest)),
        scoreFull: pts(earned(rest)),
        scoreBase: 0,
      });
    }
    return rows;
  }

  function overlapSignals(b) {
    const vectorWeight = Math.round((b.vector_weight !== undefined ? b.vector_weight : 0.7) * 100);
    const overlapWeight = Math.round((b.field_overlap_weight !== undefined ? b.field_overlap_weight : 0.3) * 100);
    const vector = Math.round((b.vector || 0) * vectorWeight);
    const overlap = Math.round((b.field_overlap || 0) * overlapWeight);
    return [
      { label: 'Semantic fit', weight: vectorWeight, scoreFull: vector, scoreBase: vector },
      { label: 'Declared field overlap', weight: overlapWeight, scoreFull: overlap, scoreBase: 0 },
    ];
  }

  /* The sentence that accounts for a score, naming whichever halves the
   * breakdown reports rather than asserting a split the contract may not use. */
  function sentence(b) {
    const vw = b.vector_weight !== undefined ? Number(b.vector_weight) : 0.7;
    const head = 'Semantic similarity between the two published descriptions contributed '
      + (b.vector !== undefined ? Number(b.vector).toFixed(3) : '—')
      + ' at a weight of ' + Math.round(vw * 100) + '%';

    const entries = slotEntries(b);
    if (!entries.length) {
      return head + ', and overlap between declared fields contributed '
        + (b.field_overlap !== undefined ? Number(b.field_overlap).toFixed(3) : '—') + ' at '
        + Math.round((b.field_overlap_weight !== undefined ? b.field_overlap_weight : 0.3) * 100) + '%.';
    }

    const scoring = entries.filter((e) => e.score > 0)
      .sort((a, c) => c.score * c.weight - a.score * a.weight);
    const named = scoring.slice(0, 3).map((e) => e.label.toLowerCase());

    return head + '. The remaining ' + Math.round(totalWeight(entries) * 100)
      + '% is scored field by field across ' + entries.length + ' declared attributes, of which '
      + scoring.length + ' scored above zero here and together earned ' + earned(entries).toFixed(3)
      + (named.length ? ' — most of it from ' + named.join(', ') + '.' : '.');
  }

  /* What this profile's unpublished fields cost it.
   *
   * The honest answer depends on what the rest of the structured half earned.
   * Where it earned nothing the ranking really does rest on text alone; where it
   * earned most of the score, saying so would be false, and the unpublished
   * fields are simply slots left on the table. */
  function gapSentence(b, unpublished) {
    const entries = slotEntries(b);
    const got = earned(entries);
    const missing = (unpublished || []).filter(Boolean);

    if (!missing.length) {
      return 'Every field this participant type declares is published on this profile, so both '
        + 'halves of the score are active.';
    }

    const names = missing.join(', ');
    if (!entries.length || got <= 0) {
      return 'This profile has not published ' + names + '. Until those are declared the structured '
        + 'half of the score has nothing to work with, and the ranking rests on text similarity alone.';
    }

    /* A slot scoring zero and a field being unpublished are different things, and
     * conflating them produced a false claim: that publishing the missing field
     * would lift the zero slots. It would not. A contract scores the slots it
     * declares, an unpublished field may not be one of them, and a slot reaches
     * zero when the two sides declared values that do not overlap. */
    const zero = entries.filter((e) => e.score === 0).length;
    return 'This profile has not published ' + names + '. The structured half still earned '
      + got.toFixed(3) + ' across ' + entries.length + ' scored attributes'
      + (zero ? ', ' + zero + ' of which scored zero here because the two sides declared '
        + 'values that do not overlap' : '')
      + '.';
  }

  /* The compute trace's structured-half row. Null when neither shape is present. */
  function trace(b) {
    const entries = slotEntries(b);
    if (entries.length) {
      return {
        label: 'declared fields · weight',
        value: earned(entries).toFixed(3) + ' / ' + totalWeight(entries).toFixed(3)
          + ' · ' + Math.round(totalWeight(entries) * 100) + '%',
        detail: entries.filter((e) => e.score > 0).length + ' of ' + entries.length + ' slots scored',
      };
    }
    if (b.field_overlap === undefined) return null;
    return {
      label: 'field overlap · weight',
      value: Number(b.field_overlap || 0).toFixed(3) + ' · '
        + Math.round((b.field_overlap_weight || 0) * 100) + '%',
      detail: null,
    };
  }

  /* One table cell: the weighted contribution the declared fields earned. */
  function cell(record) {
    const b = bd(record);
    const entries = slotEntries(b);
    if (entries.length) return earned(entries).toFixed(3);
    if (b.field_overlap !== undefined) return Number(b.field_overlap).toFixed(3);
    return '—';
  }

  window.ScoreShape = { breakdownOf: bd, slotEntries, signals, sentence, gapSentence, trace, cell };
})();
