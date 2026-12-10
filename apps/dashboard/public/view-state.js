/* Request/display identity only. This module never assigns market timestamps
 * or certifies source freshness; those remain properties of the observations. */
function normalizeView(input) {
  const mode = String(input?.mode ?? '').trim().toLowerCase();
  const normalizedMode = mode === 'synthetic' ? 'demo' : mode;
  const date = typeof input?.date === 'string' ? input.date.trim() : '';
  const rawCutoff = input?.cutoff;
  const cutoff = typeof rawCutoff === 'number' || typeof rawCutoff === 'string' && rawCutoff.trim() !== ''
    ? Number(rawCutoff) : NaN;
  const validCutoff = Number.isInteger(cutoff) && cutoff >= 0 && cutoff < 1440;
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
  const validDate = Number.isFinite(parsedDate) && new Date(parsedDate).toISOString().slice(0, 10) === date;
  return {
    mode: normalizedMode,
    date: normalizedMode === 'replay' ? date : null,
    cutoff: normalizedMode === 'online' ? null : validCutoff ? cutoff : null,
    valid: normalizedMode === 'online' || normalizedMode === 'demo' && validCutoff || normalizedMode === 'replay' && validDate && validCutoff,
  };
}

/** Stable identity of a requested/displayed view, not of its market contents.
 * Online ignores date/cutoff; demo ignores date; replay retains both.
 * `synthetic` is the snapshot alias for the UI's `demo` mode. */
export function viewKey(input = {}) {
  const view = normalizeView(input);
  return JSON.stringify([view.mode, view.date, view.cutoff]);
}

function describe(view) {
  if (!view.valid) return 'unavailable view identity';
  if (view.mode === 'online') return 'Connected feeds';
  const time = `${String(Math.floor(view.cutoff / 60)).padStart(2, '0')}:${String(view.cutoff % 60).padStart(2, '0')} ET`;
  return view.mode === 'demo' ? `Synthetic demo (selected cutoff ${time})` : `Archive replay ${view.date} (selected cutoff ${time})`;
}

/** `requested` and `lastSuccessful` are {mode,date,cutoff} metadata objects.
 * Consumers retain the previous DOM when `retained`, and suppress current
 * signal/alert claims while `held`. Ready means a matching response loaded;
 * it does not override the source's delay, staleness or eligibility checks. */
export function buildViewStatus({ requested, lastSuccessful = null, phase = 'loading', error = null } = {}) {
  const request = normalizeView(requested), loaded = normalizeView(lastSuccessful);
  const hasPrevious = !!lastSuccessful && loaded.valid;
  const sameView = request.valid && hasPrevious && viewKey(requested) === viewKey(lastSuccessful);
  const ready = phase === 'ready' && sameView;
  const retained = hasPrevious && !ready;
  const held = !ready;
  const message = typeof error === 'string' ? error.trim() : error instanceof Error ? error.message.trim() : '';
  const failure = phase === 'error' && message ? ` Request failed: ${message.slice(0, 400)}` : '';
  let label, detail;
  if (ready) {
    label = 'View loaded';
    detail = `${describe(loaded)}. Original source timestamps and delay labels still determine observation freshness.`;
  } else if (hasPrevious && !sameView) {
    label = 'Previous view retained';
    detail = `Requested: ${describe(request)}; displayed: ${describe(loaded)}. ${phase === 'loading' ? 'The requested view is loading.' : 'The requested view has not loaded.'} Values belong to the previous view; current signals and alerts are held.${failure}`;
  } else if (hasPrevious) {
    label = phase === 'loading' ? 'Refreshing · values retained' : phase === 'error' ? 'Refresh failed · values retained' : 'View status unavailable';
    detail = `${describe(loaded)}. Last successful observations remain displayed with their original source timestamps; current signals and alerts are held.${failure}`;
  } else {
    label = phase === 'loading' && request.valid ? 'Loading view' : 'View unavailable';
    detail = `Requested: ${describe(request)}. No successfully loaded observations are available for display; signals and alerts are held.${failure}`;
  }
  return { retained, sameView, held, label, detail };
}
