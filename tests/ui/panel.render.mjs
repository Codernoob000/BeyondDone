// Renders the real component with React and checks what a viewer would see.
//
// Node cannot read JSX, and the project has no JSX compiler of its own, so this
// file is not named *.test.mjs and needs esbuild on the PATH. From the root run:
//   npx -y --package=esbuild@0.25.0 -c "node --test tests/ui/panel.render.mjs"
//
// It proves structure and behavior, not how Jira draws the panel.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(import.meta.url);
// Keep the bundle inside the ignored node_modules so its imports resolve.
const bundle = path.join(root, 'node_modules', '.beyonddone-render-' + process.pid + '.cjs');
execFileSync('esbuild', [
  'src/panel/ImpactPanel.jsx', '--bundle', '--format=cjs', '--platform=node', '--packages=external',
  '--log-level=warning', '--outfile=' + bundle
], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
process.on('exit', () => fs.rmSync(bundle, { force: true }));

// @forge/react looks for Jira's bridge on import. These tests never call it.
globalThis.__bridge = { callBridge: () => { throw new Error('Unexpected bridge call'); } };
globalThis.window = globalThis;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const React = require('react');
const { act, create } = require('react-test-renderer');
const UIKit = require('@forge/react');
const { ImpactPanel } = require(bundle);

const fixture = JSON.parse(fs.readFileSync(path.join(root, 'beyond/fixtures/impact.json'), 'utf8'));
const discovered = { fields: [{ id: 'versions', label: 'Affects versions' }], projects: [{ key: 'BDS', label: 'BDS' }] };

async function open(props = {}) {
  let tree;
  const all = {
    issueKey: 'BDE-1', discoverConfig: async () => discovered, loadImpact: async () => structuredClone(fixture), ...props
  };
  await act(async () => { tree = create(React.createElement(ImpactPanel, all)); });
  const words = node => (typeof node === 'string' ? node : (node.children ?? []).map(words).join(''));
  const buttons = () => tree.root.findAll(node => node.type === 'Button');
  return {
    tree,
    text: () => [tree.toJSON()].flat().map(words).join('\n'),
    labels: () => buttons().map(words),
    button: label => buttons().find(node => words(node) === label),
    find: type => tree.root.findAll(node => node.type === type),
    async click(label) {
      const target = buttons().find(node => words(node) === label);
      assert.ok(target, 'No button named ' + label);
      assert.ok(!target.props.isDisabled, label + ' is disabled');
      await act(async () => { await target.props.onClick(); });
    },
    update: next => act(async () => { tree.update(React.createElement(ImpactPanel, { ...all, ...next })); })
  };
}

async function openResults(props) {
  const panel = await open(props);
  await panel.click('Check customer impact');
  await panel.click('Check requests');
  return panel;
}

test('every rendered element is a UI Kit component', async () => {
  const panel = await openResults();
  await panel.click('Draft reply for BDS-1');
  const names = new Set(panel.tree.root.findAll(node => typeof node.type === 'string').map(node => node.type));
  const allowed = new Set(Object.values(UIKit).filter(value => typeof value === 'string'));
  for (const name of names) assert.ok(allowed.has(name), name + ' is not exported by @forge/react');
});

test('the three sample requests show evidence, next step and status as text', async () => {
  const panel = await openResults();
  const text = panel.text();
  for (const row of fixture.rows) {
    for (const value of [row.ticketKey, row.customer, row.evidence, row.nextAction]) assert.ok(text.includes(value), value);
  }
  for (const label of ['Awaiting confirmation', 'Still affected', 'Information required']) assert.ok(text.includes(label));
  assert.match(text, /Reported version: Unknown/);
  assert.match(text, /BDE-1 · Done/);
  assert.match(text, /come from customer reports/);
});

test('each label points to an input, and each button name is unique', async () => {
  const panel = await open({ discoverConfig: async () => ({ fields: [], projects: discovered.projects }) });
  await panel.click('Check customer impact');
  const ids = () => ['Select', 'Textfield', 'TextArea'].flatMap(panel.find).map(node => node.props.inputId ?? node.props.id);
  const targets = () => panel.find('Label').map(node => node.props.labelFor);
  assert.deepEqual(targets().sort(), ids().sort());
  await act(async () => { panel.find('Textfield')[0].props.onChange({ target: { value: 'versions' } }); });
  await panel.click('Check requests');
  for (const row of fixture.rows) await panel.click('Draft reply for ' + row.ticketKey);
  assert.deepEqual(targets().sort(), ids().sort());
  assert.equal(new Set(panel.labels()).size, panel.labels().length);
});

test('controls are disabled and a loading message shows during a request', async () => {
  let finish;
  const panel = await open({ discoverConfig: () => new Promise(resolve => { finish = resolve; }) });
  await act(async () => { panel.button('Check customer impact').props.onClick(); });
  assert.equal(panel.button('Check customer impact').props.isDisabled, true);
  assert.equal(panel.find('Spinner').length, 1);
  assert.match(panel.text(), /Finding fields and projects/);
  await act(async () => finish(discovered));
  assert.equal(panel.find('Spinner').length, 0);
});

test('switching issues removes results and drafts, even without a parent key', async () => {
  const panel = await openResults();
  await panel.click('Draft reply for BDS-1');
  await panel.update({ issueKey: 'BDE-2' });
  assert.doesNotMatch(panel.text(), /Acme|Nova|Orbit|BDS/);
  assert.equal(panel.find('TextArea').length, 0);
  assert.ok(panel.button('Check customer impact'));
});

test('a draft edit is kept and can be discarded', async () => {
  const panel = await openResults();
  await panel.click('Draft reply for BDS-3');
  await act(async () => { panel.find('TextArea')[0].props.onChange({ target: { value: 'Edited' } }); });
  await panel.click('Refresh');
  assert.equal(panel.find('TextArea')[0].props.defaultValue, 'Edited');
  await panel.click('Discard draft for BDS-3');
  assert.equal(panel.find('TextArea').length, 0);
});

test('denied, empty and unavailable results are explained without details', async () => {
  const denied = await openResults({ loadImpact: async () => { throw Object.assign(new Error('raw body'), { code: 'DENIED' }); } });
  assert.match(denied.find('SectionMessage')[0].props.title, /unavailable/);
  assert.doesNotMatch(denied.text(), /raw body|Acme/);
  assert.ok(denied.button('Try again'));

  const empty = await openResults({ loadImpact: async () => ({ ...fixture, rows: [], visibleCount: 0 }) });
  assert.match(empty.find('SectionMessage')[0].props.title, /No linked requests/);

  const partial = await openResults({ loadImpact: async () => ({
    ...fixture,
    rows: [fixture.rows[0], { ticketKey: 'BDS-3', customer: 'Hidden Co', installedVersion: '9', supportStatus: 'Open', verdict: 'UNAVAILABLE' }],
    visibleCount: 2
  }) });
  assert.match(partial.text(), /Acme/);
  assert.doesNotMatch(partial.text(), /Hidden Co/);
  assert.equal(partial.button('Draft reply for BDS-3'), undefined);
});

test('eleven requests offer working next and previous buttons', async () => {
  const load = async (issueKey, config, page) => ({
    ...fixture, page, visibleCount: 11, hasMore: page === 0,
    rows: Array.from({ length: page ? 1 : 10 }, (_, index) => ({ ...fixture.rows[0], ticketKey: 'BDS-' + (page * 10 + index + 1) }))
  });
  const panel = await openResults({ loadImpact: load });
  assert.match(panel.text(), /Requests 1–10 of 11/);
  assert.equal(panel.button('Previous page').props.isDisabled, true);
  await panel.click('Next page');
  assert.match(panel.text(), /Requests 11–11 of 11/);
  assert.equal(panel.button('Next page').props.isDisabled, true);
  await panel.click('Previous page');
  assert.match(panel.text(), /Requests 1–10 of 11/);
});

test('a recurrence adds a warning above the list, and other results do not', async () => {
  const usual = await openResults();
  assert.equal(usual.find('SectionMessage').length, 0);

  const rows = structuredClone(fixture.rows);
  rows[1].verdict = 'RECURRENCE';
  const one = await openResults({ loadImpact: async () => ({ ...fixture, rows }) });
  const [warning] = one.find('SectionMessage');
  assert.equal(warning.props.title, 'Problem reported again on a released fix');
  assert.match(one.text(), /BDS-3 reports that the problem continues/);
  assert.ok(one.text().indexOf('BDS-3 reports') < one.text().indexOf('Acme Corporation'));

  const many = Array.from({ length: 10 }, (_, index) => ({ ...rows[1], ticketKey: 'BDS-' + (index + 1) }));
  const partial = await openResults({ loadImpact: async () => ({ ...fixture, rows: many, visibleCount: 11, hasMore: true }) });
  assert.match(partial.text(), /BDS-1, BDS-2, .*BDS-10 report that .* on this page/);
});

test('results without times show no empty time labels', async () => {
  const panel = await openResults();
  assert.doesNotMatch(panel.text(), /Checked at|Last Jira edit|null|undefined|false/);
});

test('text avoids the extra spacing and size that Jira adds', async () => {
  const result = { ...fixture, page: 0, visibleCount: 11, hasMore: true, checkedAtUtc: '2024-02-01T05:00:00.000Z',
    rows: Array.from({ length: 10 }, (_, index) => ({
      ...fixture.rows[index % 3], verdict: index ? fixture.rows[index % 3].verdict : 'RECURRENCE',
      ticketKey: 'BDS-' + (index + 1), requestUpdatedAtUtc: '2024-02-01T05:00:00.000Z'
    })) };
  const fail = code => async () => { throw Object.assign(new Error(), { code }); };
  const panels = [
    await openResults({ loadImpact: async () => result }),
    await openResults({ loadImpact: async () => ({ ...fixture, rows: [], visibleCount: 0 }) }),
    await openResults({ loadImpact: fail('NETWORK') })
  ];
  const discovery = await open({ discoverConfig: fail('NETWORK') });
  await discovery.click('Check customer impact');
  panels.push(discovery);

  let checked = 0;
  const visit = node => {
    (node.children ?? []).forEach((child, index) => {
      if (typeof child === 'string') return;
      if (child.type === 'Text') {
        checked++;
        // Jira adds a top margin to a paragraph that is not the first item.
        assert.equal(index, 0, 'Text is not first in its ' + node.type + ': ' + JSON.stringify(child.children));
        // Strong ignores the small size of the text around it.
        if (child.props.size === 'small') assert.ok(!(child.children ?? []).some(item => item.type === 'Strong'));
      }
      visit(child);
    });
  };
  panels.forEach(panel => visit(panel.tree.toJSON()));
  assert.ok(checked > 50);
});
