import { GoogleGenAI } from "@google/genai";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const withTimeout = (promise, ms) =>
Promise.race([
promise,
new Promise((_, reject) =>
  setTimeout(() => reject(new Error("Request timeout, please try again.")), ms)
),
]);

function parseQuizJson(rawText) {
const cleaned = String(rawText || "")
.replace(/^```(?:json)?s*/i, "")
.replace(/s*```$/i, "")
.trim();
const start = cleaned.indexOf("{");
const end = cleaned.lastIndexOf("}");
const jsonPart = start !== -1 && end !== -1 ? cleaned.slice(start, end + 1) : cleaned;
return JSON.parse(jsonPart);
}

export default async function handler(req, res) {
if (req.method !== "POST") {
return res.status(405).json({ error: "Method not allowed" });
}

const apiKey = (process.env.GEMINI_API_KEY || "").trim();
if (!apiKey) {
return res.status(500).json({ error: "GEMINI_API_KEY is missing in Vercel" });
}

try {
const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
const topic = String(body.topic || "").trim() || "General";
const content = String(body.content || "").trim().slice(0, 4000);
const questionCount = Math.min(Math.max(Number(body.questionCount) || 5, 1), 15);
const difficulty = String(body.difficulty || "متوسط").trim();

const model = "gemini-3.5-flash-lite";
const contextBlock = content
  ? "SOURCE TEXT:
" + content
  : "TOPIC:
" + topic;

const prompt = [
  "Create " + questionCount + " multiple-choice questions (" + difficulty + ") in Arabic about: " + topic,
  "",
  contextBlock,
  "",
  "STRICT RULES:",
  "- Use ONLY facts explicitly present in SOURCE TEXT when SOURCE TEXT is provided. Do not add external information.",
  "- Return valid JSON only in this exact structure:",
  '{"questions":[{"question":"...","options"🙁"...","...","...","..."],"answer":0,"explanation":"..."}]}',
].join("
");

const ai = new GoogleGenAI({ apiKey });
let lastError = new Error("Failed to generate quiz");

for (let attempt = 1; attempt <= 2; attempt++) {
  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      }),
      8500
    );

    const parsed = parseQuizJson(response?.text);
    if (!Array.isArray(parsed?.questions) || parsed.questions.length === 0) {
      throw new Error("No questions returned by model.");
    }

    return res.status(200).json(parsed);
  } catch (err) {
    lastError = err instanceof Error ? err : new Error(String(err || "Unknown error"));
    if (attempt < 2) {
      await sleep(250);
    }
  }
}

throw lastError;
} catch (err) {
const msg = err instanceof Error ? err.message : String(err || "Failed to generate quiz");
const isBusy =
  msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("high demand");

return res.status(isBusy ? 503 : 500).json({
  error: isBusy
    ? "Server is currently busy, press generate quiz again in a few seconds."
    : msg,
});
}
}
