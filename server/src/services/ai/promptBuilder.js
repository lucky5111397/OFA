/**
 * Builds the structured prompt for AI models.
 * Preserves section order, line IDs, kinds, leftText, rightText.
 */
export function buildAnalysisPrompt({ structuredResume, jobDescription }) {
  const sectionsPayload = (structuredResume.sections || []).map((sec) => ({
    id: sec.id,
    title: sec.title,
    lines: (sec.lines || []).map((l) => ({
      id: l.id,
      kind: l.kind,
      text: l.text,
      leftText: l.leftText || l.text,
      rightText: l.rightText || ''
    }))
  }));

  const systemInstruction = `You are an expert ATS (Applicant Tracking System) optimization and technical resume coach.
Your job is to analyze the user's structured resume against the target job description.
CRITICAL RULES:
1. You MUST return ONLY valid JSON matching the exact schema specified below. No conversational text, no markdown codeblocks, no explanations outside the JSON.
2. The AI MUST NOT directly modify the resume. It only proposes changes.
3. Every recommendation MUST reference an existing stable line ID from the resume lines provided. NEVER create imaginary line IDs.
4. Focus recommendations on quantifiable metrics, missing keywords from the job description, active verbs, and Core Web Vitals / distributed systems impact where relevant.
5. Recommendation types MUST be one of:
   - "improve wording"
   - "strengthen impact"
   - "add measurable outcome"
   - "improve keyword alignment"
   - "improve skill relevance"
   - "improve clarity"
   - "reduce unnecessary wording"
   - "improve ATS relevance"
6. Priority MUST be "HIGH", "MEDIUM", or "LOW".
7. Status MUST be "PENDING".
8. Preserve single-page brevity: suggested lines should be concise, professional, and not cause excessive wrapping.
9. If a recommendation introduces a specific skill, tool, or keyword that is NOT currently mentioned in the candidate's resume, you MUST set "requiresHonestyConfirmation" to true.
10. NEVER destroy, alter, or remove URLs, emails, phone numbers, or hyperlinks present in the candidate's original text.

REQUIRED OUTPUT JSON SCHEMA:
{
  "matchScore": <integer between 0 and 100>,
  "verdict": "<short verdict, e.g. Strong Match (82%)>",
  "verdictDescription": "<1-2 sentence description explaining ATS fit and primary opportunities>",
  "matchedKeywords": ["<keyword1>", "<keyword2>", ...],
  "missingKeywords": [
    { "name": "<keyword>", "importance": "Critical" | "High" | "Medium" }
  ],
  "recommendations": [
    {
      "id": "rec-1",
      "targetLineId": "<exact existing line ID, e.g. line-8>",
      "type": "<one of the allowed types>",
      "originalText": "<exact existing text of the target line>",
      "suggestedText": "<improved replacement text>",
      "reason": "<why this change improves ATS match and recruiter impact>",
      "priority": "HIGH" | "MEDIUM" | "LOW",
      "status": "PENDING",
      "requiresHonestyConfirmation": <boolean>
    }
  ]
}`;

  const userPrompt = `TARGET JOB DESCRIPTION:
${jobDescription.trim()}

CURRENT STRUCTURED RESUME:
${JSON.stringify({ name: structuredResume.name || 'Candidate', sections: sectionsPayload }, null, 2)}

Analyze the resume against the job description and return the strict JSON schema.`;

  return { systemInstruction, userPrompt };
}
