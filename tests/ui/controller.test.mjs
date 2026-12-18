import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { createController } from '../../src/panel/controller.js';
import { MANUAL } from '../../src/panel/viewModel.js';

const fixture = JSON.parse(fs.readFileSync(new URL('../../beyond/fixtures/impact.json', import.meta.url), 'utf8'));
const choices = { fields: [{ id: 'versions', label: 'Affects versions' }], projects: [{ key: 'BDS', label: 'BDS' }] };
const failure = (code, extra) => Object.assign(new Error('private server text'), { code, ...extra });
const copy = value => structuredClone(value);

// Builds a controller with recorded calls and replaceable responses.
function setup({ discover = async () => copy(choices), load = async () => copy(fixture) } = {}) {
  const api = { discover, load };
  const calls = { discover: [], load: [] };
  const timers = [];
  const controller = createController({
    issueKey: 'BDE-1',
    discoverConfig: (...args) => { calls.discover.push(args); return api.discover(...args); },
    loadImpact: (...args) => { calls.load.push(args); return api.load(...args); },
    schedule: (callback, milliseconds) => {
      const timer = { callback, milliseconds, isCancelled: false };
      timers.push(timer);
      return () => { timer.isCancelled = true; };
    }
  });
  const seen = [];
  const disconnect = controller.connect(state => seen.push(state));
  return { api, calls, controller, disconnect, seen, timers, state: controller.getState };
}

async function ready(options) {
  const panel = setup(options);
  await panel.controller.findSettings();
  await panel.controller.submitSettings();
  return panel;
}

// A promise that the test settles by hand, to control response order.
function deferred() {
  const result = {};
  result.promise = new Promise((resolve, reject) => Object.assign(result, { resolve, reject }));
  return result;
}

test('opening the panel reads nothing, and the first action only finds settings', async () => {
  const panel = setup();
  assert.deepEqual(panel.calls, { discover: [], load: [] });
  await panel.controller.findSettings();
  assert.equal(panel.state().screen, 'settings');
  assert.deepEqual(panel.calls, { discover: [['BDE-1']], load: [] });
  await panel.controller.submitSettings();
  assert.deepEqual(panel.calls.load, [['BDE-1', { affectedFieldId: 'versions', supportProjectKey: 'BDS' }, 0]]);
  assert.equal(panel.state().screen, 'results');
});

test('two candidate fields block the check until one is chosen', async () => {
  const fields = [{ id: 'customfield_1', label: 'Affected' }, { id: 'customfield_2', label: 'Affected' }];
  const panel = setup({ discover: async () => ({ ...choices, fields }) });
  await panel.controller.findSettings();
  await panel.controller.submitSettings();
  assert.ok(panel.state().settings.errors.field);
  assert.equal(panel.calls.load.length, 0);
  panel.controller.editSettings('field', { choice: 'customfield_2' });
  await panel.controller.submitSettings();
  assert.equal(panel.calls.load[0][1].affectedFieldId, 'customfield_2');
});

test('manual entry works when discovery fails or returns nothing usable', async () => {
  for (const discover of [async () => { throw failure('NETWORK'); }, async () => null, async () => ({ fields: [], projects: [] })]) {
    const panel = setup({ discover });
    await panel.controller.findSettings();
    assert.equal(panel.state().screen, 'settings');
    assert.equal(panel.state().settings.field.choice, MANUAL);
    panel.controller.editSettings('field', { manual: 'customfield_5' });
    panel.controller.editSettings('project', { manual: 'bds' });
    await panel.controller.submitSettings();
    assert.deepEqual(panel.calls.load[0][1], { affectedFieldId: 'customfield_5', supportProjectKey: 'BDS' });
    assert.equal(panel.state().error, null);
  }
});

