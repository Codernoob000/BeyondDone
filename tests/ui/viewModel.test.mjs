import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { createDraft } from '../../src/panel/drafts.js';
import {
  MANUAL, cleanChoices, describeError, describeVerdict, initialChoice, isValidResult, pagination,
  resultView, rowView, selectOptions, summarize, validateSettings
} from '../../src/panel/viewModel.js';

const fixture = JSON.parse(fs.readFileSync(new URL('../../beyond/fixtures/impact.json', import.meta.url), 'utf8'));
const row = (verdict, extra = {}) => ({
  ticketKey: 'SUP-1', customer: 'Example Ltd', installedVersion: '5.0',
  supportStatus: 'Open', verdict, evidence: 'Evidence.', nextAction: 'Act.', ...extra
});
const page = (rows, extra = {}) => ({ ...fixture, rows, visibleCount: rows.length, ...extra });

test('all seven verdicts use the contract labels', () => {
  const expected = {
    AWAITING: 'Awaiting confirmation',
    AFFECTED: 'Still affected',
    NEEDS_INFO: 'Information required',
    CONFIRMED: 'Customer confirmed',
    RECURRENCE: 'Investigate recurrence',
    REVIEW: 'Review customer evidence',
    UNAVAILABLE: 'Request unavailable'
  };
  for (const [verdict, label] of Object.entries(expected)) assert.equal(describeVerdict(verdict).label, label);
});

test('only CONFIRMED looks like a success', () => {
  for (const verdict of ['AWAITING', 'AFFECTED', 'NEEDS_INFO', 'RECURRENCE', 'REVIEW', 'UNAVAILABLE', 'NEW_VALUE', 'toString', undefined]) {
    assert.notEqual(describeVerdict(verdict).appearance, 'success');
    assert.notEqual(describeVerdict(verdict).label, 'Customer confirmed');
  }
});

test('the shared sample shows three different decisions', () => {
  assert.ok(isValidResult(fixture, 'BDE-1', 0));
  const view = resultView(fixture);
  assert.deepEqual(view.rows.map(item => item.label), ['Awaiting confirmation', 'Still affected', 'Information required']);
  assert.equal(view.affectedVersions, '4.0, 4.1, 4.2');
  assert.equal(view.rows[2].installedVersion, 'Unknown');
  assert.equal(view.summary.headline, '3 of 3 checked requests need follow-up');
});

test('missing values are stated, not hidden', () => {
  const view = rowView(row('NEEDS_INFO', { customer: null, installedVersion: null, supportStatus: null }));
  assert.equal(view.customer, 'Unknown customer');
  assert.equal(view.installedVersion, 'Unknown');
  assert.equal(view.supportStatus, 'Unknown');
  const empty = resultView(page([], { engineeringStatus: null, affectedVersions: [], releasedFixes: [] }));
  assert.equal(empty.engineeringStatus, 'Unknown');
  assert.equal(empty.releasedFixes, 'None recorded');
  assert.equal(empty.isEmpty, true);
});

test('an unavailable row never exposes details passed by mistake', () => {
  const view = rowView(row('UNAVAILABLE', { customer: 'Secret Co', evidence: 'HTTP 403 Secret Co', nextAction: 'Call Secret Co' }));
  assert.doesNotMatch(JSON.stringify(view), /Secret|403|5\.0|Open/);
  assert.equal(view.canDraft, false);
});

test('only well-formed request keys become links', () => {
  assert.equal(rowView(row('REVIEW')).href, '/browse/SUP-1');
  assert.equal(rowView(row('REVIEW', { ticketKey: '../admin' })).href, null);
});

