export async function callGroq(
  message: string,
  pageText: string,
  systemPrompt: string
): Promise<{ text: string; tokens: number }> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Resume content:\n${pageText}\n\nRequest: ${message}` },
      ],
      max_tokens: 1024,
      temperature: 0.7,
    }),
    signal: AbortSignal.timeout(15000),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(`Groq error ${response.status}: ${JSON.stringify(error)}`)
  }

  const data = await response.json()
  const text = data.choices?.[0]?.message?.content
  if (!text) throw new Error('Groq returned empty response')

  return {
    text,
    tokens: data.usage?.total_tokens || 0,
  }
}
