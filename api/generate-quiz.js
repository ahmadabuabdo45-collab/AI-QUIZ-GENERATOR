import { GoogleGenerativeAI } from "@google/genai";

export const maxDuration = 60; // زيادة وقت التشغيل على Vercel

// دالة تنظيف النص واستخراج الـ JSON
function extractJson(raw) {
  const text = String(raw || "");
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error("لم يتم العثور على JSON في رد الذكاء الاصطناعي");
  }
  
  const jsonString = text.slice(firstBrace, lastBrace + 1);
  return JSON.parse(jsonString);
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
      model: "gemini-2.5-flash", // تأكد أن هذا هو الموديل الذي تستخدمه
      contents: prompt,
      config: { 
        responseMimeType: "application/json", 
        temperature: 0.1,
        maxOutputTokens: 4096 
      }
    });

    // استخراج البيانات وتحويلها لـ JSON
    const data = extractJson(response.text);

    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      return res.status(502).json({ error: "Model returned empty questions" });
    }

    return res.status(200).json(data);

  } catch (err) {
    console.error("Error details:", err);
    const msg = err instanceof Error ? err.message : String(err || "Server error");
    return res.status(500).json({ error: msg });
  }
}