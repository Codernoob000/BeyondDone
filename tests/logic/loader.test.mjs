import test from 'node:test';
import assert from 'node:assert/strict';
import { createLoader } from '../../src/data/loader.js';

const config = { affectedFieldId: ' customfield_27 ', supportProjectKey: ' HELP ' };
const root = '/rest/api/3/issue/';
const parentPath = root + 'DEV-1?fields=status,issuelinks,fixVersions,customfield_27';
const ok = body => ({ ok: true, json: async () => body });
const link = (key, direction = 'outwardIssue', name = 'Relates') =>
  ({ type: { name }, [direction]: { key, summary: 'private' } });
function parent(count = 1) {
  return {
    status: { name: 'Done' }, customfield_27: [{ value: ' 4.2 ' }],
    fixVersions: [{ name: '5.0', released: true }, { name: '5.1', released: false },
      { name: '5.2', archived: true, released: true }],
    issuelinks: Array.from({ length: count }, (_, i) => link('HELP-' + (count - i), i % 2 ? 'inwardIssue' : 'outwardIssue'))
  };
}
function ticket(version, answer, ...extraParagraphs) {
  const content = ['Customer: Example', 'Installed Software Version: ' + version,
    'Customer Confirmed Resolution: ' + answer, ...extraParagraphs]
    .map(text => ({ type: 'paragraph', content: [{ type: 'text', text }] }));
  return ok({ fields: { status: { name: 'Closed' }, description: { type: 'doc', content } } });
}

test('loader flags conflicting spaced labels and retains unambiguous builds', async () => {
  const conflicts = ['Customer  Confirmed Resolution: No', 'Installed\u00a0Software Version: 4.2',
    'Customer Confirmed\tResolution: No'];
  const { loadImpact } = createLoader(async path => {
    if (path === parentPath) return ok({ fields: parent(conflicts.length) });
    const index = Number(path.match(/HELP-(\d+)/)[1]) - 1;
    return ticket('5.0', 'Yes', conflicts[index]);
  });
  const { rows } = await loadImpact('DEV-1', config);
  assert.deepEqual(rows.map(row => [row.verdict, row.installedVersion]), [
    ['NEEDS_INFO', '5.0'], ['NEEDS_INFO', null], ['NEEDS_INFO', '5.0']
  ]);
});

for (const count of [0, 1, 10, 11]) {
  test(count + ' visible links, ordered and bounded', async () => {
    const fields = parent(count);
    fields.issuelinks.push(link('HELPER-1'), link('HELP-99', 'inwardIssue', 'Blocks'));
    if (count) fields.issuelinks.push(link('HELP-1', 'inwardIssue'));
    const paths = [];
    let active = 0, peak = 0;
    const { loadImpact } = createLoader(async path => {
      paths.push(path);
      if (path === parentPath) return ok({ fields });
      peak = Math.max(peak, ++active);
      await new Promise(resolve => setImmediate(resolve));
      active--;
      return ticket('5.0', 'Unknown');
    });
    for (const page of count > 10 ? [0, 1, 0] : [0]) {
      paths.length = 0;
      const result = await loadImpact(' DEV-1 ', config, page);
      const keys = Array.from({ length: Math.min(10, count - page * 10) }, (_, i) => 'HELP-' + (page * 10 + i + 1));
      assert.equal(result.visibleCount, count);
      assert.equal(result.page, page);
      assert.equal(result.hasMore, count > 10 && page === 0);
      assert.deepEqual(result.rows.map(row => row.ticketKey), keys);
      assert.deepEqual(paths, [parentPath, ...keys.map(key => root + key + '?fields=description,status,updated')]);
      assert.equal(peak, Math.min(3, count));
      assert.ok(result.rows.every(row => row.customer === 'Example' && row.verdict === 'AWAITING'));
    }
  });
}

