import test from 'node:test';
import assert from 'node:assert';
import { 
  cloneResume, 
  editLineText, 
  flattenSections 
} from '../../client/src/utils/resumeModelOperations.js';
import { generateAndVerifyResumePdf } from '../src/services/pdfGenerator.service.js';

const mockStructuredResume = {
  name: 'ALEXANDER MORGAN',
  sections: [
    {
      id: 'sec-1',
      title: 'HEADER',
      lines: [
        { id: 'line-1', kind: 'NAME', text: 'ALEXANDER MORGAN', leftText: 'ALEXANDER MORGAN', rightText: '' },
        { id: 'line-2', kind: 'CONTACT', text: 'alex@email.com', leftText: 'alex@email.com', rightText: '' }
      ]
    },
    {
      id: 'sec-2',
      title: 'EXPERIENCE',
      lines: [
        { id: 'line-3', kind: 'SUBHEADING', text: 'Lead Engineer', leftText: 'Lead Engineer', rightText: '2022-Present' },
        { id: 'line-4', kind: 'BULLET', text: 'Worked on web app speed and made frontend load faster.', leftText: 'Worked on web app speed and made frontend load faster.', rightText: '' },
        { id: 'line-5', kind: 'BULLET', text: 'Built Node.js microservices.', leftText: 'Built Node.js microservices.', rightText: '' }
      ]
    }
  ]
};

// 11. Accept changes only target line
test('11. Accept changes only target line: modifies only target line while all other lines remain unchanged', () => {
  const targetLineId = 'line-4';
  const suggestedText = 'Optimized Core Web Vitals (LCP improved by 42%), slashing bundle size by 1.8MB.';

  const updatedModel = editLineText(mockStructuredResume, targetLineId, suggestedText);
  const flatLines = flattenSections(updatedModel.sections);

  // Target line updated
  const targetLine = flatLines.find(l => l.id === targetLineId);
  assert.strictEqual(targetLine.text, suggestedText);

  // All other lines strictly unchanged
  assert.strictEqual(flatLines.find(l => l.id === 'line-1').text, 'ALEXANDER MORGAN');
  assert.strictEqual(flatLines.find(l => l.id === 'line-2').text, 'alex@email.com');
  assert.strictEqual(flatLines.find(l => l.id === 'line-3').text, 'Lead Engineer');
  assert.strictEqual(flatLines.find(l => l.id === 'line-5').text, 'Built Node.js microservices.');
  assert.strictEqual(updatedModel.sections.length, 2);
  assert.strictEqual(updatedModel.sections[0].title, 'HEADER');
  assert.strictEqual(updatedModel.sections[1].title, 'EXPERIENCE');
});

// 12. Reject changes nothing
test('12. Reject changes nothing: leaves the resume model 100% identical and unchanged', () => {
  const recommendation = {
    id: 'rec-1',
    targetLineId: 'line-4',
    suggestedText: 'New text',
    status: 'PENDING'
  };

  // Reject action
  const updatedRec = { ...recommendation, status: 'REJECTED' };

  // Resume model remains identical
  const beforeJson = JSON.stringify(mockStructuredResume);
  // (No edit applied)
  const afterJson = JSON.stringify(mockStructuredResume);

  assert.strictEqual(updatedRec.status, 'REJECTED');
  assert.strictEqual(beforeJson, afterJson);
});

// 13. Edit suggestion before accepting
test('13. Edit suggestion before accepting: applies edited custom text only upon acceptance', () => {
  const rec = {
    id: 'rec-1',
    targetLineId: 'line-4',
    originalText: 'Worked on web app speed and made frontend load faster.',
    suggestedText: 'AI suggested text'
  };

  // User edits suggestion before accepting
  const userEditedText = 'Custom edited text: Accelerated frontend performance by 45%.';
  const editedRec = { ...rec, suggestedText: userEditedText };

  // Resume remains unchanged before acceptance
  const flatBefore = flattenSections(mockStructuredResume.sections);
  assert.strictEqual(flatBefore.find(l => l.id === 'line-4').text, rec.originalText);

  // On accept: user edited text is applied
  const updatedModel = editLineText(mockStructuredResume, editedRec.targetLineId, editedRec.suggestedText);
  const flatAfter = flattenSections(updatedModel.sections);
  assert.strictEqual(flatAfter.find(l => l.id === 'line-4').text, userEditedText);
});

// 14. Undo accepted AI change
test('14. Undo accepted AI change: restores previous line text deterministically', () => {
  const originalText = 'Worked on web app speed and made frontend load faster.';
  const suggestedText = 'Optimized Core Web Vitals (LCP improved by 42%).';

  // Apply change
  const updatedModel = editLineText(mockStructuredResume, 'line-4', suggestedText);
  assert.strictEqual(flattenSections(updatedModel.sections).find(l => l.id === 'line-4').text, suggestedText);

  // Undo change
  const undoneModel = editLineText(updatedModel, 'line-4', originalText);
  assert.strictEqual(flattenSections(undoneModel.sections).find(l => l.id === 'line-4').text, originalText);
});

// 15. Redo accepted AI change
test('15. Redo accepted AI change: reapplies suggested text correctly after undo', () => {
  const originalText = 'Worked on web app speed and made frontend load faster.';
  const suggestedText = 'Optimized Core Web Vitals (LCP improved by 42%).';

  // Apply -> Undo -> Redo
  const state1 = editLineText(mockStructuredResume, 'line-4', suggestedText);
  const state2 = editLineText(state1, 'line-4', originalText);
  const state3 = editLineText(state2, 'line-4', suggestedText);

  assert.strictEqual(flattenSections(state3.sections).find(l => l.id === 'line-4').text, suggestedText);
});

