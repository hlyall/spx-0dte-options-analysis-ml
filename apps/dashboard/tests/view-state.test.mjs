import test from 'node:test';
import assert from 'node:assert/strict';
import { viewKey, buildViewStatus } from '../public/view-state.js';

const connected = { mode: 'online', date: '2026-10-01', cutoff: 719 };
const demo = { mode: 'demo', date: '2026-10-01', cutoff: 719 };
const replay = { mode: 'replay', date: '2026-10-01', cutoff: 719 };

test('online identity ignores controls that do not select connected observations', () => {
  assert.equal(viewKey(connected), viewKey({ mode: ' ONLINE ', date: '2026-10-02', cutoff: 800 }));
  assert.notEqual(viewKey(connected), viewKey(demo));
});

test('synthetic identity ignores its fixed date but retains the selected cutoff', () => {
  assert.equal(viewKey(demo), viewKey({ mode: 'synthetic', date: '2099-01-01', cutoff: '719' }));
  assert.notEqual(viewKey(demo), viewKey({ ...demo, cutoff: 720 }));
});

test('replay identity changes when either the session or knowable cutoff changes', () => {
  assert.equal(viewKey(replay), viewKey({ ...replay, date: ' 2026-10-01 ', cutoff: '719' }));
  assert.notEqual(viewKey(replay), viewKey({ ...replay, date: '2026-10-02' }));
  assert.notEqual(viewKey(replay), viewKey({ ...replay, cutoff: 720 }));
  assert.notEqual(viewKey(replay), viewKey(demo));
});

test('pending and failed same-view refreshes retain values while withholding current signals', () => {
  const saved = structuredClone(connected);
  for (const phase of ['loading', 'error']) {
    const status = buildViewStatus({ requested: connected, lastSuccessful: connected, phase, error: 'Provider unavailable' });
    assert.equal(status.sameView, true);
    assert.equal(status.retained, true);
    assert.equal(status.held, true);
    assert.match(status.detail, /original source timestamps/);
    assert.match(status.detail, /signals and alerts are held/);
    assert.equal('asOf' in status, false);
    assert.equal('fetchedAt' in status, false);
  }
  assert.deepEqual(connected, saved, 'request metadata and observation clocks cannot be mutated');
});

test('a failed mode change explicitly identifies requested and displayed data', () => {
  const status = buildViewStatus({ requested: connected, lastSuccessful: demo, phase: 'error', error: new Error('Connection lost') });
  assert.equal(status.label, 'Previous view retained');
  assert.equal(status.sameView, false);
  assert.equal(status.retained, true);
  assert.equal(status.held, true);
  assert.match(status.detail, /Requested: Connected feeds; displayed: Synthetic demo \(selected cutoff 11:59 ET\)/);
  assert.match(status.detail, /Connection lost/);
});

test('unloaded replay dates and cutoffs cannot inherit a ready status', () => {
  for (const requested of [{ ...replay, date: '2026-10-02' }, { ...replay, cutoff: 720 }]) {
    const status = buildViewStatus({ requested, lastSuccessful: replay, phase: 'ready' });
    assert.equal(status.sameView, false);
    assert.equal(status.held, true);
    assert.equal(status.retained, true);
    assert.equal(status.label, 'Previous view retained');
    assert.match(status.detail, /Requested: Archive replay/);
    assert.match(status.detail, /displayed: Archive replay 2026-10-01 \(selected cutoff 11:59 ET\)/);
  }
});

test('only a matching successful response clears the request hold without claiming live data', () => {
  for (const requested of [connected, demo, replay]) {
    const status = buildViewStatus({ requested, lastSuccessful: { ...requested }, phase: 'ready' });
    assert.equal(status.sameView, true);
    assert.equal(status.retained, false);
    assert.equal(status.held, false);
    assert.equal(status.label, 'View loaded');
    assert.match(status.detail, /Original source timestamps and delay labels/);
    assert.doesNotMatch(status.label, /live|fresh/i);
  }
});

test('missing or malformed identities fail closed instead of asserting ready observations', () => {
  for (const requested of [undefined, {}, { mode: 'unknown' }, { ...replay, date: '2026-02-30' }, { ...demo, cutoff: '' }, { ...demo, cutoff: null }, { ...demo, cutoff: 719.5 }, { ...demo, cutoff: 1440 }]) {
    for (const lastSuccessful of [null, requested]) {
      const status = buildViewStatus({ requested, lastSuccessful, phase: 'ready' });
      assert.equal(status.held, true);
      assert.equal(status.sameView, false);
      assert.equal(status.retained, false);
    }
  }
  assert.equal(buildViewStatus({ requested: connected, phase: 'ready' }).held, true);
});
