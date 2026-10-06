import test from 'node:test';
import assert from 'node:assert';

test('API POST /api/resume/parse parses pasted resume text into structured model', async () => {
  const sampleResume = `John Smith
New York, NY • (555) 987-6543 • john@example.com

SUMMARY
Full-Stack Engineer with 6 years of experience.

EXPERIENCE
Senior Developer | FinTech Corp    Mar 2020 – Present
• Designed low-latency transaction service using Node.js and Redis.

SKILLS
Languages: Python, JavaScript, TypeScript, SQL`;

  const response = await fetch('http://127.0.0.1:5000/api/resume/parse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rawText: sampleResume })
  });

  assert.strictEqual(response.status, 200);
  const json = await response.json();
  assert.strictEqual(json.success, true);
  assert.strictEqual(json.data.name, 'John Smith');
  assert.ok(json.data.sections.length >= 3);

  // Check unique line IDs
  const allLines = json.data.sections.flatMap(s => s.lines);
  const ids = allLines.map(l => l.id);
  const idSet = new Set(ids);
  assert.strictEqual(ids.length, idSet.size);

  // Check bullet line
  const bullet = allLines.find(l => l.kind === 'BULLET');
  assert.ok(bullet);
  assert.ok(bullet.text.includes('Designed low-latency transaction service'));

  // Check subheading with rightText
  const subheading = allLines.find(l => l.kind === 'SUBHEADING');
  assert.ok(subheading);
  assert.strictEqual(subheading.rightText, 'Mar 2020 – Present');
});

test('API POST /api/resume/parse validates missing input safely without leaking stack traces', async () => {
  const response = await fetch('http://127.0.0.1:5000/api/resume/parse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });

  assert.strictEqual(response.status, 400);
  const json = await response.json();
  assert.strictEqual(json.success, false);
  assert.ok(json.message);
  assert.strictEqual(json.stack, undefined);
});
