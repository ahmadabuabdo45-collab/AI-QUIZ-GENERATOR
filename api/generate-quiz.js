import { GoogleGenerativeAI } from "@google/genai";

export const maxDuration = 60; // زيادة وقت التشغيل على Vercel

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

    // إعداد الذكاء الاصطناعي
    const ai = new GoogleGenerativeAI({ apiKey });
    
    // صياغة الطلب لجوجل
    const prompt = `
      أنت خبير في إنشاء الاختبارات التعليمية.
      قم بإنشاء اختبار بناءً على المعلومات التالية:
      - الموضوع: ${topic}
      - المحتوى: ${content}
      - عدد الأسئلة: ${numQuestions}
      - مستوى الصعوبة: ${difficulty}

      يجب أن يكون الرد بصيغة JSON فقط، وبدون أي كلام إضافي أو علامات ماركداون، بهذا الشكل بالضبط:
      {
        "questions": [
          {
            "question": "نص السؤال هنا",
            "options": ["خيار 1", "خيار 2", "خيار 3", "خيار 4"],
            "correctAnswer": "الخيار الصحيح"
          }
        ]
      }
    `;

    // طلب الرد من Gemini
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash", 
      contents: prompt,
      config: { 
        responseMimeType: "application/json", 
        temperature: 0.1,
        maxOutputTokens: 4096 
      }
    });

    // استخراج النص وتنظيفه من أي علامات إضافية
    let rawText = response.text || "";
    let cleanText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
    
    // تحويل النص إلى JSON
    let data;
    try {
      data = JSON.parse(cleanText);
    } catch (parseError) {
      console.error("Raw AI Response:", rawText);
      return res.status(500).json({ error: "الذكاء الاصطناعي رجع كلام غير مفهوم بدل الـ JSON. جرب تغير الموضوع." });
    }

    // التأكد من وجود الأسئلة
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