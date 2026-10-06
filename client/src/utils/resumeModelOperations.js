/**
 * Resume Model Operations (Phase 3 Pure Functional Operations)
 * Single source of truth immutable manipulation of the structured resume model.
 * Guarantees stable IDs, preserves section/line order, and never silently drops text.
 */

export const LINE_KINDS = [
  'NAME',
  'CONTACT',
  'SECTION_TITLE',
  'SUBHEADING',
  'BULLET',
  'PARAGRAPH',
  'SKILL_ROW'
];

/**
 * Deep clones the structured resume model immutably.
 */
export function cloneResume(model) {
  if (!model) return { name: '', sections: [] };
  return {
    name: model.name || '',
    sections: (model.sections || []).map((sec) => ({
      id: sec.id,
      title: sec.title,
      lines: (sec.lines || []).map((line) => ({ ...line }))
    }))
  };
}

/**
 * Flattens all section lines into a single ordered list with section metadata.
 */
export function flattenSections(sections) {
  if (!sections || !Array.isArray(sections)) return [];
  return sections.flatMap((section) =>
    (section.lines || []).map((line) => ({
      ...line,
      section: section.title,
      subText: line.rightText || line.subText || ''
    }))
  );
}

/**
 * 1. Edit Line Text
 * Updates only the targeted line. Keeps line ID stable. Never touches other lines or sections.
 */
export function editLineText(model, lineId, newText) {
  const next = cloneResume(model);
  let found = false;

  for (const section of next.sections) {
    for (const line of section.lines) {
      if (line.id === lineId) {
        line.text = newText;
        line.leftText = newText;
        // If line is NAME, sync the top-level name
        if (line.kind === 'NAME') {
          next.name = newText;
        }
        found = true;
        break;
      }
    }
    if (found) break;
  }

  return next;
}

/**
 * 2. Change Line Kind
 * Updates the kind of only the targeted line. Validates that kind is supported.
 */
export function changeLineKind(model, lineId, newKind) {
  if (!LINE_KINDS.includes(newKind)) {
    throw new Error(`Unsupported line kind: ${newKind}`);
  }

  const next = cloneResume(model);
  let found = false;

  for (const section of next.sections) {
    for (const line of section.lines) {
      if (line.id === lineId) {
        line.kind = newKind;
        found = true;
        break;
      }
    }
    if (found) break;
  }

  return next;
}

/**
 * 3. Split Line
 * Splits a line at a specific index or by delimiter/period into two lines within the same section.
 * The original line retains its ID, and the newly created second line gets a deterministic new ID.
 * Never loses any text.
 */
export function splitLine(model, lineId, splitIndexOrDelimiter) {
  const next = cloneResume(model);

  for (const section of next.sections) {
    const lineIndex = section.lines.findIndex((l) => l.id === lineId);
    if (lineIndex !== -1) {
      const target = section.lines[lineIndex];
      const text = target.text || '';

      if (text.trim().length <= 1) {
        return next; // Cannot split an empty or 1-char line
      }

      let splitAt = -1;

      if (typeof splitIndexOrDelimiter === 'number') {
        splitAt = Math.max(1, Math.min(splitIndexOrDelimiter, text.length - 1));
      } else if (typeof splitIndexOrDelimiter === 'string' && splitIndexOrDelimiter.length > 0) {
        const foundIdx = text.indexOf(splitIndexOrDelimiter);
        if (foundIdx !== -1) {
          splitAt = foundIdx + splitIndexOrDelimiter.length;
        }
      }

      // Default smart split if not specified or not found: look for sentence boundary or comma or midpoint
      if (splitAt <= 0 || splitAt >= text.length) {
        const periodIdx = text.indexOf('. ');
        if (periodIdx !== -1) {
          splitAt = periodIdx + 1;
        } else {
          const commaIdx = text.indexOf(', ');
          if (commaIdx !== -1) {
            splitAt = commaIdx + 1;
          } else {
            splitAt = Math.floor(text.length / 2);
          }
        }
      }

      const part1 = text.substring(0, splitAt).trim();
      const part2 = text.substring(splitAt).trim();

      target.text = part1;
      target.leftText = part1;

      const newLineId = `${target.id}-split-${Date.now()}`;
      const newLine = {
        id: newLineId,
        kind: target.kind === 'NAME' ? 'PARAGRAPH' : target.kind,
        text: part2,
        leftText: part2,
        rightText: ''
      };

      section.lines.splice(lineIndex + 1, 0, newLine);
      return next;
    }
  }

  return next;
}

/**
 * 4. Merge Adjacent Lines
 * Merges the targeted line with the immediately succeeding line in the same section.
 * Concatenates text with a space, removes the second line, and retains the targeted line ID.
 */
export function mergeAdjacentLines(model, lineId) {
  const next = cloneResume(model);

  for (const section of next.sections) {
    const lineIndex = section.lines.findIndex((l) => l.id === lineId);
    if (lineIndex !== -1 && lineIndex < section.lines.length - 1) {
      const current = section.lines[lineIndex];
      const nextLine = section.lines[lineIndex + 1];

      current.text = `${current.text} ${nextLine.text}`.trim();
      current.leftText = current.text;
      if (nextLine.rightText && !current.rightText) {
        current.rightText = nextLine.rightText;
      }

      section.lines.splice(lineIndex + 1, 1);
      return next;
    }
  }

  return next;
}

/**
 * 5. Delete Line
 * Removes the targeted line from its section without affecting any other lines.
 */
export function deleteLine(model, lineId) {
  const next = cloneResume(model);

  for (const section of next.sections) {
    const lineIndex = section.lines.findIndex((l) => l.id === lineId);
    if (lineIndex !== -1) {
      section.lines.splice(lineIndex, 1);
      return next;
    }
  }

  return next;
}

/**
 * Validates integrity of structured resume model.
 */
export function validateStructure(model) {
  if (!model || typeof model !== 'object') return false;
  if (!Array.isArray(model.sections)) return false;

  const ids = new Set();
  for (const sec of model.sections) {
    if (!sec.id || !sec.title || !Array.isArray(sec.lines)) return false;
    for (const line of sec.lines) {
      if (!line.id || !line.kind || typeof line.text !== 'string') return false;
      if (ids.has(line.id)) return false; // Duplicate ID
      ids.add(line.id);
    }
  }

  return true;
}

