import React, { useState } from 'react';
import './App.css';

function App() {
  const [topic, setTopic] = useState('');
  const [content, setContent] = useState('');
  const [numQuestions, setNumQuestions] = useState('5');
  const [difficulty, setDifficulty] = useState('متوسط');
  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setQuiz(null);

    try {
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic,
          content,
          numQuestions,
          difficulty,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'حدث خطأ أثناء إنشاء الاختبار');
      }

      setQuiz(data.questions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container" dir="rtl">
      <header className="header">
        <h1>QuizAI ✨</h1>
        <p>مولد اختبارات ذكي</p>
      </header>

      <main className="main-content">
        <form onSubmit={handleSubmit} className="quiz-form">
          <div className="form-group">
            <label>موضوع الاختبار</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="مثال: المجموعة الشمسية"
              required
            />
          </div>

          <div className="form-group">
            <label>المادة الدراسية أو المحتوى</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="اكتب النص أو المحتوى هنا..."
              rows="5"
            ></textarea>
          </div>

          <div className="form-group">
            <label>عدد الأسئلة</label>
            <select value={numQuestions} onChange={(e) => setNumQuestions(e.target.value)}>
              <option value="3">3 أسئلة</option>
              <option value="5">5 أسئلة</option>
              <option value="10">10 أسئلة</option>
            </select>
          </div>

          <div className="form-group">
            <label>مستوى الصعوبة</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="سهل">سهل</option>
              <option value="متوسط">متوسط</option>
              <option value="صعب">صعب</option>
            </select>
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? 'جاري الإنشاء...' : '✨ إنشاء الاختبار ←'}
          </button>
        </form>

        {error && <div className="error-message">{error}</div>}

        {quiz && (
          <div className="quiz-result">
            <h2>الأسئلة:</h2>
            {quiz.map((q, index) => (
              <div key={index} className="question-card">
                <h3>{index + 1}. {q.question}</h3>
                <ul>
                  {q.options.map((opt, i) => (
                    <li key={i}>{opt}</li>
                  ))}
                </ul>
                <p><strong>الإجابة الصحيحة:</strong> {q.correctAnswer}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;