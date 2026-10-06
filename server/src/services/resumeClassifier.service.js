/**
 * Deterministic Resume Classifier Service (Phase 2)
 * Parses raw text into a strictly structured resume model with unique stable line IDs.
 * Does NOT use AI for parsing. Section and line order are 100% preserved.
 */

export const LINE_KINDS = {
  NAME: 'NAME',
  CONTACT: 'CONTACT',
  SECTION_TITLE: 'SECTION_TITLE',
  SUBHEADING: 'SUBHEADING',
  BULLET: 'BULLET',
  PARAGRAPH: 'PARAGRAPH',
  SKILL_ROW: 'SKILL_ROW'
};

// Canonical Section Titles recognized in ATS resumes
const CANONICAL_SECTIONS = [
  'summary',
  'professional summary',
  'executive summary',
  'career summary',
  'profile',
  'objective',
  'career objective',
  'education',
  'academic background',
  'skills',
  'technical skills',
  'core competencies',
  'areas of expertise',
  'experience',
  'work experience',
  'professional experience',
  'employment history',
  'internships',
  'projects',
  'personal projects',
  'technical projects',
  'certifications',
  'licenses',
  'certifications & licenses',
  'achievements',
  'honors & awards',
  'awards',
  'positions of responsibility',
  'leadership',
  'extracurricular',
  'extracurricular activities',
  'languages',
  'interests',
  'publications',
  'volunteer experience'
];

// Bullet symbols and regexes
const BULLET_START_REGEX = /^[\s]*([•⁃‣–—\*\-·\u2022\u25cf\u25cb\u25aa\u25ab]|\d+[\.\)])\s+/;

// Email & Phone & URL regexes
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_REGEX = /(\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/;
const URL_REGEX = /(linkedin\.com|github\.com|twitter\.com|[a-z0-9-]+\.(?:com|org|io|dev|me|net))\b/i;

// Date patterns (e.g., "Jan 2020 – Present", "2019 - 2023", "05/2018 - 08/2020", "May 2019", "Summer 2022")
const DATE_RANGE_REGEX = /(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4}|Summer|Winter|Fall|Spring)\s*(?:[-–—to\s]+)\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\d{4}|Present|Current|Now)/i;
const SINGLE_DATE_REGEX = /(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\b(?:19|20)\d{2}\b)/i;

// Skill row category prefixes
const SKILL_ROW_PREFIX_REGEX = /^(?:languages|programming languages|frameworks|libraries|databases|tools|technologies|platforms|developer tools|environments|cloud|methodologies|certifications|soft skills|technical skills)\s*[:\-–]/i;

/**
 * Checks if a line is a section title.
 */
export function isSectionTitle(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 55) return false;

  // Clean punctuation from candidate
  const clean = trimmed
    .replace(/^[-–—#*\s]+|[-–—#*\s:]+$/g, '')
    .trim()
    .toLowerCase();

  // Check against canonical dictionary
  if (CANONICAL_SECTIONS.includes(clean)) {
    return true;
  }

  // Check all-caps short line (e.g. "EXPERIENCE", "PROJECTS")
  const isAllCaps = trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed) && trimmed.split(/\s+/).length <= 4;
  if (isAllCaps) {
    const hasAnySectionKeyword = CANONICAL_SECTIONS.some(sec => clean.includes(sec));
    if (hasAnySectionKeyword) return true;
  }

  return false;
}

/**
 * Checks if a line contains contact information (phone, email, URLs).
 */
export function isContactLine(line) {
  const trimmed = line.trim();
  const hasEmail = EMAIL_REGEX.test(trimmed);
  const hasPhone = PHONE_REGEX.test(trimmed);
  const hasUrl = URL_REGEX.test(trimmed);
  const hasBulletSeparators = (trimmed.match(/[•|]/g) || []).length >= 2;

  return hasEmail || hasPhone || (hasUrl && hasBulletSeparators) || (hasEmail && hasUrl);
}

/**
 * Checks if a line is a skill row (e.g. "Languages: Python, Go, JS").
 */
export function isSkillRow(line) {
  const trimmed = line.trim();
  if (SKILL_ROW_PREFIX_REGEX.test(trimmed)) return true;

  // Pattern: "Word(s): item, item, item"
  const colonIndex = trimmed.indexOf(':');
  if (colonIndex > 2 && colonIndex < 35) {
    const prefix = trimmed.substring(0, colonIndex).trim();
    const rest = trimmed.substring(colonIndex + 1).trim();
    if (prefix.split(/\s+/).length <= 4 && (rest.includes(',') || rest.includes('•') || rest.includes('|'))) {
      return true;
    }
  }
  return false;
}

