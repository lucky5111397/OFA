import test from 'node:test';
import assert from 'node:assert';
import {
  cloneResume,
  editLineText,
  changeLineKind,
  splitLine,
  mergeAdjacentLines,
  deleteLine,
  flattenSections,
  validateStructure,
  LINE_KINDS
} from '../../client/src/utils/resumeModelOperations.js';

const SAMPLE_STRUCTURED_RESUME = {
  name: 'John Doe',
  sections: [
    {
      id: 'sec-1',
      title: 'HEADER',
      lines: [
        { id: 'line-1', kind: 'NAME', text: 'John Doe', leftText: 'John Doe', rightText: '' },
        { id: 'line-2', kind: 'CONTACT', text: 'john@example.com • (555) 000-1111', leftText: 'john@example.com', rightText: '' }
      ]
    },
    {
      id: 'sec-2',
      title: 'EXPERIENCE',
      lines: [
        { id: 'line-3', kind: 'SECTION_TITLE', text: 'EXPERIENCE', leftText: 'EXPERIENCE', rightText: '' },
        { id: 'line-4', kind: 'SUBHEADING', text: 'Staff Engineer | Acme Corp', leftText: 'Staff Engineer | Acme Corp', rightText: '2020 – Present' },
        { id: 'line-5', kind: 'BULLET', text: 'Engineered high-scale distributed backend systems.', leftText: 'Engineered high-scale distributed backend systems.', rightText: '' },
        { id: 'line-6', kind: 'BULLET', text: 'Mentored engineers and managed technical sprints.', leftText: 'Mentored engineers and managed technical sprints.', rightText: '' }
      ]
    },
    {
      id: 'sec-3',
      title: 'EDUCATION',
      lines: [
        { id: 'line-7', kind: 'SECTION_TITLE', text: 'EDUCATION', leftText: 'EDUCATION', rightText: '' },
        { id: 'line-8', kind: 'SUBHEADING', text: 'B.S. in Computer Science', leftText: 'B.S. in Computer Science', rightText: '2016 – 2020' }
      ]
    }
  ]
};

test('1. Editing one line updates only that line and preserves others', () => {
  const original = cloneResume(SAMPLE_STRUCTURED_RESUME);
  const updated = editLineText(original, 'line-5', 'Engineered ultra-low latency transaction engine.');

  // Target line is updated
  const target = updated.sections[1].lines.find(l => l.id === 'line-5');
  assert.strictEqual(target.text, 'Engineered ultra-low latency transaction engine.');

  // Other lines in same section remain strictly untouched
  const line4 = updated.sections[1].lines.find(l => l.id === 'line-4');
  assert.strictEqual(line4.text, 'Staff Engineer | Acme Corp');
  const line6 = updated.sections[1].lines.find(l => l.id === 'line-6');
  assert.strictEqual(line6.text, 'Mentored engineers and managed technical sprints.');

  // Other sections untouched
  assert.strictEqual(updated.sections[0].lines[0].text, 'John Doe');
  assert.strictEqual(updated.sections[2].lines[1].text, 'B.S. in Computer Science');
});

test('2. Changing line kind updates only that line and validates kind', () => {
  const original = cloneResume(SAMPLE_STRUCTURED_RESUME);
  const updated = changeLineKind(original, 'line-6', 'PARAGRAPH');

  const line6 = updated.sections[1].lines.find(l => l.id === 'line-6');
  assert.strictEqual(line6.kind, 'PARAGRAPH');

  // Throws on unsupported kind
  assert.throws(() => {
    changeLineKind(original, 'line-6', 'INVALID_KIND');
  }, /Unsupported line kind/);
});

test('3. Splitting a line produces two lines without losing text', () => {
  const original = cloneResume(SAMPLE_STRUCTURED_RESUME);
  const textToSplit = 'Engineered high-scale distributed backend systems.';
  const updated = splitLine(original, 'line-5', 'distributed');

  const expSection = updated.sections[1];
  assert.strictEqual(expSection.lines.length, 5, 'Section should have 1 additional line after split');

  const line5 = expSection.lines[2];
  const newSplitLine = expSection.lines[3];

  assert.strictEqual(line5.id, 'line-5', 'First part retains original line ID');
  assert.ok(newSplitLine.id.startsWith('line-5-split-'), 'Second part gets a new deterministic split ID');

  // Verify total text is preserved
  const combined = `${line5.text} ${newSplitLine.text}`;
  assert.strictEqual(combined, textToSplit);
});

