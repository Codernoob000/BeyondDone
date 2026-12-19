// Pure display logic for the impact panel.
//
// Nothing here imports Forge, so every rule can be tested with Node alone.
// The data layer decides each verdict. This file only words and formats it,
// and must never recompute or upgrade a verdict.

export const PAGE_SIZE = 10;

// Lozenge appearances add color, but the label always carries the meaning.
// The order is most to least urgent, and the status totals follow it.
const VERDICTS = {
  RECURRENCE: { label: 'Investigate recurrence', appearance: 'removed' },
  AFFECTED: { label: 'Still affected', appearance: 'removed' },
  REVIEW: { label: 'Review customer evidence', appearance: 'new' },
  NEEDS_INFO: { label: 'Information required', appearance: 'moved' },
  AWAITING: { label: 'Awaiting confirmation', appearance: 'inprogress' },
  CONFIRMED: { label: 'Customer confirmed', appearance: 'success' },
  UNAVAILABLE: { label: 'Request unavailable', appearance: 'default' }
};

// Object.hasOwn stops inherited names such as "toString" from matching.
// An unexpected value is shown as unrecognized, never as a positive outcome.
export function describeVerdict(verdict) {
  return Object.hasOwn(VERDICTS, verdict)
    ? VERDICTS[verdict]
    : { label: 'Unrecognized result', appearance: 'default' };
}

const text = value => (typeof value === 'string' ? value.trim() : '');
const listOrNone = items => (items.length ? items.join(', ') : 'None recorded');
const plural = (count, word) => count + ' ' + word + (count === 1 ? '' : 's');

const ISSUE_KEY = /^[A-Z][A-Z0-9_]*-\d+$/;

function displayUtc(value) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value)) ||
      new Date(value).toISOString() !== value) return null;
  return value.slice(0, 16).replace('T', ' ') + ' UTC';
}

export function rowView(row) {
  const verdict = describeVerdict(row.verdict);
  const base = {
    ticketKey: row.ticketKey,
    // Only link well-formed keys. The path is relative to the viewer's site.
    href: ISSUE_KEY.test(row.ticketKey) ? '/browse/' + row.ticketKey : null,
    label: verdict.label,
    appearance: verdict.appearance,
    isRecurrence: row.verdict === 'RECURRENCE'
  };
  // Use fixed wording for an unreadable request. Even if a caller passes
  // customer details by mistake, they must not reach the screen.
  if (row.verdict === 'UNAVAILABLE') {
    return {
      ...base,
      isUnavailable: true,
      canDraft: false,
      evidence: 'This request could not be read with your access.',
      nextAction: 'Check your access to this request, then refresh.'
    };
  }
  return {
    ...base,
    isUnavailable: false,
    canDraft: Object.hasOwn(VERDICTS, row.verdict),
    customer: text(row.customer) || 'Unknown customer',
    supportStatus: text(row.supportStatus) || 'Unknown',
    installedVersion: text(row.installedVersion) || 'Unknown',
    lastEdit: displayUtc(row.requestUpdatedAtUtc),
    evidence: text(row.evidence) || 'No evidence was recorded.',
    nextAction: text(row.nextAction) || 'Review this request.'
  };
}

// Count requests, not customers. Two requests from one customer count twice.
export function summarize(result) {
  const unavailable = result.rows.filter(row => row.verdict === 'UNAVAILABLE').length;
  const confirmed = result.rows.filter(row => row.verdict === 'CONFIRMED').length;
  const checked = result.rows.length - unavailable;
  const followUp = checked - confirmed;
  // A page that holds every visible request does not need the qualifier.
  const isPartial = result.rows.length !== result.visibleCount;
  const scope = isPartial ? ' on this page' : '';

  let headline;
  if (checked === 0) headline = 'No requests' + scope + ' could be checked';
  else if (followUp === 0) headline = 'No follow-up needed for the ' + plural(checked, 'request') + ' checked' + scope;
  else headline = followUp + ' of ' + plural(checked, 'checked request') + scope +
    (followUp === 1 ? ' needs' : ' need') + ' follow-up';
  return { headline, scope, followUp, confirmed, unavailable, statuses: countStatuses(result.rows) };
}

// One total per status on this page. Statuses with no requests are left out.
function countStatuses(rows) {
  const counts = new Map(Object.values(VERDICTS).map(({ label, appearance }) => [label, { label, appearance, count: 0 }]));
  for (const row of rows) {
    const { label, appearance } = describeVerdict(row.verdict);
    if (!counts.has(label)) counts.set(label, { label, appearance, count: 0 });
    counts.get(label).count++;
  }
  return [...counts.values()].filter(status => status.count > 0);
}

export function pagination(result) {
  const { page, visibleCount, hasMore, rows } = result;
  const start = page * PAGE_SIZE;
  const lastPage = Math.max(0, Math.ceil(visibleCount / PAGE_SIZE) - 1);
  return {
    isNeeded: page > 0 || hasMore,
    range: rows.length
      ? 'Requests ' + (start + 1) + '–' + (start + rows.length) + ' of ' + visibleCount
      : 'No requests on this page · ' + visibleCount + ' visible in total',
    // Links can be removed between reads, so go back to a page that exists.
    previousPage: page > 0 ? Math.min(page - 1, lastPage) : null,
    nextPage: hasMore ? page + 1 : null
  };
}

