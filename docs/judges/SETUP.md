# Set up and try BeyondDone

BeyondDone adds a panel to Jira issues. Open a finished bug, and the panel shows which linked support requests still need follow-up, the evidence for each one and a next step.

Use fictional data in a test site. For the shortest walkthrough, complete the installation and **Quick check** below. Sections 2–8 are a separate, optional three-request exercise.

## Before you start

You need:

- A Jira Cloud site where you are an administrator
- The BeyondDone installation link provided by the team
- One project for engineering bugs and one for support requests

On an empty site, create a company-managed Jira Software Kanban space for engineering and a separate support space (Jira Service Management General service management, or a second Jira space). Use an account that can create, edit, link and read work in both and manage engineering releases. The examples use `PAY` and `SUP`. Substitute your actual keys throughout. The optional agent check requires access to Rovo.

BeyondDone asks for one permission, `read:jira-work`. It reads Jira as the person viewing the panel, so it shows only what that person can already see. It does not change issues or send messages.

## 1. Install the app

1. Open the installation link and choose your Jira site.
2. Review the permission and select the install button.
3. Check that BeyondDone appears in your site's list of installed apps.

## Quick check — one bug, one request, three outcomes

1. In engineering, open **Releases**. If it is hidden, select **+** in the space navigation, choose **Releases**, then **Add to navigation**.
   - Create versions `4.2` and `5.0`. If a new version is missing from the list, reload the page.
   - Open `5.0` and change its stage from **Planned** to **Release**. Clear **Create release notes**, which is selected by default, and confirm. Check that `5.0` now shows **Released**. A release date alone is insufficient.
2. Create a bug named **Checkout fails after payment authorization**. The create window may start on Epic, so set the work type to **Bug**. Set the Jira fields **Affects versions** to `4.2` and **Fix versions** to `5.0`. If you don't see them on the bug, select **Show more details** in its Details section. Mark the bug **Done**. Note its key.
3. In support, create **Checkout failure at Cedar Market** as a task or support request, not an epic. Leave it open. Paste these three plain-text lines into its description.

```text
Customer: Cedar Market
Installed Software Version: 4.2
Customer Confirmed Resolution: No
```

4. On the bug, select **Add linked work item → Add existing → relates to**, choose the support request and confirm the link. Check that the request is now listed under **Linked work items**.
5. Open **BeyondDone** from the bug's apps menu. Select **Check customer impact**, choose the populated **Affects versions** field (`versions`) and your support key, then **Check requests**. Verify that the panel shows affected version 4.2 and released fix 5.0.
6. In another tab, edit the support description as shown below. Save each edit and click **Refresh** inside BeyondDone. Leave both Jira statuses unchanged.

| Support description | Expected panel label | Follow-up | Confirmed |
|---|---|---|---|
| Original 4.2 and No | Still affected | 1 | 0 |
| Replace 4.2 with 5.0, keep No | Investigate recurrence | 1 | 0 |
| Keep 5.0, replace No with Yes | Customer confirmed | 0 | 1 |

Here **No** means the customer explicitly reports continued failure. For an unanswered retest, use **Awaiting confirmation** instead.

### Compare with Rovo

At each stage, open **Ask Rovo**. Select the agent name at the top of the chat, which is **Rovo** at first, search for `BeyondDone` and choose **BeyondDone Resolution Review**. Start a new chat and ask “Which requests need follow-up for PAY-1, and why?” Replace PAY-1 with your bug key. Compare the ticket key, outcome and counts with the panel. A reported failure on 5.0 warrants investigation. It does not establish the root cause.

If Rovo asks for settings, provide the exact field ID and project key selected in the panel. Automatic selection assumes a populated native versions field and one external linked project. Check the project in the response. For multiple linked projects or custom fields, specify both settings explicitly.

Rovo uses ticket keys by default. Only operator-approved matching labels appear in the demo, and only supported numeric version strings are passed to the agent. No demo name configuration is needed to test the outcomes. **Checked at** is the lookup time. **Last Jira edit** may refer to an unrelated change. Neither establishes customer confirmation time.

Stop here for the quick check. To run the extended exercise, reuse existing versions and create a separate bug so the counts below stay independent.

## 2. Create the versions

In the engineering project, open **Releases** and create these versions. Step 1 of the quick check explains how to show **Releases** and release a version. In a team-managed project, turn on Releases in the project's feature settings.

