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
  const [selectedAnswers, setSelectedAnswers] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setQuiz(null);
    setSelectedAnswers({});

    try {
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, content, numQuestions, difficulty }),
      });

      const textData = await response.text();
      let data;
      try {
        data = JSON.parse(textData);
      } catch (parseError) {
        throw new Error("حدث خطأ. جرب تضغط الزر تاني.");
      }

      if (!response.ok) {
        throw new Error(data.error || 'حدث خطأ في السيرفر');
      }

      setQuiz(data.questions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOptionClick = (questionIndex, option) => {
    if (selectedAnswers[questionIndex]) return;
    setSelectedAnswers({ ...selectedAnswers, [questionIndex]: option });
  };

  return (
    <div className="app-container" dir="rtl">
      <header className="header">
        <h1>QuizAI ✨</h1>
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
            <label>المحتوى</label>
            <textarea 
              value={content} 
              onChange={(e) => setContent(e.target.value)} 
              rows="4"
            ></textarea>
          </div>
          
          <div className="form-group">
            <label>عدد الأسئلة</label>
            <select value={numQuestions} onChange={(e) => setNumQuestions(e.target.value)}>
              <option value="3">3</option>
              <option value="5">5</option>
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
          
          <button type="submit" disabled={loading}>
            {loading ? 'جاري الإنشاء...' : 'إنشاء الاختبار'}
          </button>
        </form>

        {error && <div style={{color: 'red', marginTop: '10px'}}>{error}</div>}

        {quiz && (
          <div style={{marginTop: '20px'}}>
            <h2>الأسئلة:</h2>
            {quiz.map((q, index) => (
              <div key={index} style={{marginBottom: '20px', border: '1px solid #ccc', padding: '15px', borderRadius: '8px'}}>
                <h3 style={{marginBottom: '10px'}}>{index + 1}. {q.question}</h3>
                
                <div style={{display: 'flex', flexDirection: 'column', gap: '8px'}}>
                  {q.options && q.options.map((opt, i) => {
                    const isSelected = selectedAnswers[index] === opt;
                    const isCorrect = opt === q.correctAnswer;
                    let bgColor = 'transparent';
                    let borderColor = '#ccc';

                    if (isSelected) {
                      if (isCorrect) {
                        bgColor = '#d4edda'; 
                        borderColor = '#28a745';
                      } else {
                        bgColor = '#f8d7da'; 
                        borderColor = '#dc3545';
                      }
                    } else if (selectedAnswers[index] && isCorrect) {
                      bgColor = '#d4edda'; 
                      borderColor = '#28a745';
                    }

                    return (
                      <button
                        key={i}
                        onClick={() => handleOptionClick(index, opt)}
                        disabled={!!selectedAnswers[index]}
                        style={{
                          padding: '10px',
                          textAlign: 'right',
                          backgroundColor: bgColor,
                          border: "1px solid " + borderColor,
                          borderRadius: '5px',
                          cursor: selectedAnswers[index] ? 'default' : 'pointer'
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedAnswers[index] && (
                  <p style={{marginTop: '10px', fontWeight: 'bold', color: selectedAnswers[index] === q.correctAnswer ? 'green' : 'red'}}>
                    {selectedAnswers[index] === q.correctAnswer 
                      ? 'إجابة صحيحة! ✅' 
                      : "إجابة خاطئة ❌. الإجابة الصحيحة هي: " + q.correctAnswer}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;