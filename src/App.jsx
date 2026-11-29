import { useState } from "react";
import "./App.css";

function App() {
  const [material, setMaterial] = useState("");
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState("5");
  const [difficulty, setDifficulty] = useState("متوسط");
  const [pdf, setPdf] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [finished, setFinished] = useState(false);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generateQuiz() {
    if (!topic.trim() && !material.trim() && !pdf) {
      setError("DEBUG_ERR: " + String(err?.status || "") + " | " + String(err?.message || err || ""));
      return;
    }

    setError("DEBUG_ERR: " + String(err?.status || "") + " | " + String(err?.message || err || ""));
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("topic", topic);
      formData.append("material", material);
      formData.append("count", count);
      formData.append("difficulty", difficulty);

      if (pdf) {
        formData.append("pdf", pdf);
      }

      const response = await fetch("/api/generate-quiz", {
  method: "POST",
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "تعذر إنشاء الاختبار.");
      }

      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error("لم يتم إنشاء أسئلة. حاول مرة أخرى.");
      }

      setQuestions(data.questions);
      setAnswers({});
      setFinished(false);
      setStarted(true);
    } catch (err) {
      setError("DEBUG_ERR: " + String(err?.status || "") + " | " + String(err?.message || err || ""));
    } finally {
      setLoading(false);
    }
  }

  function chooseAnswer(questionIndex, optionIndex) {
    if (finished) return;

    setAnswers((previous) => ({
      ...previous,
      [questionIndex]: optionIndex,
    }));
  }

  function calculateScore() {
    return questions.reduce(
      (total, question, index) =>
        total + (answers[index] === question.answer ? 1 : 0),
      0
    );
  }

  function resetQuiz() {
    setStarted(false);
    setFinished(false);
    setQuestions([]);
    setAnswers({});
    setError("DEBUG_ERR: " + String(err?.status || "") + " | " + String(err?.message || err || ""));
  }

  const score = calculateScore();
  const percentage = questions.length
    ? Math.round((score / questions.length) * 100)
    : 0;

  return (
    <div className="app" dir="rtl">
      <header className="navbar">
        <div className="brand">
          <div className="brand-icon">✦</div>
          <div>
            <h2>Quiz<span>AI</span></h2>
            <small>التعلم بطريقة أذكى</small>
          </div>
        </div>
        <div className="nav-status">
          <span className="status-dot"></span>
          منصة تعليمية ذكية
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-badge">✦ مدعوم بتقنيات الذكاء الاصطناعي</div>
          <h1>
            حوّل دراستك إلى
            <br />
            <span>اختبار ذكي</span>
          </h1>
          <p>
            أنشئ اختبارات تعليمية تفاعلية، اختبر معلوماتك،
            واكتشف مستواك بطريقة سهلة وسريعة.
          </p>
          <div className="hero-stats">
            <div><strong>AI</strong><small>تقنيات ذكية</small></div>
            <div><strong>MCQ</strong><small>اختيار من متعدد</small></div>
            <div><strong>100%</strong><small>تقييم فوري</small></div>
          </div>
        </section>

        {!started ? (
          <section className="generator">
            <div className="section-heading">
              <div className="heading-icon">✧</div>
              <div>
                <h2>إنشاء اختبار جديد</h2>
                <p>أدخل تفاصيل الاختبار للبدء</p>
              </div>
            </div>

            <div className="form-group">
              <label>موضوع الاختبار</label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="مثال: أساسيات الذكاء الاصطناعي"
              />
            </div>

            <div className="form-group">
              <label>المادة الدراسية أو المحتوى</label>
              <textarea
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="الصق هنا النص أو ملخص الدرس..."
                rows="5"
              />
            </div>

            <div className="form-group">
              <label>رفع ملف PDF</label>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setPdf(e.target.files?.[0] || null)}
              />
              {pdf && (
                <small className="field-hint">
                  الملف المختار: {pdf.name}
                </small>
              )}
            </div>

            <div className="settings-grid">
              <div className="form-group">
                <label>عدد الأسئلة</label>
                <select value={count} onChange={(e) => setCount(e.target.value)}>
                  <option value="5">5 أسئلة</option>
                  <option value="10">10 أسئلة</option>
                  <option value="15">15 سؤالاً</option>
                  <option value="20">20 سؤالاً</option>
                </select>
              </div>
              <div className="form-group">
                <label>مستوى الصعوبة</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                >
                  <option>سهل</option>
                  <option>متوسط</option>
                  <option>صعب</option>
                </select>
              </div>
            </div>

            {error && <div className="error-message">{error}</div>}

            <button
              className="generate-btn"
              onClick={generateQuiz}
              disabled={loading}
            >
              <span>✦</span>
              {loading ? "جاري إنشاء الأسئلة..." : "إنشاء الاختبار"}
              <span className="btn-arrow">←</span>
            </button>

            <p className="privacy-note">
              ✧ يتم إنشاء الأسئلة باستخدام الذكاء الاصطناعي
            </p>
          </section>
        ) : (
          <section className="quiz-panel">
            {!finished ? (
              <>
                <div className="quiz-top">
                  <div>
                    <span className="eyebrow">اختبار تفاعلي</span>
                    <h2>{topic || "اختبار المادة المرفقة"}</h2>
                  </div>
                  <button className="back-btn" onClick={resetQuiz}>رجوع</button>
                </div>

                <div className="progress-info">
                  <span>تقدمك في الاختبار</span>
                  <strong>{Object.keys(answers).length} / {questions.length}</strong>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width:
                        (Object.keys(answers).length / questions.length) * 100 +
                        "%",
                    }}
                  ></div>
                </div>

                {questions.map((question, index) => (
                  <div className="question-card" key={index}>
                    <span className="question-number">السؤال {index + 1}</span>
                    <h3>{question.question}</h3>
                    <div className="options">
                      {question.options.map((option, optionIndex) => (
                        <button
                          key={optionIndex}
                          className={`option ${
                            answers[index] === optionIndex ? "selected" : ""
                          }`}
                          onClick={() => chooseAnswer(index, optionIndex)}
                        >
                          <span className="option-letter">
                            {["أ", "ب", "ج", "د"][optionIndex]}
                          </span>
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <button
                  className="generate-btn"
                  disabled={Object.keys(answers).length !== questions.length}
                  onClick={() => setFinished(true)}
                >
                  تسليم الاختبار وعرض النتيجة
                  <span className="btn-arrow">←</span>
                </button>

                <p className="privacy-note">
                  أجب عن جميع الأسئلة قبل تسليم الاختبار.
                </p>
              </>
            ) : (
              <div className="result">
                <div className="result-icon">🏆</div>
                <span className="eyebrow">اكتمل الاختبار</span>
                <h2>نتيجتك النهائية</h2>

                <div className="score-circle">
                  <strong>{percentage}%</strong>
                  <span>{score} من {questions.length}</span>
                </div>

                <h3>
                  {percentage >= 80
                    ? "ممتاز! أداء رائع 👏"
                    : percentage >= 50
                    ? "جيد! استمر في التعلم 💪"
                    : "لا تستسلم، حاول مرة أخرى 🌱"}
                </h3>

                <div className="result-details">
                  <div><strong>{score}</strong><span>إجابات صحيحة</span></div>
                  <div>
                    <strong>{questions.length - score}</strong>
                    <span>إجابات خاطئة</span>
                  </div>
                </div>

                <h3 className="review-title">مراجعة الإجابات</h3>

                {questions.map((question, index) => (
                  <div className="review-card" key={index}>
                    <strong>{index + 1}. {question.question}</strong>
                    <p className={answers[index] === question.answer ? "correct" : "wrong"}>
                      إجابتك: {question.options[answers[index]]}
                    </p>
                    <p className="correct">
                      الإجابة الصحيحة: {question.options[question.answer]}
                    </p>
                    <small>{question.explanation}</small>
                  </div>
                ))}

                <button className="generate-btn" onClick={resetQuiz}>
                  إنشاء اختبار جديد
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      <footer>
        <div className="footer-brand">QuizAI ✦</div>
        <p>مشروع تعليمي تطبيقي باستخدام أدوات الذكاء الاصطناعي</p>
        <small>©️ 2026 QuizAI — جميع الحقوق محفوظة</small>
      </footer>
    </div>
  );
}

export default App;