| Version | State |
|---|---|
| 4.0, 4.1, 4.2 | Any state |
| 5.0 | Released |
| 5.1 | Unreleased |

## 3. Create the bug

Create a bug in the engineering project:

- **Summary:** Payment fails at checkout
- **Affects versions:** 4.0, 4.1 and 4.2
- **Fix versions:** 5.0 and 5.1
- **Status:** Done

**If your project has no "Affects versions" field,** create a checkbox custom field with the options `4.0`, `4.1` and `4.2`. Add it to the bug's screen and select all three options. The field can have any name.

## 4. Create three support requests

Create three issues in the support project and leave them open. Copy each block into the description, with one label per line.

**Request 1: Acme Corporation**

```text
Customer: Acme Corporation
Installed Software Version: 5.0
Previous Software Version: 4.2
Customer Confirmed Resolution: Awaiting confirmation
```

**Request 2: Nova Technologies**

```text
Customer: Nova Technologies
Installed Software Version: 4.2
Customer Confirmed Resolution: No
```

**Request 3: Orbit Systems**

```text
Customer: Orbit Systems
Installed Software Version: Unknown
Customer Confirmed Resolution: Unknown
```

Rules for the description:

- Keep the labels at the top, as plain text.
- Put any other notes below them, as plain text, after a blank line. Screenshots, link previews, mentions and emoji in the description make the request show "Information required".
- Version names must match Jira exactly. `5.0` and `v5.0` are different.
- For the last label, use `Yes`, `No`, `Unknown` or `Awaiting confirmation`.

## 5. Link the requests

On the bug, link each support request with the **relates to** link type. Either direction works. Other link types are ignored.

## 6. Run the check

1. Open the bug. If the BeyondDone panel is not visible, open it from the issue's apps menu.
2. Select **Check customer impact**.
3. Confirm the affected versions field and the support project. If there is more than one possible field, choose the one you filled in.
4. Select **Check requests**.

You should see "3 of 3 checked requests need follow-up" and these results:

| Customer | Installed version | Result |
|---|---|---|
| Acme Corporation | 5.0 | Awaiting confirmation |
| Nova Technologies | 4.2 | Still affected |
| Orbit Systems | Unknown | Information required |

The bug is Done in all three cases.

## 7. Change the evidence

Edit Nova's description, save it, then select **Refresh** in the panel. The bug stays Done throughout.

| Installed version | Confirmed resolution | Expected result |
|---|---|---|
| 4.2 | No | Still affected |
| 5.0 | No | Investigate recurrence |
| 5.0 | Yes | Customer confirmed |

These changes should never show "Customer confirmed":

| Change to Nova's description | Expected result |
|---|---|
| Version 5.0 and Yes, plus a second line `Installed Software Version: 4.2` | Information required, because the entries conflict |
| Version 5.1 and Yes | Information required, because 5.1 is not released |
| Version 6.0 and Yes | Information required, because 6.0 is not listed on the bug |

## 8. Try a reply draft

Select **Draft reply** on a readable request. Edit the text and copy it to a local note. No message needs to be sent. BeyondDone does not send or save drafts. Closing the panel discards them.

## If something looks wrong

| What you see | What to do |
|---|---|
| **Releases** is missing from the engineering project | Select **+** in the space navigation, choose **Releases**, then **Add to navigation** |
| A new version is not in the list | Reload the page |
| Version 5.0 is not shown as the released fix | Change the stage of `5.0` to **Release**, then check that it is in the bug's **Fix versions** |
| The bug has no version fields | Select **Show more details** in the bug's Details section |
| Rovo does not list the agent | Search for `BeyondDone` in the agent menu. The short list shows only some agents |
| No fields or projects to choose | Enter `versions` or your custom field ID, and the support project key |
| No linked requests found | Check the support project key and that the links use **relates to** |
| A request unexpectedly says "Information required" | Check the label spelling, that versions match Jira exactly, and that the description is plain text |
| Request unavailable | Your account cannot read that request. Ask for access, then refresh |
| This issue is unavailable | Your account cannot read the bug, or it was removed |
| Jira is limiting requests | Wait until **Try again** is available, then select it |

## Limits

- Results rely on what customers reported. BeyondDone does not inspect installations.
- It counts requests, not customers. Two requests from one customer count as two.
- It shows ten requests per page.
- The panel checks on demand. Settings last until you close the panel. Ask the agent for a fresh check after changing a request.
