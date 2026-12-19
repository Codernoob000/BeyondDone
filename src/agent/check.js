import { PAGE_SIZE, createLoader, linkedKeys, readIssue } from '../data/loader.js';

// Only operator-approved display labels and numeric release identifiers may
// accompany the controlled evidence. Never accept approval from a tool input.
function projectReport(row, labels) {
  const { ticketKey, verdict, evidence, nextAction } = row;
  const result = { ticketKey, verdict, evidence, nextAction };
  if (verdict === 'UNAVAILABLE') return result;
  if (row.requestUpdatedAtUtc) result.requestUpdatedAtUtc = row.requestUpdatedAtUtc;
  if (verdict === 'NEEDS_INFO' && evidence !== 'No installed build was reported.') return result;
  const label = labels.find(value => value === row.customer);
  if (label) result.customerLabel = label;
  if (typeof row.installedVersion === 'string' &&
      /^\d{1,5}(?:\.\d{1,5}){1,3}$/.test(row.installedVersion)) {
    result.reportedVersion = row.installedVersion;
  }
  return result;
}
const rank = ['RECURRENCE', 'AFFECTED', 'NEEDS_INFO', 'REVIEW', 'AWAITING', 'UNAVAILABLE', 'CONFIRMED'];
export async function checkImpact(payload, request, approvedLabels = '') {
  const { issueKey, page = 1 } = payload ?? {};
  let { affectedFieldId, supportProjectKey } = payload ?? {};
  const valid = (value, pattern) => typeof value === 'string' &&
    value.length <= 100 && value.trim() === value && pattern.test(value);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100000 ||
      !valid(issueKey, /^[A-Z][A-Z0-9_]*-\d+$/) ||
      (affectedFieldId !== undefined && !valid(affectedFieldId, /^(versions|customfield_\d+)$/)) ||
      (supportProjectKey !== undefined && !valid(supportProjectKey, /^[A-Z][A-Z0-9_]*$/))) {
    return { error: 'SETUP' };
  }
  try {
    // Reuse this invocation's parent snapshot. Never cache Jira data across viewers.
    let read = request;
    if (!affectedFieldId || !supportProjectKey) {
      const field = affectedFieldId ?? 'versions';
      const query = 'status,issuelinks,fixVersions,' + field;
      const issue = await readIssue(request, issueKey, query);
      const projects = [...new Set(linkedKeys(issue.fields).map(key => key.split('-')[0]))];
      const missing = [];
      if (!affectedFieldId && !issue.fields.versions?.length) missing.push('affectedFieldId');
      if (!supportProjectKey && (projects.length !== 1 || projects[0] === issueKey.split('-')[0])) {
        missing.push('supportProjectKey');
      }
      if (missing.length) return { issueKey, clarification: missing, projectOptions: projects.slice(0, 10) };
      affectedFieldId = field;
      supportProjectKey ??= projects[0];
      const parentPath = '/rest/api/3/issue/' + issueKey + '?fields=' + query;
      read = path => path === parentPath ? { ok: true, json: async () => issue } : request(path);
    }
    const result = await createLoader(read).loadImpact(issueKey, { affectedFieldId, supportProjectKey }, page - 1);
    // The first page is a valid empty result when there are no visible links.
    // Later pages can disappear if links or viewer permissions change.
    const availablePages = Math.ceil(result.visibleCount / PAGE_SIZE);
    if (page > 1 && page > availablePages) {
      return { error: 'PAGE_OUT_OF_RANGE', requestedPage: page, availablePages };
    }
    const labels = approvedLabels.split(',').map(s => s.trim())
      .filter(s => /^[\p{L}\p{N}][\p{L}\p{N} &.'-]{0,63}$/u.test(s));
    const rows = result.rows.map(row => projectReport(row, labels));
    rows.sort((a, b) => rank.indexOf(a.verdict) - rank.indexOf(b.verdict));
    const confirmed = rows.filter(r => r.verdict === 'CONFIRMED').length;
    const unreadable = rows.filter(r => r.verdict === 'UNAVAILABLE').length;
    return {
      issueKey: result.issueKey, affectedFieldId, supportProjectKey,
      checkedAtUtc: result.checkedAtUtc,
      source: 'Linked Jira request descriptions. Versions and outcomes are reported, not independently verified.',
      page, hasMore: result.hasMore, visibleRequests: result.visibleCount,
      onThisPage: { confirmed, unreadable, followUp: rows.length - confirmed - unreadable },
      rows
    };
  } catch (e) {
    const code = ['SETUP','NETWORK','DENIED','BAD_DATA','RATE_LIMIT'].includes(e?.code) ? e.code : 'NETWORK';
    return code === 'RATE_LIMIT' && e.retryAfterSeconds
      ? { error: code, retryAfterSeconds: e.retryAfterSeconds } : { error: code };
  }
}

// Only paths the analysis loader constructs are permitted. Discovery is a
// separate UI operation. Never use a URL or account ID supplied by the agent.
export function parseRead(path) {
  const match = /^\/rest\/api\/3\/issue\/([A-Z][A-Z0-9_]*-\d+)\?fields=(description,status,updated|status,issuelinks,fixVersions,(?:versions|customfield_\d+))$/.exec(path);
  if (!match) throw new Error('Unexpected read');
  return { key: match[1], fields: match[2] };
}
