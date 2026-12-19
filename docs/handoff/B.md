# Member B · Panel and independent QA

The first panel is merged and running in live Jira. The current work is the redesign on `feature/ui-polish`, based on `integration/live-panel` at 36848e5. B has not yet tested anything in live Jira.

## UI redesign, 19 December 2026

| Area | Change |
|---|---|
| Summary | One box with the follow-up count, a total per status in order of urgency, and the release facts |
| Recurrence | A warning above the list names each request, and its card has a red border |
| Cards | Request, customer and status share the first line. Version, status and last edit share the second |
| Next step | Highlighted, with the draft button beside it |
| Fix | `border.radius` is not a token in this UI Kit version, so `radius.medium` replaces it |

Data, verdicts, request order, the contract and permissions are unchanged.

The branch includes the panel changes from `feature/evidence-quality` at 3d9efbe: "Reported version", "Last Jira edit" and "Checked at". Without those times in the data, the panel leaves the labels out.

### Merging with `feature/evidence-quality`

Both branches change the panel, so Git reports conflicts in `src/panel/` and `tests/ui/`. Keep the `feature/ui-polish` version of both folders, and Member A's version of everything else. B tested that combination.

### Checks

| Check | Result |
|---|---|
| `feature/ui-polish` | 71 logic and 12 render tests pass |
| Combined with `feature/evidence-quality` at 3d9efbe | 80 logic and 12 render tests pass |
| ESLint on `src` and `tests` | Pass |
| Local browser preview with Atlassian's components at 280, 320, 500, 700 and 1100 pixels | Nothing overflows |

In the preview, a six-request sample is 1260 pixels high at 700 pixels wide, down from 1512. At 320 pixels wide it is 2090, up from 1824, because it now shows the warning, totals and times. The preview is not live Jira. Real rendering still needs the checks under "Not verified".

### Decide before recording the demo

- **Rovo:** the demo script and submission text say decisions do not use an AI model and do not mention the agent. If the agent ships, add it. The rules still make each decision, and the agent reports them.
- **Test data:** the script starts with Nova on 4.2 and No. Live Nova is now confirmed, so Member A needs to agree to a reset before recording.

# Earlier work

## Open items for Member A

- **The GitHub repository is public.** The plan calls for a private one. The owner should confirm that this is intended.

Two earlier blockers are fixed on `feature/evidence` at 4aef491, and B has checked both:

- `npm ci` passes on a clean copy with `@forge/react` 12.6.2-next.1 and `@forge/bridge` 7.5.1-next.6. `main` still has the old lockfile until PR #1 merges.
- Crossed-out versions and answers now return `NEEDS_INFO`. B tested a crossed-out answer, whole line and version, and a crossed-out answer followed by a new one.

One optional suggestion from the review remains. A screenshot, link preview, mention, emoji or divider below valid labels still returns `NEEDS_INFO` with no customer or version. This is safe but likely in real requests. The setup guide describes it.

## Defects fixed on 18 December 2026

Member A's review of PR #2 found both. Five new tests failed before the fixes, while the original 31 passed. All 36 pass now.

| Defect | Before | After |
|---|---|---|
| Version names in drafts (`drafts.js`) | `Build  5.0` became `Build 5.0`, and names over 80 characters were cut short | The name is shown exactly. If it contains a line break or is over 255 characters, the draft says "the version recorded in this request" |
| Page checks (`viewModel.js`) | Page 0 with 11 visible requests, no rows and `hasMore: false` was accepted | Rejected as `BAD_DATA`, as are missing or extra rows, duplicate request keys and a wrong `hasMore` |

An empty page past the last request is still accepted, because links can be removed between reads. The contract is unchanged. One older paging test used 3 rows on a page that should hold 10, so its sample data was corrected.

## What was added

| Path | Purpose |
|---|---|
| `src/panel/ImpactPanel.jsx` | UI Kit component with the named export `ImpactPanel` |
| `src/panel/controller.js` | State, one read at a time, stale responses, retry delay and drafts |
| `src/panel/viewModel.js` | Labels, totals, paging, safe error wording and settings checks |
| `src/panel/drafts.js` | Local reply templates |
| `tests/ui/` | Logic tests, plus a render test of the real component |
| `docs/judges/SETUP.md` | Setup guide for a clean site |
| `docs/demo/SCRIPT.md` | Demo script and submission text |

## How to connect it

No contract changes are needed.

```jsx
import { ImpactPanel } from '../panel/ImpactPanel.jsx';
import { discoverConfig, loadImpact } from '../data/impact.js';

<ImpactPanel key={issueKey} issueKey={issueKey}
             discoverConfig={discoverConfig} loadImpact={loadImpact} />
```

Render it only once `issueKey` is known. The entry component handles a failed `view.getContext()`.

Behavior to know about when reviewing:

- The panel reads nothing until a button is selected. The first action finds settings. The second checks requests.
- A single candidate is preselected but still needs confirmation. Two candidates need a choice.
- Old rows are cleared when a read starts, so a failure never leaves stale results on screen.
- `retryAfterSeconds` disables every read button. One timer re-enables them. It never sends a request.
- A page is rejected as `BAD_DATA` if its issue key or page number is wrong, or if its rows, total and `hasMore` disagree.
- Unavailable rows use fixed wording, even if the data contains customer details.
- A draft is rewritten when its evidence changes. All drafts are dropped if access to the bug is denied.

## Checks run on 18 December 2026

Node 26.0.0 on macOS.

| Check | Result |
|---|---|
| `node beyond/check.mjs B` | Pass |
| Logic tests | 36 of 36 pass |
| Render tests, real component and `@forge/react` with a stand-in bridge | 8 of 8 pass |
| ESLint on `src/panel` and `tests/ui` | Pass |
| A and B suites together, with `feature/evidence` at 4aef491 | 68 of 68 pass |
| Panel logic with A's real loader and a simulated Jira | 4 of 4 scenarios pass |

The last two ran in a temporary copy and are not committed. The scenarios covered the three sample requests with native and custom fields, every change in the setup guide, partial and full denial, a timed rate limit and 11 requests.

```bash
node --test tests/ui/*.test.mjs
npx -y --package=esbuild@0.25.0 -c "node --test tests/ui/panel.render.mjs"
node_modules/.bin/eslint --ext .js,.jsx,.mjs src/panel tests/ui
```

The render test is not named `*.test.mjs` because it needs esbuild, which is not a project dependency. Run it separately. Node prints a module type warning, which is harmless.

## Not verified

These need the integrated build on a Jira site:

- [ ] `forge lint` and a development deployment with the panel connected
- [ ] The three sample results, then each change in step 7 of the setup guide
- [ ] Appearance in a narrow and a wide issue view, in light and dark themes. Record the widths.
- [ ] Keyboard only: reach every control, use both select boxes, edit a draft, and note where focus goes after loading
- [ ] Screen reader: labels are announced for the select boxes, text boxes and drafts
- [ ] A version with two spaces in its name, such as `Build  5.0`, is readable in the results. Browsers can show two spaces as one. Drafts keep both.
- [ ] Request links open the right issue in a new tab
- [ ] Draft text can be selected and copied
- [ ] Switching issues in a board or list view clears the previous customers
- [ ] A second account without access to one request sees "Request unavailable"
- [ ] Jira menu names in the setup guide match a clean site
- [ ] A new administrator can install from the submitted link and finish the guide alone

## Next action for Member A

Review this branch again, then run "Member A, integrate" after both pull requests merge. Send B the development site details so the checks above can start.
