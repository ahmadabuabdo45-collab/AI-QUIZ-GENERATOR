import { useState } from "react";

export default function App() {
const [topic, setTopic] = useState("الفضاء");
const [content, setContent] = useState(
"المجموعة الشمسية تتكون من الشمس وثمانية كواكب تدور حولها، أقربها عطارد وأبعدها نبتون. الأرض هي الكوكب الثالث وتدور حولها القمر، بينما يتميز المشتري بكونه أكبر الكواكب وزحل بحلقاته الجليدية الواضحة. المجرة التي ننتمي إليها تُسمى درب التبانة وتحتوي على مليارات النجوم."
);
const [questionCount, setQuestionCount] = useState(5);
const [difficulty, setDifficulty] = useState("سهل");
const [loading, setLoading] = useState(false);
const [error, setError] = useState("");
const [quiz, setQuiz] = useState(null);
const [answers, setAnswers] = useState({});

async function handleGenerate(e) {
if (e && e.preventDefault) e.preventDefault();
setError("");
setLoading(true);
setQuiz(null);
setAnswers({});

const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 15000);

try {
  const res = await fetch("/api/generate-quiz", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: controller.signal,
    body: JSON.stringify({
      topic: String(topic || "").trim(),
      content: String(content || "").trim(),
      questionCount: Number(questionCount) || 5,
      difficulty: String(difficulty || "سهل"),
    }),
  });

  const rawText = await res.text();
  let data = {};
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error("تعذر قراءة رد السيرفر، جرّب مرة أخرى.");
  }

  if (!res.ok) {
    const msg =
      typeof data?.error === "string"
        ? data.error
        : "تعذر إنشاء الاختبار حالياً، جرّب مرة أخرى.";
    throw new Error(msg);
  }

  if (!Array.isArray(data?.questions) || data.questions.length === 0) {
    throw new Error("لم يتم استلام أسئلة صالحة، جرّب مرة أخرى.");
  }

  setQuiz(data.questions);
} catch (err) {
  if (err?.name === "AbortError") {
    setError("انتهت مهلة الانتظار، اضغط إنشاء الاختبار مرة أخرى.");
  } else {
    setError(String(err?.message || "حدث خطأ غير متوقع."));
  }
} finally {
  clearTimeout(timeoutId);
  setLoading(false);
}
}

return (
<div dir="rtl" className="min-h-screen bg-[#0f172a] text-white p-4">
  <div className="max-w-xl mx-auto space-y-4">
    <h1 className="text-xl font-bold text-center">QuizAI - منشئ الاختبارات</h1>

    <form onSubmit={handleGenerate} noValidate className="space-y-4 bg-[#1e293b] p-4 rounded-xl">
      <div>
        <label className="block mb-1 text-sm">موضوع الاختبار</label>
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full p-2.5 rounded-lg bg-[#0f172a] border border-slate-700 text-white"
        />
      </div>

      <div>
        <label className="block mb-1 text-sm">المادة الدراسية أو المحتوى</label>
        <textarea
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full p-2.5 rounded-lg bg-[#0f172a] border border-slate-700 text-white"
        />
      </div>

      <div>
        <label className="block mb-1 text-sm">عدد الأسئلة</label>
        <select
          value={questionCount}
          onChange={(e) => setQuestionCount(Number(e.target.value))}
          className="w-full p-2.5 rounded-lg bg-[#0f172a] border border-slate-700 text-white"
        >
          <option value={3}>3 أسئلة</option>
          <option value={5}>5 أسئلة</option>
          <option value={8}>8 أسئلة</option>
        </select>
      </div>

      <div>
        <label className="block mb-1 text-sm">مستوى الصعوبة</label>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="w-full p-2.5 rounded-lg bg-[#0f172a] border border-slate-700 text-white"
        >
          <option value="سهل">سهل</option>
          <option value="متوسط">متوسط</option>
          <option value="صعب">صعب</option>
        </select>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/80 border border-red-500 text-red-200 text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 font-semibold"
      >
        {loading ? "جاري إنشاء الأسئلة..." : "إنشاء الاختبار"}
      </button>
    </form>

    {Array.isArray(quiz) && (
      <div className="space-y-3 bg-[#1e293b] p-4 rounded-xl">
        {quiz.map((q, idx) => (
          <div key={idx} className="p-3 rounded-lg bg-[#0f172a] space-y-2">
            <p className="font-semibold">
              {idx + 1}. {q.question}
            </p>
            <div className="space-y-1.5">
              {(q.options || []).map((opt, oIdx) => (
                <button
                  key={oIdx}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                  className={`w-full text-right p-2 rounded border text-sm ${
                    answers[idx] === oIdx
                      ? "bg-indigo-600 border-indigo-400"
                      : "bg-slate-900 border-slate-700"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            {answers[idx] !== undefined && (
              <p className="text-xs text-emerald-300">
                الإجابة الصحيحة: {(q.options || [])[q.answer] ?? q.answer} — {q.explanation || ""}
              </p>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
</div>
);
}
