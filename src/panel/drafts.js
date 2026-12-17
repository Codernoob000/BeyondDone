// Local reply templates, one per verdict.
//
// A draft uses only its own row, so it cannot mention another customer.
// The wording asks questions and reports what is recorded. It must not promise
// a fix, a date or an upgrade. Nothing here sends or saves a message.

// Ticket text is untrusted. Keep a value on one line and at a sensible length
// so it cannot add extra paragraphs to a reply.
function inline(value, limit = 80) {
  const clean = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return clean.length > limit ? clean.slice(0, limit - 1).trimEnd() + '…' : clean;
}

const TEMPLATES = {
  AWAITING: version => [
    'Our records show you are using ' + version + ', which is listed as containing a fix for the issue you reported.',
    'Could you try the affected steps again and tell us whether the issue is resolved?'
  ],
  AFFECTED: version => [
    'Our records show the issue still occurs for you on ' + version + ', which is listed as affected.',
    'Is there anything that limits which versions you can install? Your answer will help us review the available options with you.'
  ],
  NEEDS_INFO: () => [
    'We need a few details to check whether the issue you reported still affects you.',
    'Please tell us:\n- The exact version you have installed\n- The environment where you see the issue\n- Whether the issue still occurs'
  ],
  CONFIRMED: version => [
    'Thank you for confirming that the issue you reported is resolved on ' + version + '.',
    'If it happens again, please reply to this request with what you see.'
  ],
  RECURRENCE: version => [
    'Thank you for telling us the issue still occurs on ' + version + '. We would like to look into this further.',
    'Please send us:\n- The steps that lead to the issue\n- Any error message you see\n- When it last happened, and in which environment'
  ],
  REVIEW: version => [
    'Our records show you are using ' + version + ', which is listed as affected by the issue you reported.',
    'Does the issue still occur for you? Please tell us what you see when you repeat the affected steps.'
  ]
};

// Returns null when there is nothing safe to draft, such as a request that
// could not be read or a verdict this version does not recognize.
export function createDraft(row) {
  if (!Object.hasOwn(TEMPLATES, row.verdict)) return null;
  const customer = inline(row.customer);
  const version = inline(row.installedVersion);
  return [
    customer ? 'Hello ' + customer + ' team,' : 'Hello,',
    ...TEMPLATES[row.verdict](version ? 'version ' + version : 'your installed version'),
    'Thank you.'
  ].join('\n\n');
}

// Identifies the evidence behind a draft. When a refresh changes it, the old
// wording may be wrong, so the edit is dropped instead of being reused.
export function draftBasis(row) {
  return JSON.stringify([row.verdict, row.customer, row.installedVersion]);
}
