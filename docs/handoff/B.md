# Member B · Panel and independent QA

The panel redesign and the four layout fixes are merged into `feature/demo-readiness` at 8492743. B tested that build in live Jira on 19 December 2026 and found no failures. B then installed the production app on a separate Jira site on 20 December 2026, and every check passed. New features are frozen. The [production results](#production-verification-20-december-2026), [development results](#live-checks-on-the-current-development-site) and [remaining limits](#remaining-limits) are below.

## Production verification, 20 December 2026

B created a new Jira site with Rovo and installed BeyondDone from the production link, using B's own Atlassian account. Nothing was deployed from B's computer. Claude, an AI assistant, carried out the steps in B's browser. The data was fictional: one Done bug (PAY-1), one linked request (SUP-1), version 4.2 affected and version 5.0 released.

| Check | Result |
|---|---|
| Installation | Pass, in about a minute. The only permission shown was "View Jira issue data" |
| BeyondDone is in the bug's apps menu and opens | Pass |
| Settings | Pass. The support project was found and "Affects versions" was listed first |
| SUP-1 with 4.2 and No | Pass. Still affected, 1 request needs follow-up |
| SUP-1 with 5.0 and No, then Refresh | Pass. Investigate recurrence, with the warning and red border |
| SUP-1 with 5.0 and Yes, then Refresh | Pass. Customer confirmed, no follow-up needed |
| Draft reply | Pass. It named the customer and version, and could be edited and discarded |
| Agent can be found by searching for "BeyondDone" | Pass |
| Agent answer for PAY-1 while SUP-1 was a recurrence | Pass |

The agent was asked "Which requests need follow-up for PAY-1, and who should support contact first?" at 10:18 UTC. It answered in about 10 seconds without asking for settings. It said to contact the SUP-1 customer first and investigate a reported recurrence on a released fix. It used the ticket key and left out the customer name, as designed.

The bug stayed Done throughout. No errors appeared. The Jira steps that were hard to find are now in the [setup guide](../judges/SETUP.md).

### Dark mode

Checked on the same site with Jira's dark theme. The Customer confirmed and Investigate recurrence results, the warning, the red border, the settings list, the draft box and the focus outline were all readable. The panel changed theme without a reload. This was checked by eye. Contrast was not measured.

### Keyboard

Checked on the same site using Tab, Shift+Tab, Enter and the arrow keys.

| Check | Result |
|---|---|
| Start button, Check requests, Refresh and Change settings work with Enter | Pass |
| Tab order is Refresh, Change settings, request link, then draft button. Shift+Tab reverses it | Pass |
| The field list opens and can be chosen from with the arrow keys and Enter | Pass |
| A draft can be opened, edited, left with Tab and discarded | Pass |
| Each control shows a clear outline when reached with Tab or Shift+Tab | Pass |

After a button loads or replaces content, no outline shows until the next Tab or Shift+Tab. The position is kept, so that key press moves to a control close by in the panel. This is a minor limit, not a failure.

## UI refinement, 19 December 2026

Member A approved these four changes after the redesign was seen in live Jira.

| Seen in live Jira | Change |
|---|---|
| "Engineering issue" sat higher than the other facts | All facts share one line |
| Extra space between lines in the cards | Spacing now comes only from the panel's own layout |
| Version numbers were larger than the text around them | "Reported version" uses one small size, in semibold |
| "Flagged" was listed before "Affects versions" | The native `versions` field is listed first. With several candidates, nothing is preselected |

The first two had one cause. Jira adds a top margin to every paragraph that is not the first item in its container. Each `Text` that can follow another item now sits in its own `Box`. Adding that margin to the local preview reproduced the live layout.

Verdicts, request order, evidence times, reported versions, recurrence warnings, the contract and permissions are unchanged.

| Check | Result |
|---|---|
| Logic tests | 82 of 82 pass |
| Render tests | 13 of 13 pass |
| ESLint on `src` and `tests` | Pass |
| The two new tests on the previous panel code | Both fail, as intended |
| Local preview at 320, 500, 700 and 900 pixels | Nothing overflows |
| Height of the six-request sample in that preview | 1433 to 1244 pixels at 700 wide, 2276 to 2180 at 320 wide |

### Live checks on the current development site

B ran these on 19 December 2026 on v2.6.0, the build with the redesign and the four fixes. They used BDE-1, its six linked requests and B's own account. No issue fields were changed for the tests.

| Check | Result |
|---|---|
| Opening BDE-1 shows only the start button | Pass |
| Field list: "Affects versions" is first and the box says "Choose one" | Pass |
| `versions` and `BDS` show "4 of 6 checked requests need follow-up" | Pass |
| All six requests show the expected status | Pass |
| Summary facts line up, cards have no extra gaps, and version text matches the text beside it | Pass |
| BDS-5 shows the recurrence warning and a red border | Pass |
| Draft reply for BDS-5 names Apex Payments and version 5.0 | Pass |
| An edited draft is still there after Refresh, with a later "Checked at" time | Pass |
| Narrow layout in a window 500 pixels wide: text wraps, nothing is cut off or overlaps | Pass |
| BDS-1, in the side pane and as a full page, shows no panel results from BDE-1 | Pass |
| Returning to BDE-1 from the BDS-1 page shows only the start button | Pass |

On a clean copy of 8492743, all 101 automated tests and ESLint passed.

### Remaining limits

- **Switching between two issues that both have the panel** was not tested live, because only BDE-1 has it. The render test "switching issues removes results and drafts" covers this and passes.
- **Screen readers** have not been tested, and dark theme contrast has not been measured.
- **Keyboard checks** did not include typing a field ID or project key by hand, following a request link, or changing pages.
- **"Checked at" can split across two lines** at some widths. This is cosmetic and stays unchanged, as agreed with Member A.
- **The production agent** was asked one question about one linked request. Larger sets were tested on the development site only.

## UI redesign, 19 December 2026

| Area | Change |
|---|---|
| Summary | One box with the follow-up count, a total per status in order of urgency, and the release facts |
| Recurrence | A warning above the list names each request, and its card has a red border |
| Cards | Request, customer and status share the first line. Version, status and last edit share the second |
| Next step | Highlighted, with the draft button beside it |
| Fix | `border.radius` is not a token in this UI Kit version, so `radius.medium` replaces it |

Data, verdicts, request order, the contract and permissions are unchanged.

Member A's panel changes are kept: "Reported version", "Last Jira edit", "Checked at" and both notes about what the evidence can and cannot show. When the data has no times, the panel leaves those labels out.

Conflicts with `feature/demo-readiness` were resolved by keeping B's `src/panel/` and `tests/ui/`, and Member A's version of everything else, including `docs/demo/SCRIPT.md`.

### Checks

| Check | Result |
|---|---|
| `npm ci` | Pass |
| Logic tests, including the agent and judge guide | 81 of 81 pass |
| Render tests | 12 of 12 pass |
| ESLint on `src` and `tests` | Pass |
| Local browser preview with Atlassian's components at 280, 320, 500, 700 and 1100 pixels | Nothing overflows |

In the preview, a six-request sample is 1260 pixels high at 700 pixels wide, down from 1512. At 320 pixels wide it is 2090, up from 1824, because it now shows the warning, totals and times. The preview is not live Jira.

### Live checks on the first development site

B ran these on 19 December 2026 on an earlier development site that is no longer used, on the build before the redesign. B's account could open BDE-1 but not the BDS project.

| Check | Result |
|---|---|
| Opening the issue shows only the start button | Pass |
| Without access to the support project, the panel shows 0 visible requests, "No linked requests found" and no customer details | Pass |
| Refresh returns the same result | Pass |
| Project key `BDS-1` is refused with a clear message | Pass |
| After results load, Tab moves to Refresh with a visible outline | Pass |
| Customer results, drafts, recurrence and issue switching | Not possible there. See the current site above |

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

## Not verified as of 18 December 2026

This list is kept for history. The [live results](#live-checks-on-the-current-development-site) above replace it where they overlap.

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
