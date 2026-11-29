import { GoogleGenAI } from "@google/genai";

const withTimeout = (promise, ms) =>
Promise.race([
promise,
new Promise((_, reject) =>
  setTimeout(() => reject(new Error("Request timeout, please try again.")), ms)
),
]);

function cleanModelName(raw) {
const cleaned = String(raw || "").trim().replace(/^models\//i, "");
if (!/^[a-zA-Z0-9._-]+$/.test(cleaned)) return "gemini-3.5-flash-lite";
if (cleaned === "gemini-2.5-flash-lite") return "gemini-3.5-flash-lite";
return cleaned;
}

function extractJsonObject(text) {
const raw = String(text || "").trim();
const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
const candidate = fenced ? fenced[1].trim() : raw;
const start = candidate.indexOf("{");
const end = candidate.lastIndexOf("}");
const slice = start !== -1 && end !== -1 ? candidate.slice(start, end + 1) : candidate;
return JSON.parse(slice);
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
const { topic, content, questionCount = 5, difficulty = "?????" } = body;

const cleanTopic = String(topic || "").trim() || "General";
const cleanContent = String(content || "").trim().slice(0, 2000);
const primary = cleanModelName(process.env.GEMINI_MODEL);
const models = [...new Set(["gemini-3.5-flash-lite", primary, "gemini-3.8-flash-lite"])];

const ai = new GoogleGenAI({ apiKey });
const prompt = `Create ${questionCount} multiple-choice questions (${difficulty}) in Arabic about: ${cleanTopic}.
Stick strictly to this content:
${cleanContent || cleanTopic}

Return valid JSON only:
{"questions":[{"question":"...","options"??"...","...","...","..."],"answer":0,"explanation":"..."}]}`;

let lastErr;
for (const model of models) {
  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model,
        contents: prompt,
        config: { responseMimeType: "application/json", temperature: 0.2 },
      }),
      9000
    );

    const parsed = extractJsonObject(response?.text);
    if (!Array.isArray(parsed?.questions) || parsed.questions.length === 0) {
      throw new Error("Empty questions array returned by model.");
    }
    return res.status(200).json(parsed);
  } catch (err) {
    lastErr = err;
  }
}

throw lastErr;
} catch (err) {
const msg = String(err?.message || "Failed to generate quiz");
const isBusy =
  msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("high demand");
return res.status(isBusy ? 503 : 500).json({
  error: isBusy
    ? "Server is currently busy, press generate quiz again in a few seconds."
    : msg,
});
}
}
