# Optional Rovo proof of concept

Keep this patch on a separate experimental branch from the integrated, tested outcome build. It changes the manifest. It is not part of the core delivery. Install @forge/api as an explicit dependency on that branch only (npm install --save-exact @forge/api), inspect the lockfile and run a clean npm ci. Run the tests from Integration.md and Forge lint. Review read:jira-work and the new modules before any deployment. No app-level fallback. If the workspace cannot authorize the signed-in user, fail the experiment and keep the panel.

The action takes issueKey, affectedFieldId, supportProjectKey and an optional one-based page. It reports ticket keys, controlled verdicts, explanatory copy and page counts. No raw description, customer name, free-text build value or draft enters its result. Reported observation times can appear in the evidence. A malformed input cannot be used to send an arbitrary request. The action has no writes. This is a snapshot, not a background monitor.

## Development-only acceptance

Use a clean project with synthetic data. In Rovo choose BeyondDone Resolution Review. Ask "For DEV-1, affected field versions, support project SUP, which requests should I review first?" Substitute real test keys and the confirmed field ID. Compare the ticket keys, evidence and counts with the panel. The most urgent reported recurrence should lead the page. Ensure no second page is loaded automatically. Check eleven links, empty results and an account with different Jira permissions. Verify no unavailable names, omitted tickets or unverified installs are presented as known. If the agent cannot invoke the action as the viewer or gives inconsistent totals, omit it from the demo.

MCP is intentionally disabled. After this action works with user permissions, an independent experiment could add rovo:mcp and expose check-impact only on a test installation with explicit admin approval. Do not enable external access on a real customer installation for this rehearsal.
