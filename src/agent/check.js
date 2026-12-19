import { createLoader, linkedKeys, readIssue } from '../data/loader.js';

// Only projection-safe fields leave this boundary. Ticket text, customer names
// and arbitrary version strings must not enter the agent's instructions.
const rank = ['RECURRENCE', 'AFFECTED', 'NEEDS_INFO', 'REVIEW', 'AWAITING', 'UNAVAILABLE', 'CONFIRMED'];
export async function checkImpact(payload, request) {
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
    const rows = result.rows.map(({ ticketKey, verdict, evidence, nextAction }) =>
      ({ ticketKey, verdict, evidence, nextAction }));
    rows.sort((a, b) => rank.indexOf(a.verdict) - rank.indexOf(b.verdict));
    const confirmed = rows.filter(r => r.verdict === 'CONFIRMED').length;
    const unreadable = rows.filter(r => r.verdict === 'UNAVAILABLE').length;
    return {
      issueKey: result.issueKey, affectedFieldId, supportProjectKey,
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
  const match = /^\/rest\/api\/3\/issue\/([A-Z][A-Z0-9_]*-\d+)\?fields=(description,status|status,issuelinks,fixVersions,(?:versions|customfield_\d+))$/.exec(path);
  if (!match) throw new Error('Unexpected read');
  return { key: match[1], fields: match[2] };
}