test('4. Merging adjacent lines concatenates text and removes adjacent line', () => {
  const original = cloneResume(SAMPLE_STRUCTURED_RESUME);
  const updated = mergeAdjacentLines(original, 'line-5');

  const expSection = updated.sections[1];
  assert.strictEqual(expSection.lines.length, 3, 'Section should have 1 fewer line after merge');

  const mergedLine = expSection.lines.find(l => l.id === 'line-5');
  assert.ok(mergedLine);
  assert.strictEqual(
    mergedLine.text,
    'Engineered high-scale distributed backend systems. Mentored engineers and managed technical sprints.'
  );

  // Line-6 should no longer exist
  assert.strictEqual(expSection.lines.find(l => l.id === 'line-6'), undefined);
});

test('5. Deleting a line removes only that line', () => {
  const original = cloneResume(SAMPLE_STRUCTURED_RESUME);
  const updated = deleteLine(original, 'line-5');

  const expSection = updated.sections[1];
  assert.strictEqual(expSection.lines.length, 3);
  assert.strictEqual(expSection.lines.find(l => l.id === 'line-5'), undefined);

  // Other lines still intact
  assert.ok(expSection.lines.find(l => l.id === 'line-4'));
  assert.ok(expSection.lines.find(l => l.id === 'line-6'));
});

test('6. Undo and Redo restore exact past and future states', () => {
  const state0 = cloneResume(SAMPLE_STRUCTURED_RESUME);
  const state1 = editLineText(state0, 'line-5', 'Step 1 modification');
  const state2 = editLineText(state1, 'line-5', 'Step 2 modification');

  // Simulation of history stack
  let past = [state0, state1];
  let present = state2;
  let future = [];

  // Undo Step 2 -> Step 1
  const prev1 = past.pop();
  future.unshift(present);
  present = prev1;
  assert.strictEqual(present.sections[1].lines.find(l => l.id === 'line-5').text, 'Step 1 modification');

  // Undo Step 1 -> Step 0
  const prev0 = past.pop();
  future.unshift(present);
  present = prev0;
  assert.strictEqual(present.sections[1].lines.find(l => l.id === 'line-5').text, 'Engineered high-scale distributed backend systems.');

  // Redo Step 0 -> Step 1
  const next1 = future.shift();
  past.push(present);
  present = next1;
  assert.strictEqual(present.sections[1].lines.find(l => l.id === 'line-5').text, 'Step 1 modification');
});

test('7. Stable IDs remain consistent across operations', () => {
  const model = cloneResume(SAMPLE_STRUCTURED_RESUME);
  const edited = editLineText(model, 'line-4', 'New title');
  const changedKind = changeLineKind(edited, 'line-4', 'SUBHEADING');

  const line4 = changedKind.sections[1].lines.find(l => l.id === 'line-4');
  assert.strictEqual(line4.id, 'line-4');
  assert.strictEqual(validateStructure(changedKind), true);
});

test('8. Live preview synchronization via flattenSections derives lines cleanly', () => {
  const model = cloneResume(SAMPLE_STRUCTURED_RESUME);
  const flattened = flattenSections(model.sections);

  assert.strictEqual(flattened.length, 8);
  assert.strictEqual(flattened[0].id, 'line-1');
  assert.strictEqual(flattened[0].section, 'HEADER');
  assert.strictEqual(flattened[3].id, 'line-4');
  assert.strictEqual(flattened[3].section, 'EXPERIENCE');
});

test('9. rightText rendering and metadata preservation', () => {
  const model = cloneResume(SAMPLE_STRUCTURED_RESUME);
  const flattened = flattenSections(model.sections);
  const subhead = flattened.find(l => l.id === 'line-4');

  assert.strictEqual(subhead.kind, 'SUBHEADING');
  assert.strictEqual(subhead.rightText, '2020 – Present');
  assert.strictEqual(subhead.subText, '2020 – Present');
});

test('10. Section order is strictly preserved throughout operations', () => {
  let model = cloneResume(SAMPLE_STRUCTURED_RESUME);
  model = editLineText(model, 'line-1', 'Name Edit');
  model = deleteLine(model, 'line-6');
  model = splitLine(model, 'line-5', 10);

  const titles = model.sections.map(s => s.title);
  assert.deepStrictEqual(titles, ['HEADER', 'EXPERIENCE', 'EDUCATION']);
});

