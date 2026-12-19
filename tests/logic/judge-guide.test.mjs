import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLoader } from '../../src/data/loader.js';
import { checkImpact, parseRead } from '../../src/agent/check.js';
import { resultView } from '../../src/panel/viewModel.js';

test('judge quick check agrees across panel and agent without approved labels', async () => {
  const guide = readFileSync(new URL('../../docs/judges/SETUP.md', import.meta.url), 'utf8');
  const sample = guide.split('```text')[1].split('```')[0].trim();
  const upgraded = sample.replace('4.2', '5.0');
  for (const [report, label, verdict, followUp] of [
    [sample, 'Still affected', 'AFFECTED', 1],
    [upgraded, 'Investigate recurrence', 'RECURRENCE', 1],
    [upgraded.replace('Resolution: No', 'Resolution: Yes'), 'Customer confirmed', 'CONFIRMED', 0],
  ]) {
    const request = path => {
      const { key } = parseRead(path);
      const fields = key === 'PAY-1' ? {
        status: { name: 'Done' }, versions: [{ name: '4.2' }],
        fixVersions: [{ name: '5.0', released: true }],
        issuelinks: [{ type: { name: 'Relates' }, outwardIssue: { key: 'SUP-1' } }],
      } : {
        status: { name: 'Open' },
        description: { type: 'doc', version: 1, content: report.split(/\r?\n/).map(text => ({
          type: 'paragraph', content: [{ type: 'text', text }],
        })) },
      };
      return { ok: true, json: async () => ({ fields }) };
    };
    const panel = resultView(await createLoader(request).loadImpact('PAY-1', {
      affectedFieldId: 'versions', supportProjectKey: 'SUP',
    }));
    const agent = await checkImpact({ issueKey: 'PAY-1' }, request);
    assert.equal(panel.rows[0].label, label);
    assert.equal(panel.summary.followUp, followUp);
    assert.equal(agent.rows[0].verdict, verdict);
    assert.equal(agent.onThisPage.followUp, followUp);
    assert.equal(agent.rows[0].customerLabel, undefined);
  }
});
