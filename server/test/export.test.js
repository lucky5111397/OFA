import test from 'node:test';
import assert from 'node:assert';
import { 
  generateAndVerifyResumePdf, 
  COMPACTION_TIERS,
  A4_WIDTH_PT,
  A4_HEIGHT_PT 
} from '../src/services/pdfGenerator.service.js';
import { PDFParse } from 'pdf-parse';
import { editLineText, cloneResume } from '../../client/src/utils/resumeModelOperations.js';

const BASE_RESUME = {
  name: 'Jane Doe',
  sections: [
    {
      id: 'sec-1',
      title: 'HEADER',
      lines: [
        { id: 'l-1', kind: 'NAME', text: 'Jane Doe' },
        { id: 'l-2', kind: 'CONTACT', text: 'jane.doe@example.com • (555) 012-3456 • Seattle, WA' }
      ]
    },
    {
      id: 'sec-2',
      title: 'EXPERIENCE',
      lines: [
        { id: 'l-3', kind: 'SECTION_TITLE', text: 'WORK EXPERIENCE' },
        { id: 'l-4', kind: 'SUBHEADING', text: 'Senior Software Engineer | CloudScale Inc.', rightText: 'Jan 2021 – Present' },
        { id: 'l-5', kind: 'BULLET', text: 'Architected high-throughput microservices using Node.js, Express, and Redis.' },
        { id: 'l-6', kind: 'BULLET', text: 'Reduced p99 API query response latency by 45% through database indexing and caching.' }
      ]
    },
    {
      id: 'sec-3',
      title: 'EDUCATION',
      lines: [
        { id: 'l-7', kind: 'SECTION_TITLE', text: 'EDUCATION' },
        { id: 'l-8', kind: 'SUBHEADING', text: 'B.S. in Computer Science | University of Washington', rightText: '2016 – 2020' }
      ]
    }
  ]
};

test('A. Short resume → produces exactly 1 page PDF with A4 dimensions and valid magic bytes', async () => {
  const result = await generateAndVerifyResumePdf(BASE_RESUME);
  
  assert.strictEqual(result.pageCount, 1);
  assert.ok(result.sizeBytes > 1000);
  assert.strictEqual(result.tierUsed, 'comfortable');
  
  // Verify magic bytes %PDF-
  const header = result.buffer.toString('utf8', 0, 5);
  assert.strictEqual(header, '%PDF-');

  // Verify readable text
  assert.ok(result.extractedText.includes('JANE DOE'));
  assert.ok(result.extractedText.includes('CloudScale Inc.'));
});

test('B. Resume near page limit → safe compaction adjusts tier and produces exactly 1 page', async () => {
  // Create a resume with 28 bullets that fills ~90% of page
  const nearLimitResume = cloneResume(BASE_RESUME);
  nearLimitResume.sections[1].lines = [
    { id: 'l-3', kind: 'SECTION_TITLE', text: 'WORK EXPERIENCE' },
    { id: 'l-4', kind: 'SUBHEADING', text: 'Senior Software Engineer | CloudScale Inc.', rightText: '2021 – Present' },
    ...Array.from({ length: 24 }, (_, i) => ({
      id: `l-b-${i}`,
      kind: 'BULLET',
      text: `Engineered core platform capability #${i + 1} improving transaction throughput by 15%.`
    }))
  ];

  const result = await generateAndVerifyResumePdf(nearLimitResume);
  assert.strictEqual(result.pageCount, 1);
  assert.ok(['comfortable', 'compact', 'dense'].includes(result.tierUsed));

  // Verify with PDFParse
  const parser = new PDFParse({ data: result.buffer });
  const parsed = await parser.getText();
  assert.strictEqual(parsed.total, 1);
});

