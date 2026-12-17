# Review only · Independent judge prompt

Act as a skeptical Codegeist judge. Work read-only. Inspect actual changes, invoke safe local tests in a scratch checkout when necessary and distinguish observed, simulated, inferred and pending evidence. No account changes, Forge deployment or external calls. Read the contract. Try every check below and report each as pass, fail or not run with a reason. For each defect give the smallest reproduction, expected/actual result, location, severity, owner and regression test. A and B fix their own work. Never approve a self-reported success without evidence.

| Scenario | Pass condition | Owner |
|---|---|---|
| Live baseline | Done bug, three open requests, three distinct correct decisions. No hardcoded rows. | Both |
| ADF | Split text nodes, nested paragraphs, hard breaks and previous 4.2 plus installed 5.0 give 5.0. Repeated conflicting versions or confirmations require more evidence. | A |
| Mutation | On a test copy try 4.2/No → 5.0/No → 5.0/Yes. Recheck each time. Expect Still affected → Investigate recurrence → Customer confirmed while engineering stays Done. | Both |
| Version semantics | 5.1 unreleased, unlisted 6.0, install Unknown or 5.0 both fixed and affected never show confirmed. Explicitly released older fix with Yes is eligible. | A |
| Setup | A different project key and custom field work without edits. Two candidate fields require a choice. Missing mapping opens setup. | Both |
| Links | Inward and outward work. Duplicate links collapse. Unrelated type and nonmatching project are excluded. Two requests from one customer count as two requests. | A |
| Partial data | One visible linked ticket returns 403 or 404. Others remain available. No inaccessible customer data. Denied parent clears old data. 429 produces controlled retry. | Both |
| Limits | 0, 1, 10, 11 requests produce truthful totals and next/previous behavior. Maximum three detail reads in flight. | Both |
| UI | Narrow and wide layout, text-only status clarity, repeat click, delayed response, issue change, draft privacy and keyboard operation. No mixed customer details. | B |
| Clean installation | Independent admin can install using the submitted link and reproduce the documented scenario. A second project is only a partial substitute. | B |
| Scope and cost | No Jira mutations, timers that poll, paid APIs, sensitive logs, extra scopes, public test data or secrets. | A |

**Release verdict.** Block shipping on a false confirmed outcome, leaked data, unusable install link, unhandled crash, nonfunctional live check or hardcoded test site dependence. Mark untested gates as pending. Report five separate 0–20 assessments for implementation, design, impact, originality and presentation, each with evidence and one improvement. Do not give an aggregate if essential live evidence is missing. End with one go/no-go recommendation and the highest priority fix.
