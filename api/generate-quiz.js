export const maxDuration = 10; // الحد الأقصى المسموح في خطة Vercel المجانية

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
    
    let prompt = "أنت خبير في إنشاء الاختبارات التعليمية.\n";
    prompt += "قم بإنشاء اختبار بناءً على:\n";
    prompt += "- الموضوع: " + topic + "\n";
    prompt += "- المحتوى: " + content + "\n";
    prompt += "- عدد الأسئلة: " + numQuestions + "\n";
    prompt += "- الصعوبة: " + difficulty + "\n\n";
    prompt += "يجب أن يكون الرد بصيغة JSON فقط، وبدون أي كلام إضافي، بهذا الشكل:\n";
    prompt += "{\n";
    prompt += "  \"questions\": [\n";
    prompt += "    {\n";
    prompt += "      \"question\": \"نص السؤال\",\n";
    prompt += "      \"options\": [\"أ\", \"ب\", \"ج\", \"د\"],\n";
    prompt += "      \"correctAnswer\": \"أ\"\n";
    prompt += "    }\n";
    prompt += "  ]\n";
    prompt += "}";

    // استخدام الموديل الحديث والمستقر
    const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=" + apiKey;

    // حماية: إيقاف الطلب إذا استغرق أكثر من 8 ثوانٍ
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const requestOptions = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1
        }
      }),
      signal: controller.signal
    };

    const response = await fetch(url, requestOptions);
    clearTimeout(timeoutId);

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error?.message || "Error from Google API");
    }

    let rawText = result.candidates[0].content.parts[0].text;
    let cleanText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
    let data = JSON.parse(cleanText);

    if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
      return res.status(502).json({ error: "AI failed to generate questions" });
    }

    return res.status(200).json(data);

  } catch (err) {
    console.error("Server Error:", err);
    if (err.name === 'AbortError') {
       return res.status(504).json({ error: "سيرفرات جوجل استغرقت وقتاً طويلاً. حاول مرة أخرى." });
    }
    return res.status(500).json({ error: err.message || "Server error" });
  }
}