/**
 * Checks if a line is a bullet point.
 */
export function isBulletLine(line) {
  return BULLET_START_REGEX.test(line);
}

/**
 * Extracts leftText and rightText (such as right-aligned dates or locations).
 */
export function extractLeftRightText(line) {
  const trimmed = line.trim();

  // 1. Check for tab or multiple space separation (e.g. "Acme Corp       Jan 2020 - Present")
  const parts = trimmed.split(/(?:\t+|\s{3,})/);
  if (parts.length >= 2) {
    const candidateRight = parts[parts.length - 1].trim();
    if (DATE_RANGE_REGEX.test(candidateRight) || SINGLE_DATE_REGEX.test(candidateRight) || /^[A-Z][a-z]+,\s*[A-Z]{2}$/.test(candidateRight)) {
      const candidateLeft = parts.slice(0, -1).join('   ').trim();
      return { leftText: candidateLeft, rightText: candidateRight };
    }
  }

  // 2. Check for date range at the end of the line
  const dateMatch = trimmed.match(new RegExp(`^(.*?)(?:\\s*\\|?\\s*)(${DATE_RANGE_REGEX.source})$`, 'i'));
  if (dateMatch && dateMatch[1].trim().length > 3) {
    return {
      leftText: dateMatch[1].trim().replace(/[|\s]+$/, ''),
      rightText: dateMatch[2].trim()
    };
  }

  return { leftText: trimmed, rightText: '' };
}

/**
 * Main Deterministic Classifier
 * Returns structured model: { name, sections: [{ id, title, lines: [...] }] }
 */
