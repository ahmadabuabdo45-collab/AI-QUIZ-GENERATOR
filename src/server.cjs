require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { GoogleGenAI, Type } = require("@google/genai");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    hasKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post("/api/generate-quiz", upload.single("pdf"), async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: "GEMINI_API_KEY غير موجود في ملف .env",
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const { topic, content, difficulty = "متوسط", count = 5 } = req.body;
    const questionCount = Number(count) || 5;

    const parts = [];

    if (req.file) {
      parts.push({
        inlineData: {
          data: req.file.buffer.toString("base64"),
          mimeType: req.file.mimetype || "application/pdf",
        },
      });
    }

    const promptText = `
أنشئ اختباراً اختيار من متعدد باللغة العربية بناءً على المعطيات التالية:
- موضوع الاختبار: ${topic || "غير محدد"}
- المادة الدراسية أو المحتوى: ${content || "استفد من الملف المرفق إن وجد"}
- مستوى الصعوبة: ${difficulty}
- عدد الأسئلة: ${questionCount}

أعد النتيجة بصيغة JSON فقط حسب المخطط المطلوب.
`.trim();

    parts.push(promptText);

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: parts,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correctAnswer: { type: Type.STRING },
              explanation: { type: Type.STRING },
            },
            required: ["question", "options", "correctAnswer"],
          },
        },
      },
    });

    const rawText = response.text;
    const questions = JSON.parse(rawText);

    return res.status(200).json({ questions });
  } catch (err) {
    console.error("FULL QUIZ ERROR:", err);
    return res.status(500).json({
      error: err?.message || String(err),
    });
  }
});

app.use((error, req, res, next) => {
  res.status(400).json({
    error: error.message || "حدث خطأ أثناء رفع الملف.",
  });
});

app.listen(PORT, () => {
  console.log("AI Quiz Server running at http://localhost:" + PORT);
});