import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { test } from 'node:test';

// Bundle the manifest entry, including the panel, adapter, loader and classifier.
// Replace only the host boundary so the test cannot contact Jira.
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
globalThis.__bridge = { callBridge() { throw new Error('Unexpected bridge call'); } };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const kit = require('@forge/react');
const { act, create } = require('react-test-renderer');
const code = execFileSync('esbuild', [
  'src/frontend/index.jsx', '--bundle', '--platform=node', '--packages=external', '--format=cjs'
], { encoding: 'utf8', shell: process.platform === 'win32' });

async function mount(bridge) {
  let tree;
  const host = { ...kit, __esModule: true, default: { render(element) { tree = create(element); } } };
  await act(async () => {
    new Function('require', code)(name => {
      if (name === '@forge/react') return host;
      if (name === '@forge/bridge') return bridge;
      return require(name);
    });
  });
  return {
    text: () => JSON.stringify(tree.toJSON()),
    async click(label) {
      const button = tree.root.findAllByType('Button').find(node => node.children.join('') === label);
      assert.ok(button, label);
      await act(async () => { await button.props.onClick(); });
    }
  };
}

const context = { extension: { issue: { key: 'DEV-17' } } };

test('context failures are private and retryable without Jira reads', async () => {
  let attempts = 0;
  const panel = await mount({ view: { async getContext() {
    if (++attempts === 1) throw new Error('private details');
    return attempts === 2 ? {} : context;
  } } });
  assert.doesNotMatch(panel.text(), /private details/);
  await panel.click('Retry');
  await panel.click('Retry');
  assert.match(panel.text(), /Check customer impact/);
  assert.equal(attempts, 3);
});

test('entry discovers a portable mapping and refreshes real classifications', async () => {
  const paths = [];
  let build = '4.2';
  let answer = 'No';
  const panel = await mount({
    view: { getContext: async () => context },
    async requestJira(path) {
      paths.push(path);
      const parent = {
        names: { customfield_789: 'Affected builds' },
        fields: {
          status: { name: 'Done' }, customfield_789: [{ value: '4.2' }],
          fixVersions: [{ released: true, name: '5.0' }],
          issuelinks: [{ type: { name: 'Relates' }, inwardIssue: { key: 'HELP-9' } }]
        }
      };
      const lines = ['Customer: Example', 'Installed Software Version: ' + build,
        'Customer Confirmed Resolution: ' + answer];
      const description = { type: 'doc', version: 1, content: lines.map(text =>
        ({ type: 'paragraph', content: [{ type: 'text', text }] })) };
      return { ok: true, status: 200, json: async () => path.includes('/HELP-9?')
        ? { fields: { status: { name: 'Open' }, description, updated: build === '4.2' ? '2024-02-01T10:30:00.000+0530' : null } } : parent };
    }
  });
  assert.deepEqual(paths, []);
  await panel.click('Check customer impact');
  assert.deepEqual(paths, ['/rest/api/3/issue/DEV-17?fields=*all&expand=names,schema']);
  await panel.click('Check requests');
  assert.match(panel.text(), /Still affected/);
  assert.match(panel.text(), /Checked at/);
  assert.match(panel.text(), /2024-02-01 05:00 UTC/);
  build = '5.0';
  await panel.click('Refresh');
  assert.match(panel.text(), /Investigate recurrence/);
  assert.doesNotMatch(panel.text(), /Last Jira edit/);
  answer = 'Yes';
  await panel.click('Refresh');
  assert.match(panel.text(), /Customer confirmed/);
  assert.match(panel.text(), /DEV-17 · Done/);
  assert.deepEqual(paths.slice(1), Array(3).fill([
    '/rest/api/3/issue/DEV-17?fields=status,issuelinks,fixVersions,customfield_789',
    '/rest/api/3/issue/HELP-9?fields=description,status,updated'
  ]).flat());
});