export function resultView(result) {
  const rows = result.rows.map(rowView);
  return {
    issueKey: result.issueKey,
    checkedAt: displayUtc(result.checkedAtUtc),
    engineeringStatus: text(result.engineeringStatus) || 'Unknown',
    affectedVersions: listOrNone(result.affectedVersions),
    releasedFixes: listOrNone(result.releasedFixes),
    visibleCount: result.visibleCount,
    isEmpty: result.visibleCount === 0,
    summary: summarize(result),
    pages: pagination(result),
    rows,
    recurrences: rows.filter(row => row.isRecurrence),
    hasEditTimes: rows.some(row => row.lastEdit)
  };
}

const isStringList = value => Array.isArray(value) && value.every(item => typeof item === 'string');

// Check that the rows, the total and hasMore all describe the same page.
function isConsistentPage({ rows, visibleCount, hasMore }, page) {
  const start = page * PAGE_SIZE;
  // Past the last request this is zero. That is valid, because links can be
  // removed between reads while the viewer is on a later page.
  const expectedRows = Math.max(0, Math.min(PAGE_SIZE, visibleCount - start));
  const uniqueKeys = new Set(rows.map(row => row.ticketKey));
  return rows.length === expectedRows && uniqueKeys.size === rows.length &&
    hasMore === (start + PAGE_SIZE < visibleCount);
}

// Reject a malformed page instead of showing totals that might be wrong.
export function isValidResult(result, issueKey, page) {
  return Boolean(result) && result.issueKey === issueKey && result.page === page &&
    isStringList(result.affectedVersions) && isStringList(result.releasedFixes) &&
    Array.isArray(result.rows) && result.rows.every(row => text(row?.ticketKey)) &&
    Number.isSafeInteger(result.visibleCount) && result.visibleCount >= 0 &&
    isConsistentPage(result, page);
}

// The data layer tags failures with a code. Never show error.message, because
// it could carry server text or restricted details.
const ERRORS = {
  SETUP: {
    title: 'Check your settings',
    message: 'Jira could not use this field or project for this issue. Check both settings and try again.'
  },
  DENIED: {
    title: 'This issue is unavailable',
    message: 'It may have been removed, or your Jira account may not have access to it.'
  },
  RATE_LIMIT: {
    title: 'Jira is limiting requests',
    message: 'Nothing was changed. Try again shortly.'
  },
  NETWORK: {
    title: 'Could not reach Jira',
    message: 'Check your connection and try again.'
  },
  BAD_DATA: {
    title: 'Jira returned incomplete data',
    message: 'No results are shown because they could be wrong. Try again, or ask a Jira administrator to check this issue.'
  }
};

export function describeError(error) {
  const code = Object.hasOwn(ERRORS, error?.code) ? error.code : 'NETWORK';
  const seconds = code === 'RATE_LIMIT' && Number.isSafeInteger(error.retryAfterSeconds) && error.retryAfterSeconds > 0
    ? error.retryAfterSeconds : 0;
  const wait = seconds < 120 ? plural(seconds, 'second') : plural(Math.ceil(seconds / 60), 'minute');
  return {
    code,
    title: ERRORS[code].title,
    message: seconds
      ? 'Nothing was changed. Jira asked for a wait of ' + wait + ' before trying again.'
      : ERRORS[code].message,
    retryAfterSeconds: seconds
  };
}

// Settings ------------------------------------------------------------------

// This select option reveals a text box. It can never be a real field ID.
export const MANUAL = '__manual__';

export function cleanChoices(discovered) {
  const usable = (items, key) => (Array.isArray(items) ? items : []).filter(item => text(item?.[key]));
  const fields = usable(discovered?.fields, 'id').map(item => ({ value: item.id, label: text(item.label) || item.id }));
  // Jira can list unrelated fields, such as "Flagged", before its own versions
  // field. Show that field first. The viewer still has to choose it.
  const isVersions = field => field.value === 'versions';
  return {
    fields: [...fields.filter(isVersions), ...fields.filter(field => !isVersions(field))],
    projects: usable(discovered?.projects, 'key').map(item => ({ value: item.key, label: text(item.label) || item.key }))
  };
}

// Always include the ID, because two Jira fields can share one name.
export function selectOptions(choices, manualLabel) {
  return [
    ...choices.map(({ value, label }) => ({ value, label: label === value ? value : label + ' (' + value + ')' })),
    { value: MANUAL, label: manualLabel }
  ];
}

// Suggest a value only when there is exactly one candidate. With two or more
// the viewer must choose. With none, go straight to manual entry.
export function initialChoice(choices, current) {
  if (current) {
    return choices.some(choice => choice.value === current)
      ? { choice: current, manual: '' }
      : { choice: MANUAL, manual: current };
  }
  if (choices.length === 1) return { choice: choices[0].value, manual: '' };
  return { choice: choices.length ? null : MANUAL, manual: '' };
}

export function validateSettings({ field, project }) {
  const chosen = ({ choice, manual }) => text(choice === MANUAL ? manual : choice);
  const affectedFieldId = chosen(field);
  const supportProjectKey = chosen(project).toUpperCase();
  const errors = {};
  if (!affectedFieldId) errors.field = 'Choose the field that lists affected versions.';
  else if (!/^(versions|customfield_\d+)$/.test(affectedFieldId)) {
    errors.field = 'Enter "versions" or an ID such as customfield_12345.';
  }
  if (!supportProjectKey) errors.project = 'Choose the project that holds support requests.';
  else if (!/^[A-Z][A-Z0-9_]*$/.test(supportProjectKey)) {
    errors.project = 'Enter only the project key, such as SUP, without a hyphen or number.';
  }
  const isValid = !errors.field && !errors.project;
  return { errors, config: isValid ? { affectedFieldId, supportProjectKey } : null };
}
