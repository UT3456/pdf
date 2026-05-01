import { callGemini } from './gemini'
import { callGroq } from './groq'
import { callCerebras } from './cerebras'

export async function callAI(
  message: string,
  pageText: string,
  systemPrompt: string
): Promise<{ text: string; model: string; tokensUsed: number }> {
  try {
    const result = await callGemini(message, pageText, systemPrompt)
    return { text: result.text, model: 'gemini-2.5-flash', tokensUsed: result.tokens }
  } catch (err) {
    console.error('[ModelRouter] Gemini failed:', err)
  }

  try {
    const result = await callGroq(message, pageText, systemPrompt)
    return { text: result.text, model: 'groq-llama-3.3-70b', tokensUsed: result.tokens }
  } catch (err) {
    console.error('[ModelRouter] Groq failed:', err)
  }

  try {
    const result = await callCerebras(message, pageText, systemPrompt)
    return { text: result.text, model: 'cerebras-llama-3.1-70b', tokensUsed: result.tokens }
  } catch (err) {
    console.error('[ModelRouter] Cerebras failed:', err)
  }

  throw new Error('All AI providers failed')
}
