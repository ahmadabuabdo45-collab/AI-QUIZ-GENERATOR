 import { GoogleGenAI } from "@google/genai";

function extractJson(raw) {
  const txt = String(raw || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const s = txt.indexOf("{");
  const e = txt.lastIndexOf("}");
  return JSON.parse(s !== -1 && e !== -1 ? txt.slice(s, e + 1) : txt);
}

export const maxDuration = 60;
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

    const sourcePart = content ? "SOURCE TEXT:\n" + content : "TOPIC:\n" + topic;
    const prompt =
      "Create " +
      questionCount +
      " multiple-choice questions (" +
      difficulty +
      ") in Arabic for: " +
      topic +
      "\n\n" +
      sourcePart +
      "\n\nUse only facts from SOURCE TEXT when provided. Return valid JSON only:\n" +
      '{"questions":[{"question":"...","options"🙁"...","...","...","..."],"answer":0,"explanation":"..."}]}';

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: { responseMimeType: "application/json", temperature: 0.1 },
    });

    const data = extractJson(response?.text);
    console.log("الرد اللي رجع من جوجل:", response.text);
    if (!Array.isArray(data?.questions) || data.questions.length === 0) {
      return res.status(502).json({ error: "Model returned empty questions" });
    }

    return res.status(200).json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err || "Server error");
    return res.status(500).json({ error: msg });
  }
}