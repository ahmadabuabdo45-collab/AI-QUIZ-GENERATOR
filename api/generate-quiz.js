import { GoogleGenAI } from "@google/genai";

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("انتهت المهلة، جرّب مرة أخرى.")), ms))]);

export default async function handler(req, res) {
if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY is missing in Vercel" });
try {
const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
const { topic, content, questionCount = 5, difficulty = "متوسط" } = body;
const cleanTopic = (topic || "").trim() || "عام";
const cleanContent = (content || "").trim().slice(0, 2000);
const primary = (process.env.GEMINI_MODEL || "gemini-3.8-flash").trim();
const models = [...new Set([primary, "gemini-3.8-flash-lite", "gemini-2.5-flash-lite"])];
const ai = new GoogleGenAI({ apiKey });
const prompt = أنشئ ${questionCount} أسئلة اختيار من متعدد (${difficulty}) بالعربية حول: ${cleanTopic}.\nالتزم بالمحتوى التالي فقط:\n${cleanContent || cleanTopic}\n\nأعد JSON فقط:\n{"questions":[{"question":"سؤال","options":["أ","ب","ج","د"],"answer":0,"explanation":"شرح قصير"}]};
let lastErr;
for (const model of models) {
  try {
    const response = await withTimeout(
      ai.models.generateContent({ model, contents: prompt, config: { responseMimeType: "application/json", temperature: 0.2 } }),
      7000
    );
    return res.status(200).json(JSON.parse(response.text || "{}"));
  } catch (err) {
    lastErr = err;
  }
}
throw lastErr;
} catch (err) {
const msg = String(err?.message || "فشل إنشاء الاختبار");
const isBusy = msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("high demand");
return res.status(isBusy ? 503 : 500).json({
  error: isBusy ? "السيرفر مضغوط حالياً، اضغط إنشاء الاختبار بعد ثوانٍ." : msg
});
}
}
