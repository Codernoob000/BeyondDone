# BeyondDone | Three-minute recording script

## Before recording

Use only the fictional demo site. The [judge walkthrough](../judges/SETUP.md) is a separate, smaller exercise. Hide notifications, personal details and other tabs. Open BDE-1 and BDS-1 in separate tabs. Keep the agent ready in a fresh chat.

BDE-1 is Done. Affects versions are 4.0, 4.1 and 4.2. Fix version 5.0 is released. Check all six links and the three description fields below. Preserve the rest of each description. The keys here belong to our demo site.

| Key | Customer | Installed Software Version | Customer Confirmed Resolution | Opening result |
|---|---|---|---|---|
| BDS-1 | Acme Corporation | 5.0 | Awaiting confirmation | Awaiting confirmation |
| BDS-2 | Nova Technologies | 4.2 | No | Still affected |
| BDS-3 | Orbit Systems | Unknown | Unknown | Information required |
| BDS-4 | Zenith Retail | 5.0 | Yes | Customer confirmed |
| BDS-5 | Apex Payments | 5.0 | No | Investigate recurrence |
| BDS-6 | Vertex Solutions | 4.1 | No | Still affected |

The last recorded state already has Acme confirmed. For a repeatable take, save the original BDS-1 description first. In the fictional fixture only, change its existing answer from Yes to Awaiting confirmation. Keep the narrative consistent. Save and refresh. Expect 1 confirmed, 5 follow-up and 0 unreadable. Never append a second answer. Restore the original after rehearsal. If editing is unavailable, use the current 2/4 state, skip the edit and show the contrast between Zenith and Apex instead.

## Recording cues

**0:00-0:20 | Show BDE-1, Done, version 5.0 and the links**

"Checkout payments failed after authorization. Engineering shipped a fix in 5.0 and closed the bug. Six support requests are linked. If you were on support today, who would you call first?"

**0:20-0:45 | Open BeyondDone and show the headline**

If prompted, choose Check customer impact, the populated Affects versions field and BDS, then Check requests.

"One request confirms the fix. Five need follow-up. That includes people we still need to hear from. The panel compares the versions on this bug with what each customer reported in Jira."

**0:45-1:10 | Pause on BDS-4 and BDS-5 side by side in the list**

"Zenith and Apex both report version 5.0. Zenith says checkout works. Apex still sees failures. That's our first call. We need to find out whether the original defect has returned or something else is happening."

**1:10-1:35 | Open Draft reply for BDS-5**

"Here's the follow-up I'd send to Apex. It asks for reproduction steps, the error message, timing and environment. I can edit the draft here. Sending it stays in my hands."

**1:35-2:05 | Ask Rovo using BeyondDone Resolution Review**

> Which requests need follow-up for BDE-1, and who should support contact first?

"Rovo puts Apex first. Nova and Vertex report failures on affected versions. Orbit hasn't supplied a version. Acme has upgraded and we're waiting for a retest. Those are four different support decisions."

**2:05-2:40 | Save Acme's confirmation, return to BDE-1 and click Refresh**

Replace the existing line with `Customer Confirmed Resolution: Yes`. Keep version 5.0. Leave both statuses unchanged.

"Acme just reported that checkout works. Watch the count after I save their answer and refresh. Two requests now have confirmation. Four need follow-up. The bug stayed Done the entire time."

**2:40-3:00 | Hold on the updated headline**

"BeyondDone runs in Jira on Forge. It reads requests I can access. It can't inspect a customer's installation. It shows what customers reported, what we still need to learn and who needs help next."

## Rovo rehearsal prompts

Use a fresh check after the edit. Compare facts, since phrasing can vary.

- "Check BDE-1 again. How many requests have confirmation?" Expect BDS-1 and BDS-4, four follow-ups and zero unreadable on this page.
- "For BDE-1, why investigate BDS-5 before BDS-2?" Look for a failure on released 5.0 versus affected 4.2. The root cause remains open.
- "When did Acme confirm the fix for BDE-1?" Confirmation time is unavailable. A Jira edit and the lookup time answer different questions.

If asked for configuration, supply `versions` and `BDS`. Keys alone are expected without approved labels. If counts differ, verify saved descriptions, visibility, selected project and page before recording. If Rovo is unavailable, show the panel and record the agent separately when accessible. Never present scripted output as live.

## Independent installation rehearsal

- [ ] Record the candidate commit and deployed environment. Confirm the installation link targets the intended build before sharing.
- [ ] Have a second administrator use a separate test site and the [quick check](../judges/SETUP.md#quick-check---one-bug-one-request-three-outcomes) without demo settings or coaching.
- [ ] Verify the permission prompt and open the panel with the new site's own issue keys.
- [ ] Check 4.2/No, 5.0/No and 5.0/Yes in sequence. Expect Still affected, Investigate recurrence and Customer confirmed.
- [ ] If Rovo is available, compare its results with each refresh. Record missing access separately from incorrect results.
- [ ] Verify opening a draft leaves the request unchanged. Check a restricted viewer cannot see protected request details.
- [ ] Record site alias, date, build, observed counts and blockers. Remove private identifiers from screenshots and check video playback and submission links as a reviewer.

## Devpost draft

### BeyondDone

**The bug is Done. Whose checkout still fails?**

### Inspiration

Two customers can report the same software version and have opposite experiences. A support lead looking at a closed engineering bug has to piece that story together across linked tickets. We wanted the next call to be obvious.

### What it does

BeyondDone brings customer reports into the Jira issue. In our six-request demo, Zenith reports success on 5.0 while Apex reports another failure on the same release. The panel explains why Apex deserves investigation and prepares a reply asking for the details an engineer needs. Support can also ask the BeyondDone Resolution Review agent in Rovo for a prioritized list.

### How we built it

A Forge UI Kit panel and a read-only Rovo action share the same classification rules. They compare exact reported versions and explicit answers in structured Jira descriptions with affected versions and released fixes. Rovo summarizes the results. The app requests `read:jira-work` and reads as the viewer. Drafts stay under human control.

### The hardest part

An upgrade announcement can sound like a successful retest. A crossed-out answer can reverse the meaning of a report. We added tests for conflicting fields, formatting and missing evidence. We also separate the time of a lookup from the last Jira edit. Neither tells us when a customer confirmed a fix.

### What we learned

In our demo, changing one answer moved the follow-up count from five to four without changing either Jira status. Three requests reported failures and one lacked information. That distinction helps support choose between an investigation, upgrade guidance and a simple question.

### Limits and next steps

Each page covers up to ten visible requests. Counts represent requests and may include multiple reports from one customer. BeyondDone relies on structured customer reports and cannot independently verify installations. Next we want to test the setup with more teams and learn which request formats they already use.
