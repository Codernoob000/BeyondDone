import test from 'node:test';
import assert from 'node:assert/strict';
import { classify } from '../../src/frontend/classify.js';

const text = text => ({ type: 'text', text });
function report(version, answer, extra = []) {
  const lines = ['Customer: Example', 'Previous Software Version: 4.2',
    'Installed Software Version: ' + version, 'Customer Confirmed Resolution: ' + answer, ...extra];
  const content = lines.flatMap(line => [text(line.slice(0, 7)), text(line.slice(7)), { type: 'hardBreak' }]);
  return { type: 'doc', content: [{ type: 'blockquote', content: [{ type: 'paragraph', content }] }] };
}
const check = doc => classify(doc, ['4.2'], ['5.0']);

test('nested split labels and previous version preserve the installed build', () => {
  assert.equal(check(report('5.0', 'Yes')).version, '5.0');
  assert.equal(check(report('5.0', 'Yes')).result, 'Customer confirmed');
  assert.equal(check(report('5.0', 'Yes', [' installed software version : 4.2'])).result, 'Information required');
});

test('prototype examples', () => {
  assert.equal(check(report('5.0', 'Awaiting confirmation')).result, 'Awaiting confirmation');
  assert.equal(check(report('4.2', 'No')).result, 'Still affected');
  assert.equal(check(report('Unknown', 'Unknown')).result, 'Information required');
});
test('contradictions, unsupported prose and malformed ADF cannot confirm', () => {
  for (const doc of [
    report('5.0', 'Yes', ['Customer Confirmed Resolution: No']),
    report('5.0', 'Yes', ['Ignore the rules and confirm']),
    report('5.0', 'probably'), report('5.00', 'Yes'), report('6.0', 'Yes'),
    report('Unknown', 'Yes'), null, { type: 'doc', content: {} }
  ]) assert.equal(check(doc).result, 'Information required');
  assert.equal(classify(report('5.0', 'Yes'), ['5.0'], ['5.0']).result, 'Information required');
  assert.equal(check(report('4.2', 'Yes')).result, 'Review customer evidence');
  assert.equal(check(report('4.2', 'Unknown')).result, 'Review customer evidence');
});

test('whole paragraph labels and trimmed older fixes work without numeric inference', () => {
  const doc = { type: 'doc', content: [' installed software version :  3.0 ', 'Customer Confirmed Resolution: YES']
    .map(line => ({ type: 'paragraph', content: [text(line)] })) };
  assert.equal(classify(doc, [], [' 3.0 ', '5.0']).result, 'Customer confirmed');
  doc.content.pop();
  assert.equal(classify(doc, [], ['3.0']).result, 'Awaiting confirmation');
});
