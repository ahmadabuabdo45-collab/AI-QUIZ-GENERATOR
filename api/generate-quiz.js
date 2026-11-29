import { GoogleGenerativeAI } from "@google/genai";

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
    const { topic, content, numQuestions, difficulty } = req.body;

    const ai = new GoogleGenerativeAI({ apiKey });
    
    const prompt = `
      أنت خبير في إنشاء الاختبارات التعليمية.
      قم بإنشاء اختبار بناءً على المعلومات التالية:
      - الموضوع: ${topic}
      - المحتوى: ${content}
      - عدد الأسئلة: ${numQuestions}
      - مستوى الصعوبة: ${difficulty}

      يجب أن يكون الرد بصيغة JSON فقط، وبدون أي كلام إضافي، بهذا الشكل:
      {
        "questions": [
          {
            "question": "السؤال",
            "options": ["أ", "ب", "ج", "د"],
            "correctAnswer": "أ"
          }
        ]
      }
    `;

    // غيرنا الموديل لموديل 1.5 الأكثر استقراراً
    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash", 
      contents: prompt,
      config: { 
        responseMimeType: "application/json", 
        temperature: 0.1,
      }
    });

    let rawText = response.text || "";
    console.log("الرد الخام من جوجل:", rawText); // عشان يظهر بالسجلات لو صار خطأ

    // حماية إضافية: إذا جوجل رجع رد فاضي
    if (!rawText || rawText.trim() === "") {
      return res.status(500).json({ error: "جوجل رجع رد فاضي. جرب تغير الموضوع أو المحتوى." });
    }

    // تنظيف النص من أي علامات
    let cleanText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
    
    let data;
    try {
      data = JSON.parse(cleanText);
    } catch (parseError) {
      return res.status(500).json({ error: "الرد مش JSON صافي. تفقد السجلات (Logs)." });
    }

    if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
      return res.status(502).json({ error: "الذكاء الاصطناعي ما قدرش يولد أسئلة. جرب تغير النص." });
    }

    return res.status(200).json(data);

  } catch (err) {
    console.error("Error details:", err);
    const msg = err instanceof Error ? err.message : String(err || "Server error");
    return res.status(500).json({ error: msg });
  }
}