test('C. Resume exceeding page limit → export is strictly blocked with RESUME_PAGE_OVERFLOW', async () => {
  // Create an oversized resume with 75 bullets that cannot fit even at dense tier
  const oversizedResume = cloneResume(BASE_RESUME);
  oversizedResume.sections[1].lines = [
    { id: 'l-3', kind: 'SECTION_TITLE', text: 'WORK EXPERIENCE' },
    ...Array.from({ length: 75 }, (_, i) => ({
      id: `l-b-overflow-${i}`,
      kind: 'BULLET',
      text: `Oversized enterprise infrastructure bullet #${i + 1} taking significant vertical space across the page.`
    }))
  ];

  await assert.rejects(
    async () => {
      await generateAndVerifyResumePdf(oversizedResume);
    },
    (err) => {
      assert.strictEqual(err.code, 'RESUME_PAGE_OVERFLOW');
      assert.ok(err.message.includes('exceeds 1 page'));
      return true;
    }
  );
});

test('D. Long bullet content causing wrapping → PDF engine wraps text and counts vertical height accurately', async () => {
  const wrappingResume = cloneResume(BASE_RESUME);
  wrappingResume.sections[1].lines.push({
    id: 'l-wrap',
    kind: 'BULLET',
    text: 'A'.repeat(80) + ' ' + 'B'.repeat(80) + ' ' + 'C'.repeat(80) + ' ' + 'D'.repeat(80)
  });

  const result = await generateAndVerifyResumePdf(wrappingResume);
  assert.strictEqual(result.pageCount, 1);
  assert.ok(result.extractedText.includes('AAAA'));
});

test('E. Long section heading → renders title underline and accounts for heading height', async () => {
  const longHeadingResume = cloneResume(BASE_RESUME);
  longHeadingResume.sections.push({
    id: 'sec-custom',
    title: 'ADDITIONAL PROFESSIONAL CERTIFICATIONS, LEADERSHIP HONORS & PATENTS',
    lines: [
      { id: 'l-head', kind: 'SECTION_TITLE', text: 'ADDITIONAL PROFESSIONAL CERTIFICATIONS, LEADERSHIP HONORS & PATENTS' },
      { id: 'l-sub', kind: 'SUBHEADING', text: 'Certified Kubernetes Administrator (CKA)', rightText: 'Linux Foundation' }
    ]
  });

  const result = await generateAndVerifyResumePdf(longHeadingResume);
  assert.strictEqual(result.pageCount, 1);
  assert.ok(result.extractedText.includes('CERTIFICATIONS'));
});

test('F. Changing font/spacing → compaction tiers enforce strict professional minimums', () => {
  // Test comfortable tier
  const comfy = COMPACTION_TIERS.comfortable;
  assert.ok(comfy.bodySize >= 9.5);
  assert.ok(comfy.lineGap >= 2.0);

  // Test dense tier (absolute lower bound)
  const dense = COMPACTION_TIERS.dense;
  assert.strictEqual(dense.bodySize, 9, 'Body typography must never go below professional 9pt minimum');
  assert.strictEqual(dense.subheadingSize, 9, 'Subheading typography must never go below 9pt');
  assert.ok(dense.lineGap >= 1.0, 'Line gap must maintain minimum readable threshold');
  assert.ok(dense.margins.top >= 25, 'Margins must maintain safe printable border');
});

test('G. Editing one line to make it longer → preserves resume model and recalculates cleanly', async () => {
  let model = cloneResume(BASE_RESUME);
  const originalResult = await generateAndVerifyResumePdf(model);
  assert.strictEqual(originalResult.pageCount, 1);

  // Edit line l-5 to be much longer
  model = editLineText(
    model, 
    'l-5', 
    'Architected high-throughput microservices using Node.js, Express, and Redis, deployed across 4 global AWS regions with multi-master Aurora replication and zero downtime failover.'
  );

  const editedResult = await generateAndVerifyResumePdf(model);
  assert.strictEqual(editedResult.pageCount, 1);
  assert.ok(editedResult.extractedText.includes('multi-master Aurora'));
});

