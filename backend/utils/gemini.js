import fetch from 'node-fetch';
import dotenv from 'dotenv';
dotenv.config();

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;

/**
 * Analyse legal document text using Gemini 2.5 Flash.
 * Returns structured JSON with clauses, classification, urgency, summary.
 */
export const analyseWithGemini = async (rawText, language = 'English') => {
  const prompt = `
You are RightKnow, a legal rights assistant helping Indian citizens understand their legal documents.

Analyse the following legal document text and respond ONLY with valid JSON (no markdown, no explanation outside JSON).

Language for plain-language explanations: ${language}

Return this exact structure:
{
  "summary": "A 2-3 sentence plain overview of what this document is about.",
  "category": "One of: Tenant Rights | Consumer Protection | Labour Law | Criminal | Family Law",
  "urgency": "High | Medium | Low",
  "urgencyReason": "Brief reason for urgency rating, mention deadlines/dates if found.",
  "clauses": [
    {
      "title": "Short clause name",
      "original": "Verbatim excerpt from the document",
      "plain": "Plain-language explanation in ${language}"
    }
  ],
  "userRights": ["Right 1", "Right 2", "Right 3"],
  "recommendedActions": ["Action 1", "Action 2"]
}

Extract 3-6 most important clauses. If no clear clauses, summarise the key points.

Document text:
${rawText.substring(0, 8000)}
`;

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 8192,
    },
  };

  const response = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error: ${err}`);
  }

const responseBody = await response.json();

console.log(
  "Gemini Response:",
  JSON.stringify(responseBody, null, 2)
);

const text =
  responseBody.candidates?.[0]?.content?.parts?.[0]?.text || "";

console.log("Generated Text:");
console.log(text);

const clean = text
  .replace(/```json/g, "")
  .replace(/```/g, "")
  .trim();

try {
  return JSON.parse(clean);
} catch (err) {
  console.log("Failed JSON:");
  console.log(clean);

  throw new Error("Failed to parse Gemini response as JSON.");
}

};
