# BeyondDone | Codegeist 2026

## Submission copy

**Tagline** | The bug is Done. Whose checkout still fails?

**Category** | Apps for Software Teams

**Bonus** | Best Agents - Rovo/Assignable agents

### The problem

When engineering closes a bug, support still has to find out who needs help. In our demo, Zenith and Apex both report version 5.0. Zenith says checkout works. Apex says it still fails. The same release calls for two different decisions.

### How it works

Open BeyondDone on the engineering issue. Its Jira panel compares structured reports in linked requests with affected versions and released fixes. Each card shows the evidence, a next step and a reply you can review and edit. The app never sends the reply. A warning flags failures reported on a released fix for investigation.

In our fictional six-request demo, two requests confirm success, three report failures and one lacks a version. Four need follow-up. When a customer retests, support can update the report and refresh the panel without changing either Jira status.

### Forge and Jira integration

We built a native Forge UI Kit issue panel and a Rovo agent. Both read Jira as the viewer and use the same classification rules. The app requests read:jira-work. It compares exact version labels, handles conflicting evidence and keeps unreadable requests separate. Each page covers up to ten visible requests. Reports cannot establish the actual installation or the time a customer confirmed a fix.

### Best Agents entry

Ask BeyondDone Resolution Review which requests need follow-up for the engineering issue. The rovo:agent module invokes the read-only check-impact action. The action returns structured evidence and decisions without raw descriptions. Rovo prioritizes the possible recurrence and explains why it deserves attention. The reviewer can open each request to check the evidence. Missing settings trigger clarification. An unavailable page produces a range message. Customer names are optional and the default agent report uses issue keys.

## Independent installation test | 20 December 2026

Use a separate Jira site with a site administrator. Use the shared installation link and [setup guide](../judges/SETUP.md). Do not reuse the development site's project keys or configure demo labels.

1. Confirm the link opens for the independent administrator. Select Jira and review the requested permission. Record the installed build.
2. Follow the one-request walkthrough. Confirm 4.2/No gives Still affected, 5.0/No gives Investigate recurrence and 5.0/Yes gives Customer confirmed. The bug stays Done.
3. Edit a draft and refresh unchanged evidence. Verify the edit survives and no comment appears. Switch between two issues with the panel enabled. Check that no draft or prior result leaks between them.
4. If Rovo is available, use the new bug key. Check the three outcomes and request page 2. Expect one available page. Treat issue keys without names as normal. Record unavailable Rovo access separately.
5. Test keyboard navigation and dark theme. Record the first confusing step, any errors, observed counts and whether help was needed. Use fictional data and remove personal details from screenshots.

## Before submitting

- Verify the installation link and the complete judge guide outside the owner's account. Paste the instructions into Devpost if the source repository is private.
- Record the [demo](../demo/SCRIPT.md) on the site shown in the video. Explain that names are enabled for the fictional demo. Use the current counts on screen.
- Publish the English demo on YouTube as Public. Aim for three minutes. Check audio and playback while signed out.
- Enter the installation and video links in the submission form. Verify team attribution, category and agent bonus. Check [official rules](https://codegeist2026.devpost.com/rules) before submitting.
