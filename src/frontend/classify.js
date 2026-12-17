/* Keep line breaks so a previous version never becomes the installed version. */
function plain(node) {
  if (!node) return '';
  if (node.type === 'text') return node.text;
  if (node.type === 'hardBreak') return '\n';
  return (node.content || []).map(plain).join('') + (node.type === 'paragraph' ? '\n' : '');
}

export function classify(doc, affected, releasedFixes) {
  const lines = plain(doc).split('\n').map(s => s.trim());
  // Missing or contradictory entries need a human check.
  function field(label) {
    const matches = lines.filter(line => line.startsWith(label + ':'));
    return matches.length === 1 ? matches[0].slice(label.length + 1).trim() : '';
  }
  const name = field('Customer') || 'Customer unknown';
  const version = field('Installed Software Version') || 'Unknown';
  const answer = field('Customer Confirmed Resolution').toLowerCase();
  const fixed = releasedFixes.includes(version);
  const affectedHere = affected.includes(version);
  let result = 'Information required';
  if (version.toLowerCase() !== 'unknown' && fixed !== affectedHere) {
    if (fixed && answer === 'yes') result = 'Customer confirmed';
    else if (fixed && answer === 'no') result = 'Investigate recurrence';
    else if (fixed) result = 'Awaiting confirmation';
    else if (answer === 'no') result = 'Still affected';
    else result = 'Review customer evidence';
  }
  return { name, version, result };
}
