/**
 * Optional Gemini helper, active ONLY when VITE_GEMINI_KEY is configured.
 * Strictly normalizes unstructured speech into simple command phrasing for the rule engine.
 * NEVER computes totals, prices, balances, or financial results.
 */

export function isGeminiEnabled() {
  return Boolean(import.meta.env.VITE_GEMINI_KEY);
}

export async function normalizeWithGemini(rawText, catalogNames) {
  const apiKey = import.meta.env.VITE_GEMINI_KEY;
  if (
    !apiKey ||
    !rawText ||
    (typeof navigator !== 'undefined' && navigator.onLine === false)
  ) {
    return null;
  }

  const prompt = [
    'You convert a South Indian shopkeeper voice command into one short English shop command.',
    'Do NOT compute any totals or money math.',
    `Known items: ${catalogNames.join(', ')}.`,
    'Examples: "arisi rendu kilo" -> "2 kg rice"; "aaj kitna bika" -> "Aaj kitna bika?".',
    `Input: "${rawText}"`,
    'Return ONLY the rewritten short command string.',
  ].join('\n');

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0, maxOutputTokens: 60 },
        }),
      }
    );

    if (!resp.ok) return null;
    const data = await resp.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return text || null;
  } catch {
    return null;
  }
}
