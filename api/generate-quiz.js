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

    // قائمة بالموديلات المتاحة (لو الأول زحمة، بيجرب اللي بعده)
    const models = [
      "gemini-3.8-flash",
      "gemini-1.5-flash", 
      "gemini-1.5-pro"
    ];

    let finalResult = null;
    let lastErrorMessage = "لم نتمكن من الاتصال بالذكاء الاصطناعي.";

    // لفة عشان يجرب الموديلات واحد ورا التاني
    for (let i = 0; i < models.length; i++) {
      let modelName = models[i];
      let url = "https://generativelanguage.googleapis.com/v1beta/models/" + modelName + ":generateContent?key=" + apiKey;

      let requestOptions = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1
          }
        })
      };

      try {
        let response = await fetch(url, requestOptions);
        let result = await response.json();

        if (response.ok) {
          finalResult = result;
          break; // لقينا موديل شغال، اخرج من اللفة
        } else {
          lastErrorMessage = result.error?.message || "Error from model " + modelName;
        }
      } catch (err) {
        lastErrorMessage = err.message;
      }
    }

    if (!finalResult) {
      return res.status(503).json({ error: "السيرفرات مزدحمة جداً حالياً. جرب بعد دقيقة." });
    }

    let rawText = finalResult.candidates[0].content.parts[0].text;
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
}س