# BeyondDone · Two-member implementation and release plan

**Codegeist 2026 · Apps for Software Teams · 17–22 December 2026 · IST**

A support lead opens a completed engineering bug, sees which open requests still need help, checks the evidence and prepares the right response. A judge should be able to change a version and see the decision change without redeploying the app.

## How to start in Codex

**Fast path for both people.** Open the existing BeyondDone project in Codex. Attach the complete master Markdown document to the session, then send only `I am Member A` or `I am Member B`. The role sections below contain the implementation prompts. If the user supplies only a role after attaching this plan, execute the corresponding prompt with the shared rules and contract. If the local clone has no committed baseline, help A finish setup first. B needs the same committed source. A document alone cannot supply the app code or account access.

**Starting today with no first commit?** A can attach this document in the actual project root and send only “I am Member A”. Use the first-run rule below. B works from a copy of that baseline, with this same attachment if the installer was skipped. GitHub sharing is still a separate human step. The installer is optional for attachment-based sessions.

**Recommended for repeated sessions.** Rithvik installs the ZIP kit once in the existing repository, commits it with the baseline and shares the private repo. The installer places a short dispatcher at the beginning of the existing AGENTS.md and keeps the original Forge guidance. Open the repo root in a fresh Codex session after setup. Each teammate then types just their role, even without the attachment. In clients that do not load repository instructions, attach the complete master document. Never run both coding sessions in the same folder.

| Person | First message | Files and outcome |
|---|---|---|
| Member A · Rithvik | I am Member A | Jira reads, classification, configuration, tests and eventual wiring |
| Member B · teammate | I am Member B | Panel, accessible interactions, fixtures, judge setup and demo |
| A after both PRs | Member A, integrate | Wire exports, test one combined build and prepare deployment |
| Either in a fresh session | Review only | Read-only independent challenge against acceptance cases |

## Baseline and scope

The panel read BDE-1 as Done on the team's Jira site. Structured affected releases were 4.0, 4.1 and 4.2. The released fix was 5.0. Acme needed confirmation, Nova still reported failure, and Orbit lacked a version. Those three live examples establish core feasibility. The app currently reads up to ten linked requests, uses a hardcoded project prefix and field ID, and parses labeled text inside ADF descriptions. Neither Rovo access nor a fresh external installation has been proven.

**Release priority** — portable setup, trustworthy classifications, evidence and next actions, recovery from missing data, and independent reproduction. Do not spend the remaining days on a separate website, dependency graph, background automation or automated customer messages. Use AI coding agents to build and review the product. The baseline product is deterministic. Treat ₹0 as a goal and check Forge usage daily. No paid AI calls or trial activation.

## One-time Git setup · A only

At inspection the local repository was on master with no commits or remote. Recheck before starting. Preserve the existing application and its registration. Do not create a new Forge app. For an existing shared repository skip initialization, branch renaming, new remote creation and initial tagging. Install the kit on a clean setup branch instead and review its diff.

1. Extract the archive into an empty folder outside the app, for example `C:\Users\Lenovo\Downloads\BeyondDone-Codex`. Make sure install.cjs is directly inside that folder. Review the installer. It copies the beyond directory and prepends instructions to AGENTS.md. It never stages, commits, uploads or deploys.
2. In PowerShell run the following. If the ZIP was extracted elsewhere, adjust only the installer path. To let Codex handle the local baseline, open the project root in a fresh session after this step, type “I am Member A”, then skip the manual commit steps once the feasibility-pass tag exists.

```powershell
Set-Location 'C:\Users\Lenovo\BeyondDone'
git status --short --branch
git remote
node "$HOME\Downloads\BeyondDone-Codex\install.cjs"
node beyond/check.mjs A
node beyond/check.mjs B
```

3. On the confirmed fresh repo only, review the baseline. Add `src/frontend/index.backup.jsx`, `.env` and `.env.*` to .gitignore if absent. Keep node_modules and .forge ignored. Never stage tokens, exported tickets, customer data or local credentials. Use explicit paths. The generated README currently describes Hello World and has trailing whitespace. Replace that stale introductory sentence with “BeyondDone checks linked support requests for evidence of customer resolution.” Remove trailing spaces, save, and review the change before staging. Stop if a command fails.

