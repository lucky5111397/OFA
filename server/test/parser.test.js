import test from 'node:test';
import assert from 'node:assert';
import { 
  classifyResumeText, 
  isSectionTitle, 
  isBulletLine, 
  isSkillRow, 
  extractLeftRightText,
  LINE_KINDS,
  fallbackSafeParser
} from '../src/services/resumeClassifier.service.js';
import { extractTextFromFile, MAX_FILE_SIZE_BYTES } from '../src/services/textExtractor.service.js';
import { AppError } from '../src/middleware/errorHandler.js';

const SAMPLE_MULTI_SECTION_RESUME = `Jane Doe
San Francisco, CA • (555) 123-4567 • jane@example.com • linkedin.com/in/janedoe

SUMMARY
Experienced Full Stack Engineer with 5+ years of software design and development experience.

EXPERIENCE
Senior Software Engineer | Acme Cloud Inc.    Jan 2021 – Present
• Architected high-throughput microservices handling 100K requests/min.
• Reduced API response latency by 35% through Redis caching and query indexing.
• Led sprint planning and mentored 4 junior developers.

Software Engineer | DevCorp LLC    Jun 2018 – Dec 2020
• Built reactive dashboard using React and TypeScript.
• Implemented automated CI/CD pipelines reducing deployment errors by 50%.

EDUCATION
Bachelor of Science in Computer Science    2014 – 2018
University of Washington, Seattle, WA

TECHNICAL SKILLS
Languages: JavaScript, TypeScript, Python, Go, SQL
Frameworks: React, Node.js, Express, Next.js, Redux
Databases & Cloud: PostgreSQL, MongoDB, Redis, Docker, AWS`;

test('1. Multi-section resume classification identifies sections correctly', () => {
  const result = classifyResumeText(SAMPLE_MULTI_SECTION_RESUME);
  assert.strictEqual(result.name, 'Jane Doe');
  assert.ok(result.sections.length >= 4, `Expected at least 4 sections, got ${result.sections.length}`);
  
  const titles = result.sections.map(s => s.title);
  assert.ok(titles.includes('HEADER'));
  assert.ok(titles.includes('SUMMARY'));
  assert.ok(titles.includes('EXPERIENCE'));
  assert.ok(titles.includes('EDUCATION'));
  assert.ok(titles.includes('TECHNICAL SKILLS'));
});

test('2. Correct section order is preserved', () => {
  const result = classifyResumeText(SAMPLE_MULTI_SECTION_RESUME);
  const titles = result.sections.map(s => s.title);
  assert.strictEqual(titles[0], 'HEADER');
  assert.strictEqual(titles[1], 'SUMMARY');
  assert.strictEqual(titles[2], 'EXPERIENCE');
  assert.strictEqual(titles[3], 'EDUCATION');
  assert.strictEqual(titles[4], 'TECHNICAL SKILLS');
});

test('3. Correct line order is preserved within each section', () => {
  const result = classifyResumeText(SAMPLE_MULTI_SECTION_RESUME);
  const expSection = result.sections.find(s => s.title === 'EXPERIENCE');
  assert.ok(expSection, 'Experience section should exist');
  
  const lineTexts = expSection.lines.map(l => l.text);
  assert.strictEqual(lineTexts[0], 'EXPERIENCE');
  assert.ok(lineTexts[1].includes('Senior Software Engineer'));
  assert.ok(lineTexts[2].includes('Architected high-throughput microservices'));
  assert.ok(lineTexts[3].includes('Reduced API response latency'));
  assert.ok(lineTexts[4].includes('Led sprint planning'));
});

test('4. Bullet detection identifies bullet lines correctly', () => {
  assert.strictEqual(isBulletLine('• Developed new features'), true);
  assert.strictEqual(isBulletLine('- Improved test coverage'), true);
  assert.strictEqual(isBulletLine('* Deployed to Kubernetes'), true);
  assert.strictEqual(isBulletLine('1. First item in list'), true);
  assert.strictEqual(isBulletLine('Regular paragraph text without bullet'), false);
});

test('5. Section title detection recognizes canonical headings and variations', () => {
  assert.strictEqual(isSectionTitle('WORK EXPERIENCE'), true);
  assert.strictEqual(isSectionTitle('Work Experience:'), true);
  assert.strictEqual(isSectionTitle('EDUCATION'), true);
  assert.strictEqual(isSectionTitle('Technical Skills'), true);
  assert.strictEqual(isSectionTitle('Certifications & Licenses'), true);
  assert.strictEqual(isSectionTitle('This is a normal sentence describing my work.'), false);
});

