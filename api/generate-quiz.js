export default async function handler(req, res) {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    return res.status(500).json({ 
      error: "المفتاح مش موجود! تأكد من اسمه في Vercel إنه GEMINI_API_KEY" 
    });
  }

  return res.status(200).json({ 
    message: "المفتاح موجود وطوله كذا حرف: " + apiKey.length 
  });
}