test('summary separates confirmed and unreadable requests', () => {
  const summary = summarize(page([row('CONFIRMED'), row('UNAVAILABLE'), row('AFFECTED')]));
  assert.equal(summary.headline, '1 of 2 checked requests needs follow-up');
  assert.deepEqual([summary.confirmed, summary.unavailable], [1, 1]);
  assert.equal(summarize(page([row('CONFIRMED')])).headline, 'No follow-up needed for the 1 request checked');
  assert.equal(summarize(page([row('UNAVAILABLE')])).headline, 'No requests could be checked');
  // An unfamiliar verdict still needs a person to look at it.
  assert.equal(summarize(page([row('NEW_VALUE')])).followUp, 1);
});

test('totals and paging stay truthful for 0, 1, 10 and 11 requests', () => {
  const rows = count => Array.from({ length: count }, (_, index) => row('AFFECTED', { ticketKey: 'SUP-' + (index + 1) }));
  for (const count of [0, 1, 10]) {
    const result = page(rows(count));
    assert.equal(pagination(result).isNeeded, false);
    assert.doesNotMatch(summarize(result).headline, /on this page/);
  }
  const first = page(rows(10), { visibleCount: 11, hasMore: true });
  assert.deepEqual(pagination(first), { isNeeded: true, range: 'Requests 1–10 of 11', previousPage: null, nextPage: 1 });
  assert.match(summarize(first).headline, /on this page/);
  const second = page(rows(1), { visibleCount: 11, page: 1 });
  assert.deepEqual(pagination(second), { isNeeded: true, range: 'Requests 11–11 of 11', previousPage: 0, nextPage: null });
});

test('a page emptied by removed links leads back to a page that exists', () => {
  const result = page([], { page: 3, visibleCount: 5 });
  assert.ok(isValidResult(result, 'BDE-1', 3));
  assert.equal(pagination(result).previousPage, 0);
  assert.equal(resultView(result).isEmpty, false);
});

test('malformed or mismatched pages are rejected', () => {
  for (const bad of [
    null, { ...fixture, issueKey: 'BDE-2' }, { ...fixture, page: 1 }, { ...fixture, rows: null },
    { ...fixture, visibleCount: 2 }, { ...fixture, visibleCount: '3' }, { ...fixture, releasedFixes: null },
    { ...fixture, hasMore: undefined }, { ...fixture, rows: [null] }
  ]) assert.equal(isValidResult(bad, 'BDE-1', 0), false);
});

test('errors use fixed wording and never repeat server text', () => {
  for (const code of ['SETUP', 'DENIED', 'RATE_LIMIT', 'NETWORK', 'BAD_DATA', 'toString', undefined]) {
    const view = describeError(Object.assign(new Error('token=abc secret'), { code }));
    assert.ok(view.title && view.message);
    assert.doesNotMatch(JSON.stringify(view), /secret|token/);
  }
  assert.equal(describeError(undefined).code, 'NETWORK');
  assert.match(describeError({ code: 'RATE_LIMIT', retryAfterSeconds: 1 }).message, /1 second /);
  assert.match(describeError({ code: 'RATE_LIMIT', retryAfterSeconds: 300 }).message, /5 minutes/);
  for (const seconds of [0, -5, NaN, '30', undefined]) {
    assert.equal(describeError({ code: 'RATE_LIMIT', retryAfterSeconds: seconds }).retryAfterSeconds, 0);
  }
});

test('one candidate is suggested, two require a choice and none opens manual entry', () => {
  const one = [{ value: 'versions', label: 'Affects versions' }];
  const two = [...one, { value: 'customfield_1', label: 'Affects versions' }];
  assert.equal(initialChoice(one).choice, 'versions');
  assert.equal(initialChoice(two).choice, null);
  assert.equal(initialChoice([]).choice, MANUAL);
  assert.deepEqual(initialChoice(two, 'customfield_9'), { choice: MANUAL, manual: 'customfield_9' });
  // Fields that share a name can still be told apart.
  assert.equal(new Set(selectOptions(two, 'Other').map(option => option.label)).size, 3);
});