```powershell
git add -- .gitignore .eslintrc AGENTS.md README.md manifest.yml package.json package-lock.json
git add -- src/index.js src/resolvers/index.js src/frontend/index.jsx src/frontend/classify.js beyond
git diff --cached --check
git diff --cached --stat
git diff --cached
```

Review any whitespace notices. Inspect all additions for sensitive data. Then create the first commit and tag. If Git requests identity, configure your own name and verified email for this repository only.

```powershell
git commit -m "Baseline working BeyondDone panel and two-person Codex workflow"
git branch -m main
git tag -a feasibility-pass -m "Three live customer cases passed on BDE-1"
```

4. Create an empty private GitHub repository named BeyondDone, without any starter files. Use its actual HTTPS clone address. The following commands are for the owner to run after review. Invite the teammate with repository write access. Keep the repo private unless the team explicitly decides otherwise.

```powershell
$repoUrl = Read-Host 'Paste the empty private repository HTTPS clone URL'
git remote add origin $repoUrl
git push -u origin main
git push origin feasibility-pass
```

5. B accepts the repository invitation and runs the following from a folder that does not already contain BeyondDone. B does not run forge create. Local unit tests require no Atlassian token. If B needs a separate live dev environment, A adds B as a Forge app contributor with only needed access. Each signs in separately. Keep the shared development deployment under A's control.

```powershell
$repoUrl = Read-Host 'Paste the shared private repository HTTPS clone URL'
git clone $repoUrl BeyondDone
Set-Location BeyondDone
npm ci
node beyond/check.mjs B
```

6. Open each checkout in a fresh Codex coding session. A types “I am Member A”. B types “I am Member B”. The agent should inspect Git, start its feature branch, implement its own work and test it. No need to paste prompts from both roles. The check script verifies presence of the kit and fixture, not AI execution or an authenticated deployment.

## Daily Git workflow

| Branch | Owner | Merge requirement |
|---|---|---|
| main | A coordinates | Working app only. No direct feature pushes. |
| feature/evidence | A | Loader, classifier, configuration, isolation tests. B checks field portability. |
| feature/panel | B | Component and judge guide. A reviews evidence and state handling. |
| integration/live-panel | A | Merge only after both exports exist, live refresh passes and B signs off. |

Use one PR per coherent slice. Start from the shared main branch. The role agents handle local branch setup. If doing it manually on a clean clone, use `git switch main`, `git pull --ff-only origin main`, then `git switch -c feature/evidence` for A or `git switch -c feature/panel` for B. For an existing branch omit -c. Never run both branch commands in the same worktree.

Before each PR, while on your own clean committed branch, synchronize with the latest shared base. Where the repo already uses another default branch, substitute its name for main.

```powershell
git status --short --branch
git fetch origin
git merge origin/main
git diff --check origin/main...HEAD
git diff --stat origin/main...HEAD
git log --oneline origin/main..HEAD
```

If merging conflicts, stop and inspect `git status`. The owner of the conflicted file resolves it with the other teammate, tests the merged behavior and stages only the resolved files. Use `git merge --continue` to finish, or `git merge --abort` to abandon that merge if started clean. Never force-push or discard unrelated changes.

For local work inspect `git diff` and untracked files, stage explicit paths and review `git diff --cached` before committing. Example commit subjects are “Handle ambiguous version evidence” and “Explain each request's next action”. After the owner approves the push, run `git push -u origin HEAD` from the feature branch. Open a PR targeting main and request the other teammate. Do not merge with unresolved blockers. Squash merge completed PRs. For follow-up changes use a fresh branch from current main.

**PR body to copy**

```text
Owner and scope
Paths changed
What a judge can now do
Tests actually run and output
Live evidence or outstanding manual steps
Customer privacy and permission changes
Known limitations and rollback step
Reviewer decision and remaining blockers
```

**Continuous checks.** A owns optional CI on pull requests. With GitHub Actions available and the team approving the usage, use a read-only contents token, Node 24, npm ci, lint and the committed Node test suites. Never expose Forge tokens to CI. Keep deployment separate. Without Actions, include local command output in the PR and have the other person rerun it. Do not count a missing test suite as a pass.

**Integration and rollback.** After both PRs merge, A starts a new session with “Member A, integrate”. Use the integration branch for development testing. Tag a reviewed working main commit release-candidate-1 after B verifies it. For a regression, create a rollback branch and revert the offending squash commit with git revert. Re-run tests, review and deploy the corrected commit to the affected environment. For diagnosis, open feasibility-pass in a separate worktree. Never overwrite teammates' Git history.

