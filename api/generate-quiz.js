import { GoogleGenAI } from "@google/genai";

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("Request timeout, please try again.")), ms))]);

function cleanModelName(raw) {
const cleaned = String(raw || "").trim().replace(/^models\//i, "");
return /^[a-zA-Z0-9._-]+$/.test(cleaned) ? cleaned : "gemini-2.5-flash";
}

export default async function handler(req, res) {
if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
const apiKey = (process.env.GEMINI_API_KEY || "").trim();
if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY is missing in Vercel" });
try {
const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
const { topic, content, questionCount = 5, difficulty = "?????" } = body;
const cleanTopic = String(topic || "").trim() || "General";
const cleanContent = String(content || "").trim().slice(0, 2000);
const primary = cleanModelName(process.env.GEMINI_MODEL);
const models = [...new Set([primary, "gemini-2.5-flash", "gemini-2.5-flash-lite"])];
const ai = new GoogleGenAI({ apiKey });
const prompt = Create ${questionCount} multiple-choice questions (${difficulty}) in Arabic about: ${cleanTopic}.\nStick strictly to this content:\n${cleanContent || cleanTopic}\n\nReturn valid JSON only:\n{"questions":[{"question":"...","options":["...","...","...","..."],"answer":0,"explanation":"..."}]};
let lastErr;
for (const model of models) {
  try {
    const response = await withTimeout(
      ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: "application/json", temperature: 0.2 } }),
      8000
    );
    const text = String(response?.text || "{}").trim();
    return res.status(200).json(JSON.parse(text));
  } catch (err) {
    lastErr = err;
  }
}
throw lastErr;
} catch (err) {
const msg = String(err?.message || "Failed to generate quiz");
const isBusy = msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("high demand");
return res.status(isBusy ? 503 : 500).json({
  error: isBusy ? "Server is currently busy, press generate quiz again in a few seconds." : msg
});
}
}