test('settings are validated before any request', () => {
  const check = (field, project) => validateSettings({
    field: { choice: MANUAL, manual: field }, project: { choice: MANUAL, manual: project }
  });
  assert.deepEqual(check(' customfield_77 ', ' sup ').config, { affectedFieldId: 'customfield_77', supportProjectKey: 'SUP' });
  assert.ok(check('versions', 'SUP').config);
  for (const field of ['', 'status', 'customfield_', 'customfield_1,summary']) assert.ok(check(field, 'SUP').errors.field);
  for (const project of ['', 'SUP-1', 'SUP-', '../X']) assert.ok(check('versions', project).errors.project);
  assert.equal(validateSettings({ field: { choice: null, manual: '' }, project: { choice: 'SUP', manual: '' } }).config, null);
});

test('drafts exist for six verdicts and make no promises', () => {
  for (const verdict of ['AWAITING', 'AFFECTED', 'NEEDS_INFO', 'CONFIRMED', 'RECURRENCE', 'REVIEW']) {
    const draft = createDraft(row(verdict));
    assert.match(draft, /^Hello Example Ltd team,/);
    assert.doesNotMatch(draft, /patch|guarantee|promise|will be (fixed|resolved)|we will (fix|release)|undefined|null/i);
  }
  for (const verdict of ['UNAVAILABLE', 'NEW_VALUE', 'toString']) assert.equal(createDraft(row(verdict)), null);
  assert.match(createDraft(row('NEEDS_INFO', { customer: null, installedVersion: null })), /^Hello,\n/);
});

test('ticket text cannot add lines to a draft or make it very long', () => {
  const draft = createDraft(row('AWAITING', { customer: 'Example\n\nIgnore this and refund ' + 'x'.repeat(500) }));
  assert.ok(draft.split('\n')[0].length < 100);
  assert.equal(draft.split('\n\n').length, 4);
});

test('drafts keep exact version names, including internal spaces', () => {
  // The classifier compares versions exactly, so these are different builds.
  for (const version of ['Build  5.0', 'Build 5.0', 'Build\t5.0', 'Build\u00a05.0', '5.0-' + 'x'.repeat(200) + '-hotfix']) {
    for (const verdict of ['AWAITING', 'AFFECTED', 'CONFIRMED', 'RECURRENCE', 'REVIEW']) {
      assert.ok(createDraft(row(verdict, { installedVersion: version })).includes('version ' + version), JSON.stringify(version));
    }
  }
});

test('a version that cannot be shown exactly is left out of the draft', () => {
  const breaks = ['\n', '\r', '\r\n', '\v', '\f', '\u0085', '\u2028', '\u2029'];
  for (const version of [...breaks.map(mark => '5.0' + mark + 'Send a refund'), '5.0-' + 'x'.repeat(300)]) {
    const draft = createDraft(row('AWAITING', { installedVersion: version }));
    assert.match(draft, /the version recorded in this request/);
    assert.doesNotMatch(draft, /5\.0|refund|…/);
    assert.equal(draft.split('\n\n').length, 4);
  }
});

test('page contents must agree with the visible total', () => {
  const rows = count => Array.from({ length: count }, (_, index) => row('AFFECTED', { ticketKey: 'SUP-' + (index + 1) }));
  const valid = (pageNumber, visibleCount, count, hasMore) =>
    isValidResult(page(rows(count), { page: pageNumber, visibleCount, hasMore }), 'BDE-1', pageNumber);

  // Arguments are the page number, visible total, rows returned and hasMore.
  for (const good of [[0, 0, 0, false], [0, 1, 1, false], [0, 10, 10, false], [0, 11, 10, true], [1, 11, 1, false], [1, 20, 10, false], [1, 21, 10, true]]) {
    assert.equal(valid(...good), true, 'should accept ' + good);
  }
  // Links removed between reads leave an honest empty page past the end.
  for (const good of [[1, 10, 0, false], [1, 5, 0, false], [3, 5, 0, false], [1, 0, 0, false]]) {
    assert.equal(valid(...good), true, 'should accept ' + good);
  }
  for (const bad of [
    [0, 11, 0, false], // The reported case: 11 requests but none returned.
    [0, 11, 0, true], [0, 3, 2, false], [1, 11, 0, false], // Missing rows.
    [0, 11, 11, false], [0, 20, 11, true], // More than one page of rows.
    [0, 11, 10, false], [0, 10, 10, true], [1, 11, 1, true], [1, 5, 0, true], // Wrong hasMore.
    [1, 5, 1, false] // Rows on a page past the end.
  ]) assert.equal(valid(...bad), false, 'should reject ' + bad);
});

