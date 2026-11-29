import { GoogleGenAI } from "@google/genai";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is missing in Vercel" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { topic, content, questionCount = 5, difficulty = "متوسط" } = body;

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `أنشئ اختبار اختيار من متعدد (${questionCount} أسئلة) بمستوى صعوبة (${difficulty}) حول الموضوع: ${topic || "عام"}.
المحتوى الدراسي:
${content || "لا يوجد محتوى إضافي"}

أعد النتيجة بصيغة JSON فقط بالشكل التالي:
{"questions":[{"question":"نص السؤال","options"🙁"خيار 1","خيار 2","خيار 3","خيار 4"],"answer":0,"explanation":"شرح مختصر"}]}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "{}";
    const data = JSON.parse(text);
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to generate quiz" });
  }
}