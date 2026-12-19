# Set up and try BeyondDone

BeyondDone adds a panel to Jira issues. Open a finished bug, and the panel shows which linked support requests still need follow-up, the evidence for each one and a next step.

This guide starts from an empty Jira site and uses fictional data.

## Before you start

You need:

- A Jira Cloud site where you are an administrator
- The BeyondDone installation link from our submission page
- One project for engineering bugs and one for support requests

Either project can be any Jira project that supports linked issues. The examples use `PAY` for engineering and `SUP` for support. Your keys can be different.

BeyondDone asks for one permission, `read:jira-work`. It reads Jira as the person viewing the panel, so it shows only what that person can already see. It does not change issues or send messages.

## 1. Install the app

1. Open the installation link and choose your Jira site.
2. Review the permission and select the install button.
3. Check that BeyondDone appears in your site's list of installed apps.

## 2. Create the versions

In the engineering project, open **Releases** and create these versions. If you don't see **Releases**, turn it on in the project's feature settings.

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

Select the **Draft reply** button on any request. Edit the text, then copy it into the request yourself. BeyondDone does not send or save drafts. Closing the panel discards them.

## If something looks wrong

| What you see | What to do |
|---|---|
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
- It runs only when you select a button. Settings last until you close the panel.