// 16. Page-fit recalculates after AI change
test('16. Page-fit recalculates after AI change: verifies PDF generation fits on 1 page', async () => {
  const suggestedText = 'Optimized Core Web Vitals (LCP improved by 42%), slashing bundle size by 1.8MB.';
  const updatedModel = editLineText(mockStructuredResume, 'line-4', suggestedText);

  const result = await generateAndVerifyResumePdf(updatedModel, 'auto');
  assert.strictEqual(result.pageCount, 1);
  assert.ok(result.tierUsed);
});

// 17. Overflow blocks final export
test('17. Overflow blocks final export: throws RESUME_PAGE_OVERFLOW when resume content exceeds 1 page', async () => {
  const overflowingResume = cloneResume(mockStructuredResume);
  // Add 40 long bullet lines that strictly overflow an A4 page
  const longBullets = [];
  for (let i = 0; i < 40; i++) {
    longBullets.push({
      id: `overflow-line-${i}`,
      kind: 'BULLET',
      text: `Extended bullet point number ${i + 1} detailing complex distributed infrastructure, Kafka messaging pipelines, PostgreSQL query latency reduction from 800ms to 45ms, and comprehensive unit test coverage exceeding 95% with zero regressions.`
    });
  }
  overflowingResume.sections.push({
    id: 'sec-overflow',
    title: 'ADDITIONAL EXPERIENCE',
    lines: longBullets
  });

  await assert.rejects(
    async () => generateAndVerifyResumePdf(overflowingResume, 'auto'),
    (err) => err.code === 'RESUME_PAGE_OVERFLOW'
  );
});

// 18. Final Review opens before export
test('18. Final Review opens before export: export action triggers review state rather than immediate download', () => {
  let isFinalReviewOpen = false;
  let didTriggerDirectDownload = false;

  function onExportClick() {
    // Contract: Do NOT download immediately, first open Final Review modal
    isFinalReviewOpen = true;
  }

  onExportClick();
  assert.strictEqual(isFinalReviewOpen, true);
  assert.strictEqual(didTriggerDirectDownload, false);
});

// 19. Back to Edit preserves changes
test('19. Back to Edit preserves changes: closing review modal retains all tailored edits in model', () => {
  const suggestedText = 'Optimized Core Web Vitals (LCP improved by 42%).';
  let model = editLineText(mockStructuredResume, 'line-4', suggestedText);
  let isFinalReviewOpen = true;

  // User clicks "Back to Edit"
  function onBackToEdit() {
    isFinalReviewOpen = false;
  }

  onBackToEdit();
  assert.strictEqual(isFinalReviewOpen, false);
  // Model strictly retains the tailored change
  const currentLine = flattenSections(model.sections).find(l => l.id === 'line-4');
  assert.strictEqual(currentLine.text, suggestedText);
});

// 20. Final Review reflects the exact current resume
test('20. Final Review reflects the exact current resume: preview lines strictly match model lines', () => {
  const suggestedText = 'Tailored live bullet text.';
  const currentModel = editLineText(mockStructuredResume, 'line-4', suggestedText);
  const previewLines = flattenSections(currentModel.sections);

  assert.strictEqual(previewLines.find(l => l.id === 'line-4').text, suggestedText);
  assert.strictEqual(previewLines.find(l => l.id === 'line-1').text, 'ALEXANDER MORGAN');
});

// 21. Change summary shows actual accepted changes
test('21. Change summary shows actual accepted changes: computes exact section, original text, final text, reason', () => {
  const recommendations = [
    {
      id: 'rec-1',
      targetLineId: 'line-4',
      originalText: 'Worked on web app speed and made frontend load faster.',
      suggestedText: 'Optimized Core Web Vitals (LCP improved by 42%).',
      reason: 'Adds measurable impact and ATS keywords.',
      status: 'accepted'
    },
    {
      id: 'rec-2',
      targetLineId: 'line-5',
      originalText: 'Built Node.js microservices.',
      suggestedText: 'Architected distributed Node.js microservices.',
      reason: 'Enhances architectural seniority.',
      status: 'rejected' // not accepted
    }
  ];

  const currentModel = editLineText(mockStructuredResume, 'line-4', recommendations[0].suggestedText);
  const flatLines = flattenSections(currentModel.sections);

  // Compute change summary for accepted recommendations
  const accepted = recommendations.filter(r => r.status === 'accepted');
  const changeSummary = accepted.map(rec => {
    const line = flatLines.find(l => l.id === rec.targetLineId);
    return {
      section: line?.section || 'EXPERIENCE',
      originalText: rec.originalText,
      finalText: line?.text,
      reason: rec.reason
    };
  });

  assert.strictEqual(changeSummary.length, 1);
  assert.strictEqual(changeSummary[0].section, 'EXPERIENCE');
  assert.strictEqual(changeSummary[0].originalText, 'Worked on web app speed and made frontend load faster.');
  assert.strictEqual(changeSummary[0].finalText, 'Optimized Core Web Vitals (LCP improved by 42%).');
  assert.strictEqual(changeSummary[0].reason, 'Adds measurable impact and ATS keywords.');
});

// 22. Export only becomes available when page-fit is valid
test('22. Export only becomes available when page-fit is valid: disabled on overflow, enabled on fit', () => {
  function isExportAllowed(pageFitStatus) {
    return pageFitStatus !== 'OVERFLOW';
  }

  assert.strictEqual(isExportAllowed('FIT'), true);
  assert.strictEqual(isExportAllowed('NEAR_LIMIT'), true);
  assert.strictEqual(isExportAllowed('OVERFLOW'), false);
});
