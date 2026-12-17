# Member B · Panel and independent QA

Branch `feature/panel`, based on 8a9cff0. B1 and B2 are ready for review. Nothing has been checked in a live Jira site yet. The entry point, data layer, manifest and package files are unchanged.

## Blockers for Member A

1. **`npm ci` fails on a clean clone of `main`** with `EUSAGE`. `package.json` asks for prereleases (`@forge/react` 12.6.2-next.1, `@forge/bridge` 7.5.1-next.6), but `package-lock.json` holds 12.6.1 and 7.5.0. `feature/evidence` has the same files. Choose the intended versions, run `npm install`, commit both files and confirm that `npm ci` passes. CI and clean builds will fail until then. B tested with the prereleases, installed using `npm install --no-package-lock --ignore-scripts`.
2. **The GitHub repository is public.** The plan calls for a private one. The owner should confirm that this is intended.

## Review of PR #1 at f6df5fb

28 of 28 tests and ESLint pass. Changes requested before merging:

1. **Blocker: false confirmation.** `Customer Confirmed Resolution:` followed by a crossed-out `Yes` returns `CONFIRMED` on a released fix. `plain()` in `src/frontend/classify.js` ignores the `strike` mark. Expected `NEEDS_INFO`. Rejecting struck text there fixes it, and all 28 tests still pass. Add a regression test.
2. **Not blocking: extra content hides the whole report.** A screenshot, link preview, mention, emoji or divider below valid labels returns `NEEDS_INFO` with no customer or version. This is safe but likely in real requests. Consider ignoring unsupported content after the labeled block. The setup guide describes the current behavior.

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
- A page is rejected as `BAD_DATA` if its issue key, page number or totals do not match the request.
- Unavailable rows use fixed wording, even if the data contains customer details.
- A draft is rewritten when its evidence changes. All drafts are dropped if access to the bug is denied.

## Checks run on 17 December 2026

Node 26.0.0 on macOS.

| Check | Result |
|---|---|
| `node beyond/check.mjs B` | Pass |
| Logic tests | 31 of 31 pass |
| Render tests, real component and `@forge/react` with a stand-in bridge | 8 of 8 pass |
| ESLint on `src/panel` and `tests/ui` | Pass |
| A and B suites together, with `feature/evidence` at f6df5fb | 59 of 59 pass |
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
- [ ] Request links open the right issue in a new tab
- [ ] Draft text can be selected and copied
- [ ] Switching issues in a board or list view clears the previous customers
- [ ] A second account without access to one request sees "Request unavailable"
- [ ] Jira menu names in the setup guide match a clean site
- [ ] A new administrator can install from the submitted link and finish the guide alone

## Next action for Member A

Fix the lockfile, review this branch, then run "Member A, integrate" after both pull requests merge. Send B the development site details so the checks above can start.
