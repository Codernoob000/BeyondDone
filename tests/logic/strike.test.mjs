import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from '../../src/frontend/classify.js';

const t = (text, ...marks) => ({ type: 'text', text, marks: marks.map(type => ({ type })) });
const br = { type: 'hardBreak' };
function check(answer, build = [t('5.0')], label = [t('Customer Confirmed Resolution: ')], story = []) {
  const content = [t('Customer: Example'), br, t('Installed Software Version: '), ...build, br, ...label, ...answer];
  return evaluate({ type: 'doc', version: 1, content: [
    { type: 'paragraph', content }, ...story
  ] }, ['4.2'], ['5.0']);
}

for (const value of ['Yes', 'No']) {
  test('struck ' + value + ' cannot establish an outcome', () => {
    const result = check([t(value, 'strike')]);
    assert.equal(result.verdict, 'NEEDS_INFO');
    assert.equal(result.installedVersion, '5.0');
    assert.match(result.evidence, /crossed out/i);
  });
}
test('partial strike in a split label, answer or build needs review', () => {
  assert.equal(check([t('Y', 'strong', 'strike'), t('es')]).verdict, 'NEEDS_INFO');
  assert.equal(check([t('Yes')], undefined, [t('Customer '), t('Confirmed', 'strike'), t(' Resolution: ')]).verdict, 'NEEDS_INFO');
  const result = check([t('Yes')], [t('5.'), t('0', 'strike')]);
  assert.equal(result.verdict, 'NEEDS_INFO');
  assert.equal(result.installedVersion, null);
});
test('regular formatting and crossed-out narrative leave intact evidence alone', () => {
  assert.equal(check([t('Yes', 'strong')], undefined, undefined, [
    { type: 'paragraph', content: [t('Old note.', 'strike')] }
  ]).verdict, 'CONFIRMED');
  assert.equal(check([t('No', 'em')]).verdict, 'RECURRENCE');
});
