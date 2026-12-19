# BeyondDone privacy notice

BeyondDone Labs | Evaluation build RC1

## What the app reads and why

BeyondDone helps support teams review the outcome of a software fix. It uses the signed-in viewer's Jira permissions. During panel setup, Jira can return all visible fields of the engineering issue, including names and schemas. The selector uses field identifiers and labels and linked project keys. An impact check reads status, links, affected versions and fixes from the engineering issue. For matching linked requests it reads the description, status and last edit time. Descriptions may contain personal information. Include only information needed to assess the issue.

## What appears in results

The panel can display customer names, issue keys, reported versions, outcomes and timestamps. The Rovo action returns structured results including request keys, classifications, evidence explanations and recommended actions. It can include timestamps, supported numeric versions and customer names matching an operator-approved list. It omits raw descriptions. The list is empty by default. This filter applies to the action output only. Users can still type names or other personal information in chat.

## Storage and choices

BeyondDone keeps panel results and editable drafts in memory. Closing the panel can discard unsaved edits. The app does not send replies, write to Jira, maintain its own customer database or transmit issue content to a developer-operated server. Any configured label list is deployment configuration. Jira records, Rovo conversations and platform logs are governed separately by Atlassian and the organization's settings. See [Rovo Chat history controls](https://support.atlassian.com/rovo/docs/accessing-chat/).

Ask your Jira administrator to correct source records or review access. Use Rovo's chat controls to manage conversations. For app-specific concerns, ask your administrator to use the private channel through which they received the installation link. Keep personal information and ticket content out of public reports.
