# Demo script and submission text

Target length is 3 minutes. The limit is 5.

## Before recording

- Follow `docs/judges/SETUP.md` on a test site, using only the fictional data.
- Keep the bug in one tab and Nova's request, in edit mode, in another.
- Reset Nova to version 4.2 and No. Close the panel so it starts fresh.
- Hide bookmarks, notifications, account details and other projects.
- Run the whole sequence once. Record only what works in the installed build.

## Walkthrough

| Time | On screen | Say |
|---|---|---|
| 0:00 | The bug, with its Done status visible | "This payment bug is done. The fix shipped in 5.0. But three customers reported it. Which of them still need help?" |
| 0:15 | The three linked requests | "Jira shows that the requests are linked. To learn where each customer stands, a support lead has to open them one by one." |
| 0:25 | Select **Check customer impact**, confirm the settings, select **Check requests** | "BeyondDone runs inside the issue. I confirm which field lists affected versions and which project holds support requests. Nothing is tied to our site." |
| 0:45 | The three results | "One closed bug, three different situations. Acme has the fix but hasn't confirmed it. Nova is still on an affected version. Orbit never told us its version, so the panel asks for it instead of guessing." |
| 1:10 | Change Nova to 5.0 and No, then **Refresh** | "Nova upgrades, but the problem is still there. The bug is still Done, and the panel now warns that a released fix may not have worked for this customer." |
| 1:35 | Change Nova to 5.0 and Yes, then **Refresh** | "Nova confirms it works. Only now does the panel say Customer confirmed." |
| 1:55 | Add a second line, `Installed Software Version: 4.2`, then **Refresh** | "What if the request contradicts itself? The panel stops trusting it and asks for information." |
| 2:15 | Open the draft reply for Orbit and edit one line | "Each request has a next step and a reply to start from. I review it and copy it myself. Nothing is sent automatically." |
| 2:40 | The full panel | "It's built on Atlassian Forge with UI Kit. It has one read-only permission and sees only what I can see. It relies on what customers report, and it says so." |
| 2:55 | The headline count | "Your bug is closed. BeyondDone shows you whether your customer's problem is." |

## If something fails while recording

- **A refresh shows the old result:** check that the description was saved, then refresh again.
- **Jira limits requests:** wait for **Try again**. Cut the wait from the video.
- **Any result differs from the guide:** stop and report it. Do not edit around it.

## Submission text

**Name:** BeyondDone

**Tagline:** Your bug is closed. Your customer's problem isn't.

**Category:** Apps for Software Teams

**The problem**

When a bug moves to Done, engineering has finished, but customers may not have. Some are still on an affected version. Some have the fix but never confirmed it works. Others never said which version they use. Jira links those requests to the bug, but someone still has to open each one to find out.

**What it does**

BeyondDone adds a panel to the Jira issue. For each linked support request it shows the customer's reported version, a clear result, the evidence behind that result and one next step. It can also prepare a reply for a person to edit and copy.

Results change with the evidence. If a customer upgrades but still reports the problem, the result changes from "Still affected" to "Investigate recurrence", even though the bug stays Done. If evidence is missing or contradictory, BeyondDone asks for information and does not assume the problem is solved.

**How it uses Forge**

BeyondDone is a native Jira issue panel built with Forge UI Kit. It reads Jira through the Forge bridge as the signed-in user, so existing Jira permissions apply. It requests one scope, `read:jira-work`. It has no external services, stores no customer data and makes no changes in Jira.

**How decisions are made**

Decisions come from fixed, testable rules, not an AI model. BeyondDone compares the reported version with the versions recorded on the bug. Only released versions count as a fix, and versions must match exactly.

**Limits**

Results depend on customer reports written in a set format. BeyondDone does not inspect installations. Each check runs only when a person starts it.