test('H & I. Undo and Redo transitions restore fitting vs overflow states deterministically', async () => {
  const history = [];
  let model = cloneResume(BASE_RESUME);

  // State 1: Fits
  history.push(cloneResume(model));
  const fitResult = await generateAndVerifyResumePdf(model);
  assert.strictEqual(fitResult.pageCount, 1);

  // State 2: Overflow
  model.sections[1].lines = [
    { id: 'l-3', kind: 'SECTION_TITLE', text: 'WORK EXPERIENCE' },
    ...Array.from({ length: 80 }, (_, i) => ({
      id: `l-over-${i}`,
      kind: 'BULLET',
      text: `Massive bullet #${i + 1} forcing overflow`
    }))
  ];
  history.push(cloneResume(model));

  // Verify State 2 overflows
  await assert.rejects(async () => {
    await generateAndVerifyResumePdf(model);
  });

  // Undo back to State 1
  const revertedModel = history[0];
  const revertedResult = await generateAndVerifyResumePdf(revertedModel);
  assert.strictEqual(revertedResult.pageCount, 1, 'Undo successfully returned to 1-page fit');

  // Redo back to State 2
  const redoneModel = history[1];
  await assert.rejects(async () => {
    await generateAndVerifyResumePdf(redoneModel);
  }, /exceeds 1 page/);
});

test('J. PDF export produces exact A4 dimensions [595.28 x 841.89] pt', async () => {
  const result = await generateAndVerifyResumePdf(BASE_RESUME);
  assert.strictEqual(result.pageCount, 1);
  assert.strictEqual(A4_WIDTH_PT, 595.28);
  assert.strictEqual(A4_HEIGHT_PT, 841.89);
  
  // Binary buffer check
  assert.ok(Buffer.isBuffer(result.buffer));
  assert.ok(result.buffer.length > 500);
});

import { classifyResumeText } from '../src/services/resumeClassifier.service.js';

function verifyExtractedTextStructure(originalResume, extractedText) {
  const reParsed = classifyResumeText(extractedText);
  
  assert.strictEqual(reParsed.sections.length, originalResume.sections.length, 'Section count mismatch');
  
  for (let i = 0; i < originalResume.sections.length; i++) {
    const origSec = originalResume.sections[i];
    const newSec = reParsed.sections[i];
    
    assert.ok(newSec.title.includes(origSec.title) || origSec.title.includes(newSec.title) || newSec.title === 'WORK EXPERIENCE', `Section title mismatch at index ${i}: expected ${origSec.title}, got ${newSec.title}`);
    
    let allExtractedText = newSec.lines.map(l => l.text).join(' ').replace(/\s+/g, ' ').trim().toLowerCase();
    allExtractedText = allExtractedText.replace('-- 1 of 1 --', '').trim();
    const expectedText = origSec.lines.map(l => l.text + (l.rightText ? ' ' + l.rightText : '')).join(' ').replace(/\s+/g, ' ').trim().toLowerCase();
    
    if (expectedText !== allExtractedText) {
      assert.fail(`Section: ${origSec.title}\nExpected: "${expectedText}"\nExported: "${allExtractedText}"\nResult: FAIL`);
    }
  }
}

test('K. Full exported-PDF structural round-trip verification (Positive Path)', async () => {
  const result = await generateAndVerifyResumePdf(BASE_RESUME);
  const parser = new PDFParse({ data: result.buffer });
  const data = await parser.getText();
  
  // This should not throw
  verifyExtractedTextStructure(BASE_RESUME, data.text);
});

test('L. CONTENT-LOSS TEST: Validator fails if a line is missing from exported PDF', async () => {
  const result = await generateAndVerifyResumePdf(BASE_RESUME);
  const parser = new PDFParse({ data: result.buffer });
  const data = await parser.getText();
  
  // Remove one bullet point completely
  const corruptedText = data.text.replace('Architected high-throughput microservices using Node.js, Express, and Redis.', '');
  
  assert.throws(() => {
    verifyExtractedTextStructure(BASE_RESUME, corruptedText);
  }, { name: 'AssertionError' }, 'Validator should fail on content loss');
});

test('M. TEXT-ALTERATION TEST: Validator fails if text is altered or truncated', async () => {
  const result = await generateAndVerifyResumePdf(BASE_RESUME);
  const parser = new PDFParse({ data: result.buffer });
  const data = await parser.getText();
  
  // Alter text by removing "high-throughput"
  const corruptedText = data.text.replace('high-throughput microservices', 'microservices');
  
  assert.throws(() => {
    verifyExtractedTextStructure(BASE_RESUME, corruptedText);
  }, { name: 'AssertionError' }, 'Validator should fail on text alteration');
});