## Delivery calendar

| Date · IST | A | B | Evidence to close the day |
|---|---|---|---|
| Dec 17 | Baseline, loader interface and first tests | Independent clone, fixture panel and state tests | Two branches, shared contract, both offline checks |
| Dec 18 | Mapping, real reads, pagination, rules | Evidence rows, drafts, setup and retry | Two independently reviewable PRs |
| Dec 19 | Integrate and deploy development build | Exercise the mutation and failure cases | Witnessed three decisions and live update |
| Dec 20 | Fix setup gaps, prepare reviewed production candidate | Fresh admin installation rehearsal and guide | Installation link and reproducible scenario |
| Dec 21 | Fix blockers and freeze code | Record English walkthrough and prepare Devpost | Clean install, three-minute demo, independent review |
| Dec 22 | Confirm installed release and availability | Check links and submit together by 8 PM | Submission receipt and working link |

Meet twice daily for ten minutes. Share commit, test result, blocker and next handoff. If delayed, cut drafts and optional Rovo first. Keep installation, live data, evidence, uncertainty handling and the demonstration.

## Deployment and judging

A runs checks from the repository root. Use the tested CLI combination below. Run lint and each implemented suite. Do not interpret a missing suite as a pass.

```powershell
Get-Location
npm run lint
$tests = Get-ChildItem tests -Recurse -File -Filter '*.test.mjs' | Select-Object -ExpandProperty FullName
if (-not $tests) { throw 'No test files found' }
node --test $tests
npx -y --package=node@24 --package=@forge/cli@16.2.0 forge lint
```

Only after all checks pass and A approves, A can run `npx -y --package=node@24 --package=@forge/cli@16.2.0 forge deploy --environment development --non-interactive`. The existing dev installation is already present. If access scopes or egress change, review the reason and upgrade the affected installation explicitly. Never paste credentials into Codex. If the grey bars recur, look for a failed iframe document and verify its actual host before changing DNS.

For release, A reviews the exact commit and explicitly authorizes production. Deploy that commit to production using the same deploy command with environment production. In Developer Console choose Distribution and external Sharing. Copy the installation link for a test-site admin. Check that a new admin can install and configure from the guide. Keep the link working during judging. Avoid enabling licensing or submitting the same app for Marketplace review before preserving link eligibility. A development-site issue URL is insufficient.

**Judge guide.** Set up one bug with affected 4.0, 4.1 and 4.2, released fix 5.0 and unreleased 5.1. Link three open requests using relates to. Put one label per line in the descriptions. Use these fictional values.

```text
Customer: Acme Corporation
Installed Software Version: 5.0
Previous Software Version: 4.2
Customer Confirmed Resolution: Awaiting confirmation

Customer: Nova Technologies
Installed Software Version: 4.2
Customer Confirmed Resolution: No

Customer: Orbit Systems
Installed Software Version: Unknown
Customer Confirmed Resolution: Unknown
```

**Demo outline.** 0:00–0:25 show the closed engineering issue and ask who still needs help. 0:25–1:10 run the check and explain three decisions. 1:10–2:10 update a copy of Nova from 4.2/No to 5.0/No and then Yes. Rerun between changes. 2:10–2:40 show uncertainty and an evidence-backed next step. 2:40–3:00 explain Forge, permissions and limitations. Record only shipped features. Use synthetic data and remove private details.

**Optional Rovo experiment.** Only after every core gate is green and access and costs are verified, A may propose a separate read-only agent that drafts a reply from one authorized request. B tests missing evidence and instructions embedded in a ticket. One unsupported assertion, added cost, or risk to submission means defer the feature. No bonus claim unless a qualifying integration works and is demonstrated.

Submit an English description, explanation of the Forge integration, installation link and complete setup guide, chosen category, supported bonus evidence if any and a public YouTube demo under five minutes. Deadline is 23 December 2026 at 1:30 AM IST. The 8 PM team target on 22 December provides a 5½-hour buffer.

[Official rules](https://codegeist2026.devpost.com/rules) · [Forge distribution](https://developer.atlassian.com/platform/forge/distribute-your-apps/) · [Pricing](https://developer.atlassian.com/platform/forge/forge-platform-pricing/) · [Codex instructions](https://developers.openai.com/codex/guides/agents-md/)
