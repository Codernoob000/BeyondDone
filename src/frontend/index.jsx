import React, { useState } from 'react';
import ForgeReconciler, { Button, Text, Stack, Strong } from '@forge/react';
import { requestJira, view } from '@forge/bridge';
import { classify } from './classify';

// These two settings apply to the BeyondDone test site only.
const fieldId = 'customfield_10046';
const supportPrefix = 'BDS-';

async function issue(key, fields) {
  const response = await requestJira('/rest/api/3/issue/' + encodeURIComponent(key) + '?fields=' + fields);
  if (!response.ok) throw new Error(key + ' HTTP ' + response.status);
  return (await response.json()).fields;
}

function App() {
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState('Check linked support requests using your Jira access.');
  async function check() {
    setBusy(true);
    setRows([]);
    try {
      const { extension } = await view.getContext();
      const bug = await issue(extension.issue.key, 'status,issuelinks,fixVersions,' + fieldId);
      const affected = (bug[fieldId] || []).map(v => v.value);
      const fixes = (bug.fixVersions || []).filter(v => v.released).map(v => v.name);
      if (!affected.length || !fixes.length) throw new Error('Missing affected versions or released fixes.');
      // Check both directions and bound the number of requests for this prototype.
      const keys = [...new Set((bug.issuelinks || []).flatMap(link =>
        [link.inwardIssue?.key, link.outwardIssue?.key]).filter(k => k?.startsWith(supportPrefix)))];
      setMessage(extension.issue.key + ' | ' + bug.status.name + ' | Affected: ' + affected.join(', ') +
        ' | Released fix: ' + fixes.join(', ') + ' | Visible support links: ' + keys.length +
        (keys.length > 10 ? ' (showing first 10)' : ''));
      const data = await Promise.all(keys.slice(0, 10).map(async key => {
        try {
          const ticket = await issue(key, 'description,status');
          const item = classify(ticket.description, affected, fixes);
          return { key, label: item.name + ' | ' + ticket.status.name + ' | ' + item.version, result: item.result };
        } catch (error) {
          return { key, label: 'Request unavailable', result: error.message };
        }
      }));
      setRows(data);
    } catch (error) {
      setMessage('Check failed: ' + error.message);
    } finally {
      setBusy(false);
    }
  }
  return <Stack space="space.150">
    <Button onClick={check} isDisabled={busy}>{busy ? 'Checking...' : 'Check customer impact'}</Button>
    <Text>{message}</Text>
    {rows.map(row => <Stack key={row.key} space="space.050">
      <Text><Strong>{row.key}</Strong> {row.label}</Text>
      <Text>{row.result}</Text>
    </Stack>)}
  </Stack>;
}
ForgeReconciler.render(<App />);
