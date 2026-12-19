import { evaluate } from '../frontend/classify.js';

export const PAGE_SIZE = 10;

const messages = {
  SETUP: 'Check the affected field and support project.',
  DENIED: 'The issue is unavailable or access was denied.',
  NETWORK: 'Could not contact Jira.',
  RATE_LIMIT: 'Jira is limiting requests. Try again later.',
  BAD_DATA: 'Jira returned incomplete issue data.'
};
function failure(code) {
  return Object.assign(new Error(messages[code]), { code });
}

const trim = value => typeof value === 'string' ? value.trim() : '';
const fieldPattern = /^(versions|customfield_\d+)$/;
const projectPattern = /^[A-Z][A-Z0-9_]*$/;
function project(key) {
  return typeof key === 'string' && /^([A-Z][A-Z0-9_]*)-\d+$/.exec(key)?.[1];
}

export function linkedKeys(fields) {
  const links = fields.issuelinks;
  if (!Array.isArray(links)) throw failure('BAD_DATA');
  const keys = new Set();
  for (const link of links) {
    if (link?.type?.name !== 'Relates') continue;
    for (const issue of [link.inwardIssue, link.outwardIssue]) {
      if (project(issue?.key)) keys.add(issue.key);
    }
  }
  return [...keys].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

function versions(items, property) {
  if (!Array.isArray(items)) throw failure('BAD_DATA');
  return [...new Set(items.map(item => {
    const label = trim(item?.[property]);
    if (!label) throw failure('BAD_DATA');
    return label;
  }))];
}

export async function readIssue(request, key, query) {
  if (!project(key)) throw failure('SETUP');
  let response;
  try {
    response = await request('/rest/api/3/issue/' + encodeURIComponent(key) + '?fields=' + query);
  } catch {
    throw failure('NETWORK');
  }
  if (response?.status === 429) {
    const error = failure('RATE_LIMIT');
    const header = response.headers?.get?.('Retry-After');
    if (header) {
      const seconds = /^\d+$/.test(header) ? Number(header) : Math.ceil((Date.parse(header) - Date.now()) / 1000);
      if (Number.isSafeInteger(seconds)) error.retryAfterSeconds = Math.max(0, seconds);
    }
    throw error;
  }
  if ([401, 403, 404].includes(response?.status)) throw failure('DENIED');
  if (response?.status === 400) throw failure('SETUP');
  if (!response?.ok) throw failure('NETWORK');
  try {
    const issue = await response.json();
    if (!issue.fields || typeof issue.fields !== 'object' || Array.isArray(issue.fields)) throw failure('BAD_DATA');
    return issue;
  } catch {
    throw failure('BAD_DATA');
  }
}

// Workers share a cursor for this page only. Stop scheduling on a rate limit
// and drain in-flight reads before handing retry control back to the panel.
async function readPage(keys, read) {
  let cursor = 0;
  let limited;
  const rows = [];
  async function worker() {
    while (!limited && cursor < keys.length) {
      const index = cursor++;
      const ticketKey = keys[index];
      try {
        rows[index] = await read(ticketKey);
      } catch (error) {
        if (error.code === 'RATE_LIMIT') {
          if (!limited || (error.retryAfterSeconds ?? 0) > (limited.retryAfterSeconds ?? 0)) limited = error;
          return;
        }
        rows[index] = {
          ticketKey, customer: null, installedVersion: null, supportStatus: null,
          verdict: 'UNAVAILABLE', evidence: 'Request unavailable.', nextAction: 'Check access and try again.'
        };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, keys.length) }, worker));
  if (limited) throw limited;
  return rows;
}

// Jira's updated field describes any edit to the request, including workflow changes.
export function requestTime(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/.exec(value);
  if (!match) return null;
  const day = new Date(match[1]);
  const time = new Date(value);
  if (!Number.isFinite(+day) || day.toISOString().slice(0, 10) !== match[1] ||
      !Number.isFinite(+time) || +time > Date.now()) return null;
  return time.toISOString();
}

export function createLoader(request) {
  async function discoverConfig(issueKey) {
    // Jira supplies field names and schemas on expansion. Inspect only fields
    // present on this issue, and never send their contents to the selector.
    const issue = await readIssue(request, trim(issueKey), '*all&expand=names,schema');
    const fields = [];
    for (const id of Object.keys(issue.fields)) {
      if (!fieldPattern.test(id)) continue;
      const schema = issue.schema?.[id];
      if (id !== 'versions' && schema && !(schema.type === 'array' && schema.items === 'option')) continue;
      const label = trim(issue.names?.[id]);
      if (label) fields.push({ id, label });
    }
    const projects = [...new Set(linkedKeys(issue.fields).map(project))].map(key => ({ key, label: key }));
    return { fields, projects };
  }

  async function loadImpact(issueKey, config, page = 0) {
    issueKey = trim(issueKey);
    const field = trim(config?.affectedFieldId);
    const support = trim(config?.supportProjectKey);
    if (!fieldPattern.test(field) || !projectPattern.test(support) ||
        !Number.isSafeInteger(page) || page < 0) throw failure('SETUP');
    const { fields } = await readIssue(request, issueKey, 'status,issuelinks,fixVersions,' + field);
    if (!Object.hasOwn(fields, field)) throw failure('SETUP');
    const affectedVersions = versions(fields[field] ?? [], field === 'versions' ? 'name' : 'value');
    if (!Array.isArray(fields.fixVersions)) throw failure('BAD_DATA');
    const releasedFixes = versions(fields.fixVersions.filter(v =>
      v?.released === true && (v.archived === false || v.archived === undefined)), 'name');
    const keys = linkedKeys(fields).filter(key => project(key) === support);
    const start = page * PAGE_SIZE;
    const rows = await readPage(keys.slice(start, start + PAGE_SIZE), async ticketKey => {
      const { fields: ticket } = await readIssue(request, ticketKey, 'description,status,updated');
      return {
        ticketKey, supportStatus: trim(ticket.status?.name) || null,
          requestUpdatedAtUtc: requestTime(ticket.updated),
        ...evaluate(ticket.description, affectedVersions, releasedFixes)
      };
    });
    return {
      issueKey, checkedAtUtc: new Date().toISOString(), engineeringStatus: trim(fields.status?.name) || null,
      affectedVersions, releasedFixes, visibleCount: keys.length, page,
      hasMore: start + PAGE_SIZE < keys.length, rows
    };
  }
  return { discoverConfig, loadImpact };
}
