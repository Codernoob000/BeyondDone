import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Button, Stack, Text } from '@forge/react';
import { view } from '@forge/bridge';
import { discoverConfig, loadImpact } from '../data/impact.js';
import { ImpactPanel } from '../panel/ImpactPanel.jsx';

function App() {
  const [attempt, setAttempt] = useState(0);
  const [issueKey, setIssueKey] = useState(null);

  useEffect(() => {
    // Read only Forge context here. The panel starts Jira discovery on demand.
    // Ignore late responses after Forge removes this issue view.
    let active = true;
    async function readContext() {
      try {
        const context = await view.getContext();
        const key = context?.extension?.issue?.key;
        if (active) setIssueKey(typeof key === 'string' ? key.trim() : '');
      } catch {
        // Bridge errors can contain private details. Show only a local message.
        if (active) setIssueKey('');
      }
    }
    readContext();
    return () => { active = false; };
  }, [attempt]);

  if (issueKey === null) return <Text>Opening issue…</Text>;
  if (!issueKey) {
    return <Stack space="space.100">
      <Text>Could not identify the current Jira issue.</Text>
      <Button onClick={() => {
        setIssueKey(null);
        setAttempt(value => value + 1);
      }}>Retry</Button>
    </Stack>;
  }

  // A new issue gets a fresh controller, including its settings and local drafts.
  return <ImpactPanel key={issueKey} issueKey={issueKey}
    discoverConfig={discoverConfig} loadImpact={loadImpact} />;
}

ForgeReconciler.render(<App />);
