import { createLoader } from '../data/loader.js';

// Only projection-safe fields leave this boundary. Ticket text, customer names
// and arbitrary version strings must not enter the agent's instructions.
const rank = ['RECURRENCE', 'AFFECTED', 'NEEDS_INFO', 'REVIEW', 'AWAITING', 'UNAVAILABLE', 'CONFIRMED'];
export async function checkImpact(payload, request) {
  const { issueKey, affectedFieldId, supportProjectKey, page = 1 } = payload ?? {};
  if (!Number.isSafeInteger(page) || page < 1 || page > 100000 ||
      ![issueKey, affectedFieldId, supportProjectKey].every(s => typeof s === 'string' && s.length <= 100)) {
    return { error: 'SETUP' };
  }
  try {
    const result = await createLoader(request).loadImpact(issueKey, { affectedFieldId, supportProjectKey }, page - 1);
    const rows = result.rows.map(({ ticketKey, verdict, evidence, nextAction }) =>
      ({ ticketKey, verdict, evidence, nextAction }));
    rows.sort((a, b) => rank.indexOf(a.verdict) - rank.indexOf(b.verdict));
    const confirmed = rows.filter(r => r.verdict === 'CONFIRMED').length;
    const unreadable = rows.filter(r => r.verdict === 'UNAVAILABLE').length;
    return {
      issueKey: result.issueKey, page, hasMore: result.hasMore, visibleRequests: result.visibleCount,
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
