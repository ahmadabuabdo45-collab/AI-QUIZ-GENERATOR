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
    
    const prompt = "أنت خبير في إنشاء الاختبارات التعليمية.\n" +
      "قم بإنشاء اختبار بناءً على:\n" +
      "- الموضوع: " + topic + "\n" +
      "- المحتوى: " + content + "\n" +
      "- عدد الأسئلة: " + numQuestions + "\n" +
      "- الصعوبة: " + difficulty + "\n\n" +
      "يجب أن يكون الرد بصيغة JSON فقط، وبدون أي كلام إضافي، بهذا الشكل:\n" +
      "{\n" +
      "  \"questions\": [\n" +
      "    {\n" +
      "      \"question\": \"نص السؤال\",\n" +
      "      \"options\": [\"أ\", \"ب\", \"ج\", \"د\"],\n" +
      "      \"correctAnswer\": \"أ\"\n" +
      "    }\n" +
      "  ]\n" +
      "}";

    // استخدمنا v1 بدل v1beta وموديل 1.5-flash المستقر
    const url = "https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=" + apiKey;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1
        }
      })
    });

    const result = await response.json();

    if (!response.ok) {
      // لو جوجل ردت بخطأ، هنطلع الرسالة الحقيقية
      throw new Error(result.error?.message || "خطأ من سيرفر جوجل");
    }

    let rawText = result.candidates[0].content.parts[0].text;
    let cleanText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
    let data = JSON.parse(cleanText);

    if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
      return res.status(502).json({ error: "الذكاء الاصطناعي لم يتمكن من توليد أسئلة. جرب مرة أخرى." });
    }

    return res.status(200).json(data);

  } catch (err) {
    console.error("Server Error:", err);
    return res.status(500).json({ error: err.message || "Server error" });
  }
}