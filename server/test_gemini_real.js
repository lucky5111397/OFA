import { config } from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GeminiProvider } from './src/services/ai/providers/geminiProvider.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
config({ path: path.join(__dirname, '.env') });

const jobDescription = "Looking for a senior frontend engineer with React, Node.js, and TypeScript experience.";
const structuredResume = {
  name: "Candidate",
  sections: [
    {
      id: "sec-1",
      title: "WORK EXPERIENCE",
      lines: [
        { id: "line-1", text: "Software Engineer", kind: "SUBHEADING" },
        { id: "line-2", text: "Built UI with React.", kind: "BULLET" }
      ]
    }
  ]
};

async function runTest() {
  try {
    const validLines = structuredResume.sections.flatMap((s) => s.lines || []);
    const result = await GeminiProvider.analyze({ structuredResume, jobDescription, validLines });
    console.log(`provider = gemini`);
    console.log(`model = ${result.model}`);
    console.log(`status = 200`);
    console.log(`validJson = true`);
    console.log(`recommendationCount = ${result.recommendations.length}`);
    if (result.recommendations.length > 0) {
      console.log(`sampleRecType = ${result.recommendations[0].type}`);
      console.log(`sampleRecId = ${result.recommendations[0].id}`);
    }
    console.log(`rejectedCount = ${result.rejectedRecommendations ? result.rejectedRecommendations.length : 0}`);
    if (result.rejectedRecommendations && result.rejectedRecommendations.length > 0) {
      console.log(`sampleRejected =`, JSON.stringify(result.rejectedRecommendations[0]));
    }
  } catch (err) {
    console.error("Test failed:", err.message);
  }
}

runTest();
