export async function callGemini(
  message: string,
  pageText: string,
  systemPrompt: string
): Promise<{ text: string; tokens: number }> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [
          {
            role: 'user',
            parts: [{ text: `Resume content:\n${pageText}\n\nRequest: ${message}` }],
          },
        ],
        generationConfig: { maxOutputTokens: 1024, temperature: 0.7 },
      }),
      signal: AbortSignal.timeout(15000),
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Gemini error ${response.status}: ${JSON.stringify(error)}`)
  }

  const data = await response.json()
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text
  if (!text) throw new Error('Gemini returned empty response')

  return {
    text,
    tokens: data.usageMetadata?.totalTokenCount || 0,
  }
}