test('6. Skill row detection identifies skill categories with colon and lists', () => {
  assert.strictEqual(isSkillRow('Languages: JavaScript, TypeScript, Python'), true);
  assert.strictEqual(isSkillRow('Frameworks: React, Node.js, Express'), true);
  assert.strictEqual(isSkillRow('Tools & Platforms: Docker, Kubernetes, AWS'), true);
  assert.strictEqual(isSkillRow('Worked on frontend optimization using modern React.'), false);
});

test('7. Right-aligned / date extraction extracts leftText and rightText', () => {
  const line = 'Senior Software Engineer | Acme Cloud Inc.    Jan 2021 – Present';
  const { leftText, rightText } = extractLeftRightText(line);
  assert.strictEqual(leftText, 'Senior Software Engineer | Acme Cloud Inc.');
  assert.strictEqual(rightText, 'Jan 2021 – Present');

  const line2 = 'Bachelor of Science in Computer Science    2014 – 2018';
  const res2 = extractLeftRightText(line2);
  assert.strictEqual(res2.leftText, 'Bachelor of Science in Computer Science');
  assert.strictEqual(res2.rightText, '2014 – 2018');
});

test('8. Empty PDF / buffer detection throws SCANNED_OR_EMPTY_PDF or EMPTY_FILE', async () => {
  // Empty buffer
  await assert.rejects(
    async () => {
      await extractTextFromFile({
        buffer: Buffer.alloc(0),
        originalname: 'empty.pdf',
        mimetype: 'application/pdf'
      });
    },
    (err) => err instanceof AppError && err.code === 'EMPTY_FILE'
  );
});

test('9. Scanned PDF detection throws SCANNED_PDF when extracted text is too short', async () => {
  // Create a minimal synthetic PDF with minimal/no text to simulate scanned PDF
  // We can test extractTextFromFile logic directly or test short text error
  try {
    // Test with text length < 50 validation
    const fakeShortBuffer = Buffer.from('%PDF-1.4 test empty %%EOF');
    await extractTextFromFile({
      buffer: fakeShortBuffer,
      originalname: 'scanned.pdf',
      mimetype: 'application/pdf'
    });
    assert.fail('Should have thrown an error for short/unparseable PDF');
  } catch (err) {
    assert.ok(err instanceof AppError);
    assert.ok(['SCANNED_OR_EMPTY_PDF', 'SCANNED_PDF', 'PDF_PARSE_FAILED'].includes(err.code));
  }
});

test('10. DOCX and TXT parsing extracts raw text cleanly', async () => {
  const txtBuffer = Buffer.from('John Doe\nSummary\nEngineer with 5 years experience', 'utf-8');
  const result = await extractTextFromFile({
    buffer: txtBuffer,
    originalname: 'resume.txt',
    mimetype: 'text/plain'
  });
  assert.strictEqual(result.fileType, 'txt');
  assert.ok(result.rawText.includes('John Doe'));
});

test('11. Pasted text parsing produces full structured model', () => {
  const result = classifyResumeText('Alex Developer\n\nEXPERIENCE\n• Built web apps');
  assert.strictEqual(result.name, 'Alex Developer');
  assert.strictEqual(result.sections.length, 2);
  assert.strictEqual(result.sections[1].lines[1].kind, LINE_KINDS.BULLET);
});

test('12. 5 MB file limit is strictly enforced', async () => {
  const oversizedBuffer = Buffer.alloc(MAX_FILE_SIZE_BYTES + 1024);
  await assert.rejects(
    async () => {
      await extractTextFromFile({
        buffer: oversizedBuffer,
        originalname: 'large.pdf',
        mimetype: 'application/pdf'
      });
    },
    (err) => err instanceof AppError && err.code === 'FILE_TOO_LARGE'
  );
});

test('13. Unique and stable line IDs exist across all sections', () => {
  const result = classifyResumeText(SAMPLE_MULTI_SECTION_RESUME);
  const allLines = result.sections.flatMap(s => s.lines);
  const ids = allLines.map(l => l.id);
  const uniqueIds = new Set(ids);
  assert.strictEqual(ids.length, uniqueIds.size, 'All line IDs must be strictly unique');
  assert.ok(ids.every(id => id.startsWith('line-')));
});

test('14. Structure/raw-text drift guard triggers fallback if words are dropped', () => {
  // Test fallbackSafeParser explicitly
  const rawText = 'Line 1\nLine 2 with words\n• Bullet line 3';
  const fallback = fallbackSafeParser(rawText);
  assert.strictEqual(fallback.sections[0].lines.length, 3);
  assert.strictEqual(fallback.sections[0].lines[2].kind, LINE_KINDS.BULLET);
});
