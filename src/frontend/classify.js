// Jira can split a label at formatting boundaries. Only explicit line breaks
// and block boundaries separate values. Reject unsupported inline objects so
// dropping one cannot silently turn an ambiguous value into a valid build.
function plain(node, depth = 0) {
  if (!node || depth > 64) throw new Error();
  if (node.type === 'text' && typeof node.text === 'string') {
    // Mark every affected line, retaining the original label for recognition.
    if (node.text.includes('\0')) throw new Error();
    return node.marks?.some(mark => mark.type === 'strike')
      ? node.text.replace(/[^\r\n]+/g, '\0$&') : node.text;
  }
  if (node.type === 'hardBreak') return '\n';
  if (!['doc', 'paragraph', 'blockquote', 'bulletList', 'orderedList', 'listItem',
    'panel', 'table', 'tableRow', 'tableCell', 'tableHeader', 'heading'].includes(node.type)) throw new Error();
  // A blank line ends a paragraph. A single hard break stays inside it.
  return (node.content ?? []).map(child => plain(child, depth + 1)).join('') + '\n\n';
}

// Match one line at a time. Use the same spacing rules for valid fields
// and for reserved labels with a missing or malformed separator in prose.
const reservedLabel = /^(installed\s+software\s+version|previous\s+software\s+version|customer\s+confirmed\s+resolution)\b/i;
const fieldLine = /^(customer|installed\s+software\s+version|previous\s+software\s+version|customer\s+confirmed\s+resolution)\s*:(.*)$/i;

function readReport(doc) {
  if (doc?.type !== 'doc') return null;
  const values = new Map();
  let conflict = false;
  const struck = new Set();
  let narrative = false;
  for (const paragraph of plain(doc).split(/(?:\r?\n){2,}/)) {
    if (!paragraph.trim()) continue;
    const lines = paragraph.trim().split(/\r?\n/);
    // Only a leading block of labeled paragraphs can supply evidence.
    // Reject prose mixed into a metadata paragraph. Once a story begins,
    // later labels can expose conflicts but cannot fill in missing values.
    if (!fieldLine.test(lines[0].replaceAll('\0', '').trim())) narrative = true;
    for (const line of lines) {
      const clean = line.replaceAll('\0', '').trim();
      const match = clean.match(fieldLine);
      if (!match) {
        if (!narrative || reservedLabel.test(clean)) return null;
        continue;
      }
      // Canonicalize only the label so duplicate checks share a key while
      // internal whitespace in a Jira version name remains significant.
      const key = match[1].toLowerCase().replace(/\s+/g, ' ');
      if (line.includes('\0')) {
        struck.add(key);
        continue;
      }
      const raw = match[2].trim();
      const value = key === 'customer confirmed resolution' ? raw.toLowerCase() : raw;
      if (values.has(key) && values.get(key) !== value) {
        conflict = true;
        values.set(key, null);
      } else if (!narrative) {
        values.set(key, value);
      }
    }
  }
  for (const key of struck) values.delete(key);
  const known = value => value && !/^unknown$/i.test(value) ? value : null;
  return {
    crossedOut: struck.size > 0,
    customer: known(values.get('customer')),
    installedVersion: known(values.get('installed software version')),
    answer: values.get('customer confirmed resolution'),
    conflict
  };
}

export function evaluate(doc, affected, releasedFixes) {
  let report;
  try {
    report = readReport(doc);
  } catch {
    // A malformed description is local to this request.
    report = null;
  }
  const { customer = null, installedVersion = null, answer, conflict } = report ?? {};
  const row = (verdict, evidence, nextAction) =>
    ({ customer, installedVersion, verdict, evidence, nextAction });
  const missing = evidence => row('NEEDS_INFO', evidence, 'Verify the installed build and resolution using the request template.');
  if (!report) return missing('The description is missing or unsupported.');
  if (report.crossedOut) return missing('A report field was crossed out. Verify the current value.');
  if (conflict) return missing('The description contains conflicting entries.');
  if (!installedVersion) return missing('No installed build was reported.');
  if (answer && !['yes', 'no', 'unknown', 'awaiting confirmation'].includes(answer)) {
    return missing('The reported resolution is unclear.');
  }

  // Labels are opaque strings. A later-looking build might be another branch.
  const matches = labels => labels.some(label => label.trim() === installedVersion);
  const fixed = matches(releasedFixes);
  const impacted = matches(affected);
  if (fixed && impacted) return missing('The build is listed as both affected and fixed.');
  if (fixed) {
    if (answer === 'yes') return row('CONFIRMED', 'The customer reports resolution on a released fix.', 'Record the confirmation in the support review.');
    if (answer === 'no') return row('RECURRENCE', 'The customer reports failure on a released fix.', 'Collect reproduction steps and investigate recurrence.');
    return row('AWAITING', 'The build contains a released fix. Resolution is unconfirmed.', 'Ask the customer to retest.');
  }
  if (!impacted) return missing('The build matches neither an affected version nor a released fix.');
  const note = releasedFixes.length ? '' : ' No released fix is recorded.';
  if (answer === 'no') return row('AFFECTED', 'The customer reports failure on an affected build.' + note, 'Check available patches and upgrade constraints.');
  return row('REVIEW', 'The build is affected. Continued failure is unconfirmed.' + note, 'Review the reported outcome with the customer.');
}

// Preserve the original panel interface until the integration branch is ready.
const labels = {
  CONFIRMED: 'Customer confirmed', RECURRENCE: 'Investigate recurrence',
  AWAITING: 'Awaiting confirmation', AFFECTED: 'Still affected',
  REVIEW: 'Review customer evidence', NEEDS_INFO: 'Information required'
};

export function classify(doc, affected, releasedFixes) {
  const row = evaluate(doc, affected, releasedFixes);
  return { name: row.customer || 'Customer unknown', version: row.installedVersion || 'Unknown', result: labels[row.verdict] };
}
