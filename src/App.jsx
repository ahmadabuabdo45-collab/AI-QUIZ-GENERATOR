import React, { useState } from 'react';
import './App.css';
import pdfToText from 'react-pdftotext';

function App() {
  const [topic, setTopic] = useState('');
  const [content, setContent] = useState('');
  const [numQuestions, setNumQuestions] = useState('5');
  const [difficulty, setDifficulty] = useState('متوسط');
  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState('');
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [fileName, setFileName] = useState('');

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setFileName(file.name);
    setLoading(true);
    setError('');

    try {
      const text = await pdfToText(file);
      setContent(text);
    } catch (err) {
      setError("حدث خطأ أثناء قراءة ملف الـ PDF. تأكد من أن الملف سليم.");
    } finally {
      setLoading(false);
    }
  };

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
        throw new Error("السيرفر استغرق وقت طويل. جرب تضغط الزر تاني.");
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

          <div className="form-group" style={{ padding: '15px', border: '2px dashed #007bff', borderRadius: '8px', textAlign: 'center' }}>
            <label style={{ display: 'block', marginBottom: '10px', color: '#007bff', fontWeight: 'bold' }}>
              أو ارفع ملف PDF (اختياري)
            </label>
            <input 
              type="file" 
              accept=".pdf" 
              onChange={handleFileUpload} 
              style={{ display: 'none' }} 
              id="pdf-upload"
            />
            <label 
              htmlFor="pdf-upload" 
              style={{ cursor: 'pointer', padding: '8px 16px', backgroundColor: '#007bff', color: 'white', borderRadius: '5px' }}
            >
              اختيار ملف PDF
            </label>
            {fileName && <p style={{ marginTop: '10px', color: 'green', fontSize: '14px' }}>تم اختيار: {fileName}</p>}
          </div>
          
          <div className="form-group">
            <label>المحتوى (أو انسخ النص هنا)</label>
            <textarea 
              value={content} 
              onChange={(e) => setContent(e.target.value)} 
              rows="6"
            ></textarea>
          </div>
          
          <div className="form-group">
            <label>عدد الأسئلة</label>
            <select value={numQuestions} onChange={(e) => setNumQuestions(e.target.value)}>
              <option value="3">3</option>
              <option value="5">5</option>
              <option value="10">10</option>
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
                    let textColor = '#ffffff'; // اللون الافتراضي أبيض عشان يبان

                    if (isSelected) {
                      if (isCorrect) {
                        bgColor = '#d4edda'; borderColor = '#28a745'; textColor = '#155724'; // أخضر غامق
                      } else {
                        bgColor = '#f8d7da'; borderColor = '#dc3545'; textColor = '#721c24'; // أحمر غامق
                      }
                    } else if (selectedAnswers[index] && isCorrect) {
                      bgColor = '#d4edda'; borderColor = '#28a745'; textColor = '#155724';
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
                          color: textColor, // هنا ضفنا اللون
                          cursor: selectedAnswers[index] ? 'default' : 'pointer',
                          fontSize: '16px'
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