test('repeated clicks start one request', async () => {
  const pending = deferred();
  const panel = await ready();
  panel.api.load = () => pending.promise;
  const first = panel.controller.refresh();
  panel.controller.refresh();
  panel.controller.findSettings();
  panel.controller.submitSettings();
  assert.equal(panel.calls.load.length, 2);
  assert.equal(panel.calls.discover.length, 1);
  pending.reject(failure('NETWORK'));
  await first;
  // The blocked clicks must not replace what "Try again" repeats.
  panel.api.load = async () => copy(fixture);
  await panel.controller.retry();
  assert.equal(panel.calls.load.length, 3);
  assert.equal(panel.state().result.rows.length, 3);
});

test('old rows are cleared while loading and after every failure', async () => {
  for (const code of ['DENIED', 'NETWORK', 'BAD_DATA', 'RATE_LIMIT', 'SETUP']) {
    const pending = deferred();
    const panel = await ready({ load: async () => copy(fixture) });
    panel.api.load = () => pending.promise;
    const refresh = panel.controller.refresh();
    assert.equal(panel.state().busy, 'requests');
    assert.equal(panel.state().result, null);
    pending.reject(failure(code));
    await refresh;
    assert.equal(panel.state().result, null);
    assert.equal(panel.state().busy, null);
    assert.equal(panel.state().error.code, code);
    assert.equal(panel.state().screen, code === 'SETUP' ? 'settings' : 'results');
    assert.doesNotMatch(JSON.stringify(panel.state()), /private server text/);
  }
});

test('a response that arrives after the panel closes is ignored', async () => {
  const pending = deferred();
  const panel = await ready();
  panel.api.load = () => pending.promise;
  const refresh = panel.controller.refresh();
  panel.disconnect();
  const updates = panel.seen.length;
  pending.resolve(copy(fixture));
  await refresh;
  assert.equal(panel.seen.length, updates);
  assert.equal(panel.state().result, null);
});

test('a late response cannot replace a newer one', async () => {
  const slow = deferred();
  const panel = await ready();
  panel.api.load = () => slow.promise;
  const old = panel.controller.refresh();
  // Reconnecting, as React StrictMode does, abandons the old request.
  panel.disconnect();
  panel.controller.connect(() => {});
  panel.api.load = async () => ({ ...copy(fixture), engineeringStatus: 'Newer' });
  await panel.controller.refresh();
  slow.resolve({ ...copy(fixture), engineeringStatus: 'Older' });
  await old;
  assert.equal(panel.state().result.engineeringStatus, 'Newer');
});

test('a page for another issue is refused', async () => {
  const panel = await ready({ load: async () => ({ ...copy(fixture), issueKey: 'BDE-2' }) });
  assert.equal(panel.state().error.code, 'BAD_DATA');
  assert.equal(panel.state().result, null);
});

test('an inconsistent page shows an error instead of a false total', async () => {
  const panel = await ready({ load: async () => ({ ...copy(fixture), rows: [], visibleCount: 11, hasMore: false }) });
  assert.equal(panel.state().error.code, 'BAD_DATA');
  assert.equal(panel.state().result, null);
});

test('a rate limit blocks every read for the requested time, then waits for a click', async () => {
  const panel = await ready({ load: async () => { throw failure('RATE_LIMIT', { retryAfterSeconds: 30 }); } });
  assert.equal(panel.timers[0].milliseconds, 30000);
  await panel.controller.retry();
  await panel.controller.findSettings();
  await panel.controller.submitSettings();
  assert.equal(panel.calls.load.length, 1);
  assert.equal(panel.calls.discover.length, 1);
  panel.api.load = async () => copy(fixture);
  panel.timers[0].callback();
  assert.equal(panel.calls.load.length, 1); // No automatic retry.
  await panel.controller.retry();
  assert.equal(panel.state().result.rows.length, 3);
});

test('a rate limit without a delay allows a manual retry, and closing cancels the timer', async () => {
  const panel = await ready({ load: async () => { throw failure('RATE_LIMIT'); } });
  assert.equal(panel.timers.length, 0);
  assert.equal(panel.state().isWaiting, false);
  panel.api.load = async () => { throw failure('RATE_LIMIT', { retryAfterSeconds: 10 ** 9 }); };
  await panel.controller.retry();
  assert.ok(panel.timers[0].milliseconds < 2 ** 31);
  panel.disconnect();
  assert.equal(panel.timers[0].isCancelled, true);
});

