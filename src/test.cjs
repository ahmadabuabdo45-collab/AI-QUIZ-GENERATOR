require("dotenv").config();
const { GoogleGenAI } = require("@google/genai");

console.log("Checking API Key...", process.env.GEMINI_API_KEY ? "EXISTS" : "MISSING");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
ai.models.generateContent({
  model: "gemini-2.5-flash",
  contents: "Say Hello",
}).then(res => console.log("SUCCESS:", res.text))
  .catch(err => console.error("FAILED:", err.message));