test('explicit discovery retains ambiguous renamed choices and native mapping', async () => {
  const fields = { ...parent(), versions: [{ name: '4.2' }], customfield_9: null, customfield_8: 'ignored' };
  const names = { versions: 'Versions', customfield_27: 'Builds', customfield_9: 'Builds', customfield_8: 'Other' };
  const schema = { customfield_8: { type: 'string' }, customfield_9: { type: 'array', items: 'option' } };
  let calls = 0;
  const loader = createLoader(path => {
    calls++;
    return path.startsWith(root + 'DEV-') ? ok({ fields, names, schema }) : ticket('4.2', 'No');
  });
  assert.equal(calls, 0);
  assert.deepEqual(await loader.discoverConfig('DEV-1'), {
    fields: [{ id: 'customfield_27', label: 'Builds' }, { id: 'versions', label: 'Versions' }, { id: 'customfield_9', label: 'Builds' }],
    projects: [{ key: 'HELP', label: 'HELP' }]
  });
  fields.issuelinks = [link('CARE-2')];
  delete names.versions;
  assert.equal((await loader.loadImpact('DEV-1', { affectedFieldId: 'versions', supportProjectKey: 'CARE' })).rows[0].verdict, 'AFFECTED');
});

test('fresh reads change the verdict independently of both statuses', async () => {
  const fields = parent();
  let detail;
  const loader = createLoader(path => path === parentPath ? ok({ fields }) : detail);
  for (const [version, answer, verdict] of [
    ['4.2', 'No', 'AFFECTED'], ['5.0', 'No', 'RECURRENCE'], ['5.0', 'Yes', 'CONFIRMED'],
    ['5.1', 'Yes', 'NEEDS_INFO'], ['5.2', 'Yes', 'NEEDS_INFO']
  ]) {
    detail = ticket(version, answer);
    const result = await loader.loadImpact('DEV-1', config);
    assert.equal(result.engineeringStatus, 'Done');
    assert.equal(result.rows[0].supportStatus, 'Closed');
    assert.equal(result.rows[0].verdict, verdict);
    assert.ok(result.rows[0].nextAction && result.rows[0].evidence);
  }
  fields.fixVersions = [];
  detail = ticket('4.2', 'No');
  assert.match((await loader.loadImpact('DEV-1', config)).rows[0].evidence, /No released fix/);
});

test('denied or missing details leave other requests intact', async () => {
  const loader = createLoader(path => {
    if (path === parentPath) return ok({ fields: parent(3) });
    if (path.includes('HELP-1')) return ticket('5.0', 'No');
    return { status: path.includes('HELP-2') ? 403 : 404, json: () => 'private' };
  });
  const result = await loader.loadImpact('DEV-1', config);
  assert.equal(result.visibleCount, 3);
  assert.deepEqual(result.rows.map(row => row.verdict), ['RECURRENCE', 'UNAVAILABLE', 'UNAVAILABLE']);
  assert.doesNotMatch(JSON.stringify(result), /private/);
  assert.ok(result.rows.slice(1).every(row => row.customer === null && row.supportStatus === null));
});

test('safe failures and invalid setup', async () => {
  for (const [response, code] of [
    [{ status: 403 }, 'DENIED'], [{ status: 404 }, 'DENIED'], [ok(null), 'BAD_DATA'],
    [ok({ fields: {} }), 'SETUP'], [null, 'NETWORK'], [{ status: 429 }, 'RATE_LIMIT']
  ]) {
    const loader = createLoader(() => {
      if (!response) throw new Error('private');
      return response;
    });
    await assert.rejects(loader.loadImpact('DEV-1', config), e => e.code === code && !e.message.includes('private'));
  }
  let called = false;
  const loader = createLoader(() => { called = true; });
  for (const invalid of [null, { ...config, affectedFieldId: 'customfield_27&expand' }, { ...config, supportProjectKey: 'HELP-' }]) {
    await assert.rejects(loader.loadImpact('DEV-1', invalid), { code: 'SETUP' });
  }
  assert.equal(called, false);
});

test('detail throttling stops new reads and supplies retry delay', async () => {
  let calls = 0;
  const loader = createLoader(path => {
    calls++;
    return path === parentPath ? ok({ fields: parent(10) }) : { status: 429, headers: { get: () => '12' } };
  });
  await assert.rejects(loader.loadImpact('DEV-1', config), { code: 'RATE_LIMIT', retryAfterSeconds: 12 });
  assert.equal(calls, 4);
});