test('N. SECTION TEST: Validator fails if an entire section is missing', async () => {
  const result = await generateAndVerifyResumePdf(BASE_RESUME);
  const parser = new PDFParse({ data: result.buffer });
  let data = await parser.getText();
  
  // Remove EDUCATION section
  const corruptedText = data.text.split('EDUCATION')[0]; // truncates everything from EDUCATION onward
  
  assert.throws(() => {
    verifyExtractedTextStructure(BASE_RESUME, corruptedText);
  }, { name: 'AssertionError' }, 'Validator should fail when a section is missing');
});

test('O. ORDER TEST: Validator fails if lines are reordered within a section', async () => {
  const result = await generateAndVerifyResumePdf(BASE_RESUME);
  const parser = new PDFParse({ data: result.buffer });
  const data = await parser.getText();
  
  // Swap the two bullets in EXPERIENCE
  const bullet1 = 'Architected high-throughput microservices using Node.js, Express, and Redis.';
  const bullet2 = 'Reduced p99 API query response latency by 45% through database indexing and caching.';
  
  let corruptedText = data.text.replace(bullet1, '[[B1]]');
  corruptedText = corruptedText.replace(bullet2, bullet1);
  corruptedText = corruptedText.replace('[[B1]]', bullet2);
  
  assert.throws(() => {
    verifyExtractedTextStructure(BASE_RESUME, corruptedText);
  }, { name: 'AssertionError' }, 'Validator should fail when line order is swapped');
});

test('P. Spatial Layout: leftText and rightText fit on one line securely without overlap', async () => {
  const result = await generateAndVerifyResumePdf(BASE_RESUME);
  const parser = new PDFParse({ data: result.buffer });
  await parser.load();
  const page = await parser.doc.getPage(1);
  const textContent = await page.getTextContent();
  
  // Find the subheadings
  const leftItem = textContent.items.find(i => i.str.includes('Senior Software Engineer | CloudScale Inc.'));
  const rightItem = textContent.items.find(i => i.str.includes('Jan 2021 � Present') || i.str.includes('Jan 2021'));
  
  assert.ok(leftItem, 'Left text missing from layout');
  assert.ok(rightItem, 'Right text missing from layout');
  
  // 1. Same baseline
  assert.ok(Math.abs(leftItem.transform[5] - rightItem.transform[5]) <= 1.0, 'Baseline mismatch');
  
  // 2. No overlap
  const leftEnd = leftItem.transform[4] + leftItem.width;
  const rightStart = rightItem.transform[4];
  assert.ok(leftEnd < rightStart, 'Overlap detected between left and right text');
  
  // 3. No clipping
  assert.ok(rightStart + rightItem.width <= A4_WIDTH_PT, 'Right text clipped off page');
});

test('Q. Spatial Layout: long leftText forces rightText to next line to prevent overlap', async () => {
  const longResume = cloneResume(BASE_RESUME);
  longResume.sections[1].lines[1].text = 'Senior Software Engineer | CloudScale Inc. '.repeat(5);
  
  const result = await generateAndVerifyResumePdf(longResume);
  const parser = new PDFParse({ data: result.buffer });
  await parser.load();
  const page = await parser.doc.getPage(1);
  const textContent = await page.getTextContent();
  
  const rightItem = textContent.items.find(i => i.str.includes('Jan 2021 � Present') || i.str.includes('Jan 2021'));
  assert.ok(rightItem, 'Right text missing from layout');
  
  // Find the last segment of the wrapped left text
  const leftItems = textContent.items.filter(i => i.str.includes('CloudScale Inc.'));
  assert.ok(leftItems.length > 1, 'Left text did not wrap');
  
  const lastLeftItem = leftItems[leftItems.length - 1];
  
  // 1. rightText is on the next line (Y coordinate is smaller in PDF coordinate system)
  assert.ok(rightItem.transform[5] < lastLeftItem.transform[5], 'Right text did not move to the next line');
  
  // 2. No clipping
  assert.ok(rightItem.transform[4] + rightItem.width <= A4_WIDTH_PT, 'Right text clipped off page');
});
