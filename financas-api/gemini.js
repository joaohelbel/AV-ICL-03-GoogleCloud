const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function gerarConteudo(prompt, { json = false } = {}) {
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    contents: prompt,
    config: json ? { responseMimeType: 'application/json' } : undefined
  });
  return response.text;
}

// Mesmo pedindo JSON, o modelo as vezes devolve com ```; aqui limpamos antes do parse.
function extrairJson(texto) {
  const limpo = texto.replace(/```json|```/g, '').trim();
  return JSON.parse(limpo);
}

module.exports = { gerarConteudo, extrairJson };
