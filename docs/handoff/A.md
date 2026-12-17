# Member A · Evidence and Jira reads

Branch `feature/evidence` starts at 8a9cff0. A1 and A2 are ready for panel review. The deployed app is unchanged. The old entry still uses `customfield_10046`, `BDS-`, its original filters and its ten-request limit. Only the compatibility classifier runs through that entry locally.

## Panel handoff

B can use the frozen contract and sample now. On explicit action call `discoverConfig(issueKey)` from `src/data/impact.js`. It returns fields with id and label and projects with key and label. Show IDs alongside duplicate labels, require confirmation and allow manual entry when discovery fails or returns no choices. Discovery requests all viewer-visible parent fields with names and schema to find renamed fields. Only labels, IDs and Relates project keys leave the discovery function. Without schema, custom field suggestions may include incompatible types.

Call `loadImpact(issueKey, { affectedFieldId, supportProjectKey }, page)` for each check or page change. Use the uppercase project key without a trailing hyphen. Native versions use name, checkbox options use value and released non-archived fixVersions use name. Every call reads the parent again, so links can change across pages. The response contains issueKey, engineeringStatus, affectedVersions, releasedFixes, visibleCount, page, hasMore and rows per CONTRACT.md. Count requests, including unavailable ones. Label partial summaries “on this page”. Clear stale data on failure and issue changes. Handle SETUP, BAD_DATA, NETWORK, DENIED (including missing parent) and RATE_LIMIT. Disable retry for retryAfterSeconds when supplied. There is no automatic retry.

Use one labeled line per entry in a Jira ADF description.

```text
Customer: Example
Installed Software Version: 5.0
Previous Software Version: 4.2
Customer Confirmed Resolution: Awaiting confirmation
```

Previous version is optional and never substituted. Use Yes, No, Unknown, Awaiting confirmation or omit the outcome. Unknown customer and installed version are null. Status never proves resolution.

Put explanatory text in separate paragraphs after the labeled block, or separate it with a blank line. A single hard break continues the metadata paragraph. Mixing prose into that paragraph, unsupported nodes and conflicting fields require information. Narrative cannot supply missing fields or change an outcome by instruction. Later conflicting labels still block confirmation. Reserve lines starting with the version or resolution labels for valid fields.

## Offline verification

At cd817d2 the original 19 tests passed and all nine new regression tests failed before the fix. With released fix 5.0 and Yes, a separate paragraph containing `Customer  Confirmed Resolution: No` incorrectly yielded CONFIRMED. All three contradictory mocked loader rows also returned CONFIRMED.

After the fix all 28 tests and both ESLint commands passed. Repeated spaces, tabs and non-breaking spaces between label words now identify the same field. Conflicts yield NEEDS_INFO even after narrative. The loader retains 5.0 for conflicting answers and clears the build for conflicting installations. Version values still match exactly after trimming, so `Build  5.0` differs from `Build 5.0`. No panel or contract changes are needed.

On b895fff all 13 original tests passed but all three new narrative scenarios lost the customer and installed version. With the paragraph fix all 19 tests passed, including conflict detection, all seven outcomes, mocked pagination, concurrency, failures and refresh. The representative ADF cases returned BDS-1 AWAITING on 5.0, BDS-3 AFFECTED on 4.2 and BDS-4 NEEDS_INFO with an unknown build. Node 26 warns about inferred ES modules. ESLint passed. No dependency, permission or manifest changes.

```powershell
node beyond/check.mjs A
$tests = Get-ChildItem tests -Recurse -File -Filter '*.test.mjs' | Select-Object -ExpandProperty FullName
if (-not $tests) { throw 'No test files found' }
node --test $tests
npm run lint
.\node_modules\.bin\eslint.cmd src/data/*.js src/frontend/classify.js tests/logic/*.mjs
git diff --check origin/main...HEAD
```

## Pending checks

After both PRs merge, use **Member A, integrate** to wire the issue-keyed panel, remove prototype constants and run both suites and Forge lint. Deployment requires separate approval. Compare regressions against `feasibility-pass` and revert the offending squash commit on a rollback branch if needed.

On a test copy, confirm no initial reads, choose between two renamed fields and check a Done bug with three open requests. Expect Awaiting confirmation, Still affected and Information required. Change the affected report from 4.2/No to 5.0/No to 5.0/Yes, rechecking for recurrence then confirmation while Done stays unchanged. Repeat with native versions and another project. Verify 11 requests across two pages, partial denial, parent denial, controlled retry and independent clean-site installation with B. All live checks remain pending.