export function classifyResumeText(rawText) {
  if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
    return {
      name: '',
      sections: []
    };
  }

  // Split raw text into individual lines while preserving empty lines for paragraph separation
  const rawLines = rawText.split(/\r?\n/);
  
  // Cleaned lines preserving order
  const linesToProcess = [];
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (line) {
      linesToProcess.push({
        rawIndex: i,
        rawText: line
      });
    }
  }

  if (linesToProcess.length === 0) {
    return { name: '', sections: [] };
  }

  let lineCounter = 1;
  let sectionCounter = 1;
  let candidateName = '';
  let currentSectionTitle = 'HEADER';
  let currentSectionLines = [];
  const sections = [];

  const finalizeCurrentSection = () => {
    if (currentSectionLines.length > 0) {
      sections.push({
        id: `sec-${sectionCounter++}`,
        title: currentSectionTitle,
        lines: [...currentSectionLines]
      });
      currentSectionLines = [];
    }
  };

  let inHeader = true;

  for (let idx = 0; idx < linesToProcess.length; idx++) {
    const { rawText } = linesToProcess[idx];
    const lineId = `line-${lineCounter++}`;

    // 1. In header (first few lines) check for Name & Contact
    if (inHeader) {
      // Check if this line is already a section title
      if (isSectionTitle(rawText)) {
        inHeader = false;
        finalizeCurrentSection();
        currentSectionTitle = rawText.replace(/^[-–—#*\s]+|[-–—#*\s:]+$/g, '').trim().toUpperCase();
        currentSectionLines.push({
          id: lineId,
          kind: LINE_KINDS.SECTION_TITLE,
          text: rawText,
          leftText: rawText,
          rightText: ''
        });
        continue;
      }

      // Check contact
      if (isContactLine(rawText)) {
        currentSectionLines.push({
          id: lineId,
          kind: LINE_KINDS.CONTACT,
          text: rawText,
          leftText: rawText,
          rightText: ''
        });
        continue;
      }

      // Check name (first non-contact line if 1-4 words and alphabetic)
      if (!candidateName && idx <= 2) {
        const words = rawText.split(/\s+/);
        if (words.length >= 1 && words.length <= 4 && !/[0-9@]/.test(rawText)) {
          candidateName = rawText;
          currentSectionLines.push({
            id: lineId,
            kind: LINE_KINDS.NAME,
            text: rawText,
            leftText: rawText,
            rightText: ''
          });
          continue;
        }
      }

      // If we encounter a bullet or subheading, exit header
      if (isBulletLine(rawText) || idx > 4) {
        inHeader = false;
      }
    }

    // 2. Check for Section Title
    if (isSectionTitle(rawText)) {
      inHeader = false;
      finalizeCurrentSection();
      currentSectionTitle = rawText.replace(/^[-–—#*\s]+|[-–—#*\s:]+$/g, '').trim().toUpperCase();
      currentSectionLines.push({
        id: lineId,
        kind: LINE_KINDS.SECTION_TITLE,
        text: rawText,
        leftText: rawText,
        rightText: ''
      });
      continue;
    }

    // 3. Bullet line
    if (isBulletLine(rawText)) {
      currentSectionLines.push({
        id: lineId,
        kind: LINE_KINDS.BULLET,
        text: rawText.replace(BULLET_START_REGEX, '').trim(),
        leftText: rawText.replace(BULLET_START_REGEX, '').trim(),
        rightText: ''
      });
      continue;
    }

    // 4. Skill Row
    if (isSkillRow(rawText)) {
      currentSectionLines.push({
        id: lineId,
        kind: LINE_KINDS.SKILL_ROW,
        text: rawText,
        leftText: rawText,
        rightText: ''
      });
      continue;
    }

    // 5. Subheading with rightText (e.g. Job Title / School / Date / Location)
    const { leftText, rightText } = extractLeftRightText(rawText);
    if (rightText || DATE_RANGE_REGEX.test(rawText) || SINGLE_DATE_REGEX.test(rawText)) {
      currentSectionLines.push({
        id: lineId,
        kind: LINE_KINDS.SUBHEADING,
        text: rawText,
        leftText: leftText || rawText,
        rightText: rightText || ''
      });
      continue;
    }

    // 6. Contact info if encountered later
    if (isContactLine(rawText)) {
      currentSectionLines.push({
        id: lineId,
        kind: LINE_KINDS.CONTACT,
        text: rawText,
        leftText: rawText,
        rightText: ''
      });
      continue;
    }

    // 7. Subheading check (short line before bullets that isn't a paragraph)
    const nextLine = linesToProcess[idx + 1]?.rawText;
    const isShortTitle = rawText.length < 70 && !rawText.endsWith('.');
    if (isShortTitle && nextLine && isBulletLine(nextLine)) {
      currentSectionLines.push({
        id: lineId,
        kind: LINE_KINDS.SUBHEADING,
        text: rawText,
        leftText: rawText,
        rightText: ''
      });
      continue;
    }

    // 8. Default: Paragraph
    currentSectionLines.push({
      id: lineId,
      kind: LINE_KINDS.PARAGRAPH,
      text: rawText,
      leftText: rawText,
      rightText: ''
    });
  }

  finalizeCurrentSection();

  // If candidateName not set, look at first line
  if (!candidateName && sections[0]?.lines[0]) {
    candidateName = sections[0].lines[0].text;
    if (sections[0].lines[0].kind === LINE_KINDS.PARAGRAPH) {
      sections[0].lines[0].kind = LINE_KINDS.NAME;
    }
  }

  // DRIFT GUARD:
  // Verify that the structured representation did not lose words or lines.
  const structuredText = sections
    .flatMap(s => s.lines)
    .map(l => l.text)
    .join(' ');
  
  const normalizedRaw = rawText.replace(/\s+/g, ' ').trim();
  const normalizedStructured = structuredText.replace(/\s+/g, ' ').trim();

  // Drift check: word count deviation
  const rawWords = normalizedRaw.split(/\s+/).filter(Boolean);
  const structuredWords = normalizedStructured.split(/\s+/).filter(Boolean);
  const wordDiff = Math.abs(rawWords.length - structuredWords.length);

  // If drift is more than 5% or 5 words, run safe fallback splitter
  if (wordDiff > Math.max(5, Math.round(rawWords.length * 0.05))) {
    console.warn(`[DRIFT GUARD] Drift detected (Raw: ${rawWords.length} words, Structured: ${structuredWords.length} words). Applying safe fallback.`);
    return fallbackSafeParser(rawText);
  }

  return {
    name: candidateName,
    sections
  };
}

/**
 * Fallback Safe Parser (Drift Guard)
 * Guarantees zero text loss by sequentially packaging each non-empty raw line.
 */
export function fallbackSafeParser(rawText) {
  const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let lineId = 1;

  const sectionLines = lines.map((text, idx) => {
    let kind = LINE_KINDS.PARAGRAPH;
    if (idx === 0) kind = LINE_KINDS.NAME;
    else if (isContactLine(text)) kind = LINE_KINDS.CONTACT;
    else if (isSectionTitle(text)) kind = LINE_KINDS.SECTION_TITLE;
    else if (isBulletLine(text)) kind = LINE_KINDS.BULLET;
    else if (isSkillRow(text)) kind = LINE_KINDS.SKILL_ROW;

    return {
      id: `line-${lineId++}`,
      kind,
      text: isBulletLine(text) ? text.replace(BULLET_START_REGEX, '').trim() : text,
      leftText: text,
      rightText: ''
    };
  });

  return {
    name: lines[0] || 'Candidate',
    sections: [
      {
        id: 'sec-1',
        title: 'RESUME_CONTENT',
        lines: sectionLines
      }
    ]
  };
}
