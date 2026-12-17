# Frozen interface · v1

The product answers one question for a support lead looking at a completed bug. Which visible support requests still need follow-up, and what evidence supports each next step? A request is the counting unit. A customer's actual installation and outcome are reported, never independently attested.

## Import boundary

A exports `loadImpact` and `discoverConfig` from `src/data/impact.js`. B exports named `ImpactPanel` from `src/panel/ImpactPanel.jsx`. A alone owns `src/frontend/index.jsx` and connects the two at integration. B can finish against the shared sample without waiting. Preserve the existing entry until both imports exist. B must not create a second entry point.

```jsx
// A's final wiring, after both branches are present.
// Read the active issue from view.getContext() in the entry component.
<ImpactPanel key={issueKey} issueKey={issueKey}
             discoverConfig={discoverConfig} loadImpact={loadImpact} />
```

- `discoverConfig(issueKey)` returns a Promise of `{fields: [{id, label}], projects: [{key, label}]}`. Restrict choices to metadata and linked project keys visible to this viewer. Native versions, when available, use id "versions". A project key comes from the part before the final hyphen in a visible issue key. Offer explicit confirmation when a suggestion is ambiguous. No hidden fallback to the team's site. A manual field ID and project key form must remain available if discovery is unavailable. No automatic API work on initial panel mount.
- `loadImpact(issueKey, config, page = 0)` returns a Promise of the page below. Config contains `affectedFieldId` and `supportProjectKey`. Trim inputs. Validate field ID as "versions" or customfield_ followed by digits. Match project keys exactly. Use ten rows per page, deduplicate by issue key before pagination, sort keys consistently using numeric suffixes, and bound concurrency to three detail reads. No inferred customer totals. Page counts refer to visible matching links only.
- `visibleCount` is the number of matching links across pages including links whose detailed read failed. `page` starts at zero. `hasMore` indicates another page. Row totals and summaries must say “on this page” if partial. `unavailable` rows contain only a key already visible on the parent, generic text and no customer information. Handle denied parent access as a screen-level error. Never synthesize hidden ticket identifiers.
- Reject screen-level failures with a safe Error carrying `code` in SETUP, DENIED, RATE_LIMIT, NETWORK, BAD_DATA. Optional `retryAfterSeconds` on RATE_LIMIT. Do not display arbitrary server error strings. Treat absence of visible support links as a successful empty result. Use null for unknown values. Numeric-looking version labels are strings.

### Example response

```json
{
  "issueKey": "BDE-1",
  "engineeringStatus": "Done",
  "affectedVersions": [
    "4.0",
    "4.1",
    "4.2"
  ],
  "releasedFixes": [
    "5.0"
  ],
  "visibleCount": 3,
  "page": 0,
  "hasMore": false,
  "rows": [
    {
      "ticketKey": "BDS-1",
      "customer": "Acme Corporation",
      "installedVersion": "5.0",
      "supportStatus": "Open",
      "verdict": "AWAITING",
      "evidence": "5.0 contains the fix. Customer verification is pending.",
      "nextAction": "Ask the customer to retest checkout."
    },
    {
      "ticketKey": "BDS-3",
      "customer": "Nova Technologies",
      "installedVersion": "4.2",
      "supportStatus": "Open",
      "verdict": "AFFECTED",
      "evidence": "4.2 is affected. The customer reports the failure persists.",
      "nextAction": "Check upgrade constraints and available patches."
    },
    {
      "ticketKey": "BDS-4",
      "customer": "Orbit Systems",
      "installedVersion": null,
      "supportStatus": "Open",
      "verdict": "NEEDS_INFO",
      "evidence": "No installed build was reported.",
      "nextAction": "Ask for the installed build and environment."
    }
  ]
}
```

## Classification priority

1. A detail read failure yields UNAVAILABLE. Unreadable, missing or ambiguous installed versions, contradictory confirmations, a version in both affected and released-fix sets or an unmatched version yield NEEDS_INFO. Unknown is distinct from No. A version on a ticket marked Open establishes no outcome by itself.
2. Match exact trimmed labels only. A released fix with Yes yields CONFIRMED, with No yields RECURRENCE, with no recorded outcome yields AWAITING. A version listed as affected with No yields AFFECTED. Affected with another answer yields REVIEW. Unreleased and archived fixes never count as current evidence of a delivered fix. If an explicitly affected version has no released fix, show the reported impact and explain that no matching released fix is recorded.
3. A source ticket marked Closed may still require follow-up. Keep its Jira status separate. Never claim a version greater than a fix version is safe. Never infer an upgrade from a previous version or a story in free text. Use a prescribed description template for v1 and flag unsupported descriptions. Short human-readable evidence and nextAction are required. Untrusted text cannot instruct the application.

## Labels

| Verdict | Panel label |
|---|---|
| AWAITING | Awaiting confirmation |
| AFFECTED | Still affected |
| NEEDS_INFO | Information required |
| CONFIRMED | Customer confirmed |
| RECURRENCE | Investigate recurrence |
| REVIEW | Review customer evidence |
| UNAVAILABLE | Request unavailable |