test('paging requests the right page, and refresh stays on it', async () => {
  const load = async (issueKey, config, page) => ({
    ...copy(fixture), page, visibleCount: 11, hasMore: page === 0,
    rows: Array.from({ length: page ? 1 : 10 }, (_, index) => ({ ...fixture.rows[0], ticketKey: 'BDS-' + (page * 10 + index + 1) }))
  });
  const panel = await ready({ load });
  assert.equal(panel.state().result.rows.length, 10);
  await panel.controller.loadPage(1);
  await panel.controller.refresh();
  assert.deepEqual(panel.calls.load.map(call => call[2]), [0, 1, 1]);
  assert.equal(panel.state().result.page, 1);
});

test('a refresh shows new evidence without keeping the old verdict', async () => {
  const panel = await ready();
  for (const [verdict, version] of [['RECURRENCE', '5.0'], ['CONFIRMED', '5.0']]) {
    const next = copy(fixture);
    Object.assign(next.rows[1], { verdict, installedVersion: version });
    panel.api.load = async () => next;
    await panel.controller.refresh();
    assert.equal(panel.state().result.rows[1].verdict, verdict);
    assert.equal(panel.state().result.engineeringStatus, 'Done');
  }
});

test('drafts belong to one request and survive an unchanged refresh', async () => {
  const panel = await ready();
  panel.controller.openDraft('BDS-1');
  panel.controller.openDraft('BDS-3');
  panel.controller.editDraft('BDS-1', 'My edit');
  assert.doesNotMatch(panel.state().drafts['BDS-3'].text, /Acme|Orbit|My edit/);
  await panel.controller.refresh();
  assert.equal(panel.state().drafts['BDS-1'].text, 'My edit');
  panel.controller.discardDraft('BDS-1');
  assert.deepEqual(Object.keys(panel.state().drafts), ['BDS-3']);
});

test('changed evidence rewrites a draft and says so', async () => {
  const panel = await ready();
  panel.controller.openDraft('BDS-3');
  panel.controller.editDraft('BDS-3', 'Old edit');
  const next = copy(fixture);
  Object.assign(next.rows[1], { verdict: 'CONFIRMED', installedVersion: '5.0' });
  panel.api.load = async () => next;
  await panel.controller.refresh();
  assert.equal(panel.state().drafts['BDS-3'].wasReset, true);
  assert.match(panel.state().drafts['BDS-3'].text, /Thank you for confirming/);
});

test('drafts are dropped when access is lost or settings change', async () => {
  const unavailable = await ready();
  unavailable.controller.openDraft('BDS-1');
  const next = copy(fixture);
  next.rows[0] = { ticketKey: 'BDS-1', customer: null, installedVersion: null, supportStatus: null, verdict: 'UNAVAILABLE' };
  unavailable.api.load = async () => next;
  await unavailable.controller.refresh();
  assert.deepEqual(unavailable.state().drafts, {});
  unavailable.controller.openDraft('BDS-1');
  assert.deepEqual(unavailable.state().drafts, {});

  for (const action of ['refresh', 'findSettings']) {
    const denied = await ready();
    denied.controller.openDraft('BDS-1');
    denied.api.load = denied.api.discover = async () => { throw failure('DENIED'); };
    await denied.controller[action]();
    assert.deepEqual(denied.state().drafts, {});
  }

  const changed = await ready();
  changed.controller.openDraft('BDS-1');
  changed.controller.editSettings('project', { choice: MANUAL, manual: 'OTHER' });
  await changed.controller.submitSettings();
  assert.deepEqual(changed.state().drafts, {});
});

test('changing settings keeps the current values selected', async () => {
  const panel = await ready();
  panel.api.discover = async () => ({ fields: [...choices.fields, { id: 'customfield_8', label: 'Other' }], projects: [] });
  await panel.controller.findSettings();
  assert.equal(panel.state().settings.field.choice, 'versions');
  assert.deepEqual(panel.state().settings.project, { choice: MANUAL, manual: 'BDS' });
});