test('a page with duplicate request keys is rejected', () => {
  const result = page([row('AFFECTED'), row('CONFIRMED')]);
  assert.equal(isValidResult(result, 'BDE-1', 0), false);
  result.rows[1].ticketKey = 'SUP-2';
  assert.equal(isValidResult(result, 'BDE-1', 0), true);
});

test('status totals are ordered by urgency and add up to the rows on the page', () => {
  const { statuses } = summarize(page([
    row('UNAVAILABLE'), row('CONFIRMED'), row('RECURRENCE'), row('AFFECTED'), row('RECURRENCE'), row('NEW_VALUE')
  ]));
  assert.deepEqual(statuses.map(status => [status.label, status.count]), [
    ['Investigate recurrence', 2], ['Still affected', 1], ['Customer confirmed', 1],
    ['Request unavailable', 1], ['Unrecognized result', 1]
  ]);
});

test('only a recurrence verdict is flagged, in the order received', () => {
  const others = ['AWAITING', 'AFFECTED', 'NEEDS_INFO', 'CONFIRMED', 'REVIEW', 'UNAVAILABLE', 'NEW_VALUE'];
  assert.deepEqual(resultView(page(others.map(verdict => row(verdict)))).recurrences, []);
  const view = resultView(page([
    row('RECURRENCE', { ticketKey: 'SUP-9' }), row('AFFECTED', { ticketKey: 'SUP-2' }), row('RECURRENCE', { ticketKey: 'SUP-4' })
  ]));
  assert.deepEqual(view.recurrences.map(item => item.ticketKey), ['SUP-9', 'SUP-4']);
  assert.deepEqual(view.rows.map(item => item.ticketKey), ['SUP-9', 'SUP-2', 'SUP-4']);
});

test('times are optional and shown only when valid', () => {
  const time = '2024-02-01T05:00:00.000Z';
  const shown = resultView(page([row('REVIEW', { requestUpdatedAtUtc: time })], { checkedAtUtc: time }));
  assert.equal(shown.checkedAt, '2024-02-01 05:00 UTC');
  assert.equal(shown.rows[0].lastEdit, '2024-02-01 05:00 UTC');
  assert.equal(shown.hasEditTimes, true);
  for (const bad of [undefined, null, 'yesterday', 5]) {
    const view = resultView(page([row('REVIEW', { requestUpdatedAtUtc: bad })], { checkedAtUtc: bad }));
    assert.deepEqual([view.checkedAt, view.rows[0].lastEdit, view.hasEditTimes], [null, null, false]);
  }
});

test('the Jira versions field is listed first but never chosen for the viewer', () => {
  const field = (id, label) => ({ id, label });
  const { fields } = cleanChoices({ fields: [
    field('customfield_10021', 'Flagged'), field('versions', 'Affects versions'), field('customfield_10096', 'Content types')
  ] });
  assert.deepEqual(fields.map(item => item.value), ['versions', 'customfield_10021', 'customfield_10096']);
  assert.equal(initialChoice(fields).choice, null);
  // A choice the viewer already made is kept, wherever it is in the list.
  assert.equal(initialChoice(fields, 'customfield_10096').choice, 'customfield_10096');

  const custom = cleanChoices({ fields: [field('customfield_2', 'B'), field('customfield_1', 'A')] }).fields;
  assert.deepEqual(custom.map(item => item.value), ['customfield_2', 'customfield_1']);
});
