# BeyondDone

**Engineering shipped the fix. Which support requests still need attention?**

BeyondDone is a Jira issue panel and a Rovo agent built on Atlassian Forge. Start from a completed engineering bug to see the evidence and next step for each linked support request.

[Try the one-request walkthrough](docs/judges/SETUP.md) | [Rehearse the six-request demo](docs/demo/SCRIPT.md)

## What a support lead sees

In the fictional checkout demo, two requests report success on 5.0. A third reports another failure on that same release. Two more report failures on older affected versions, and one lacks a version. Four requests need follow-up, with three reported failures.

The panel highlights the possible recurrence and offers an editable reply asking for reproduction details. A person reviews and sends any reply outside the app.

In **BeyondDone Resolution Review**, ask "Which requests need follow-up for BDE-1, and who should support contact first?" Substitute your own issue key. If prompted, supply the affected field ID and support project key from the panel.

## Evidence and limits

Link requests using **relates to**. Start each description with plain-text fields like these.

```text
Customer: Cedar Market
Installed Software Version: 5.0
Customer Confirmed Resolution: No
```

| Evidence | Decision |
|---|---|
| Released fix and Yes | Customer confirmed |
| Released fix and No | Investigate recurrence |
| Released fix and pending retest | Awaiting confirmation |
| Affected version and No | Still affected |
| Affected version without a clear failure | Review customer evidence |
| Missing version, conflicting answers or ambiguous version mapping | Information required |
| Visible link with inaccessible details | Unavailable, counted separately |

The [classifier](src/frontend/classify.js) uses exact version labels. A reported recurrence warrants investigation and cannot establish the cause. BeyondDone cannot inspect installations. A Jira edit time and a lookup time cannot establish when someone confirmed a fix.

The [loader](src/data/loader.js) reads matching visible links in pages of ten. Counts describe requests on the current page. One customer may have several requests. Refresh after editing evidence. If a page disappears, request an available page again.

## Architecture and permissions

The Forge UI Kit panel and [Rovo action](src/agent/check.js) share the loader and decision rules. The panel uses Forge Bridge and the action uses the signed-in user's Jira access. The manifest requests only `read:jira-work`. The action returns structured results, omitting raw descriptions. Customer names in the agent report require an exact match to an operator-approved label in the comma-separated `BEYONDDONE_APPROVED_LABELS` environment variable. The walkthrough works without it.

## Local checks

From the repository root with Node.js and npm installed, run the following commands. The render tests use esbuild.

```sh
npm ci
npm run lint
npx -y --package=esbuild@0.27.2 -c "node --test tests/logic/*.mjs tests/ui/*.mjs"
npx -y --package=node@24 --package=@forge/cli@16.2.0 forge lint
```

Local fixtures exercise classification, permissions, paging and panel rendering. Use a separate Jira site to verify installation and real account access before sharing a release.
