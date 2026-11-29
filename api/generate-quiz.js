import { GoogleGenerativeAI } from "@google/genai";

// السطر ده هو اللي بيخلي Vercel يستنى 60 ثانية بدل ما يقفل الاتصال
export const maxDuration = 60; 

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is missing" });
  }

  try {
    const { topic, content, numQuestions, difficulty } = req.body;
    const ai = new GoogleGenerativeAI({ apiKey });
    
    const prompt = `
      أنت خبير في إنشاء الاختبارات التعليمية.
      قم بإنشاء اختبار بناءً على:
      - الموضوع: ${topic}
      - المحتوى: ${content}
      - عدد الأسئلة: ${numQuestions}
      - الصعوبة: ${difficulty}

      يجب أن يكون الرد بصيغة JSON فقط، وبدون أي كلام إضافي، بهذا الشكل:
      {
        "questions": [
          {
            "question": "نص السؤال",
            "options": ["أ", "ب", "ج", "د"],
            "correctAnswer": "أ"
          }
        ]
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash", 
      contents: prompt,
      config: { 
        responseMimeType: "application/json", 
        temperature: 0.1,
      }
    });

    let rawText = response.text || "";
    if (!rawText || rawText.trim() === "") {
      return res.status(500).json({ error: "Empty response from AI" });
    }

    let cleanText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
    let data = JSON.parse(cleanText);

    if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
      return res.status(502).json({ error: "AI failed to generate questions" });
    }

    return res.status(200).json(data);

  } catch (err) {
    console.error("Server Error:", err);
    return res.status(500).json({ error: err.message || "Server error" });
  }
}