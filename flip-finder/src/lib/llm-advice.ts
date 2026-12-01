import {
  ADVISOR_SYSTEM_PROMPT,
  buildFallbackAdvice,
  parseAdvisorAdvice,
  type AdviceFacts,
  type AdvisorAdvice,
} from "@flip-finder/shared";

export type AdviceProvider = "openai" | "gemini" | "fallback";

function openaiKey(): string | undefined {
  return process.env.OPENAI_API_KEY?.trim() || undefined;
}

function geminiKey(): string | undefined {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    undefined
  );
}

export function adviceProvidersConfigured(): {
  openai: boolean;
  gemini: boolean;
} {
  return {
    openai: Boolean(openaiKey()),
    gemini: Boolean(geminiKey()),
  };
}

async function callOpenAi(facts: AdviceFacts): Promise<string | null> {
  const key = openaiKey();
  if (!key) return null;
  const model = process.env.OPENAI_ADVICE_MODEL?.trim() || "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: ADVISOR_SYSTEM_PROMPT },
        {
          role: "user",
          content: JSON.stringify(facts, null, 2),
        },
      ],
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content ?? null;
}

async function callGemini(facts: AdviceFacts): Promise<string | null> {
  const key = geminiKey();
  if (!key) return null;
  const model =
    process.env.GEMINI_ADVICE_MODEL?.trim() || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${ADVISOR_SYSTEM_PROMPT}\n\nAndmed:\n${JSON.stringify(facts, null, 2)}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: "application/json",
      },
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

/**
 * Prefer OpenAI, then Gemini; always fall back to deterministic Estonian copy.
 */
export async function generateAdvisorAdvice(
  facts: AdviceFacts,
): Promise<{ advice: AdvisorAdvice; provider: AdviceProvider }> {
  const prefer = (process.env.ADVICE_LLM_PROVIDER || "auto").toLowerCase();

  const tryOpenAi = prefer === "openai" || prefer === "auto";
  const tryGemini =
    prefer === "gemini" || prefer === "auto" || prefer === "google";

  if (tryOpenAi) {
    try {
      const raw = await callOpenAi(facts);
      const parsed = raw ? parseAdvisorAdvice(raw) : null;
      if (parsed) return { advice: parsed, provider: "openai" };
    } catch {
      /* try next */
    }
  }

  if (tryGemini) {
    try {
      const raw = await callGemini(facts);
      const parsed = raw ? parseAdvisorAdvice(raw) : null;
      if (parsed) return { advice: parsed, provider: "gemini" };
    } catch {
      /* fallback */
    }
  }

  return { advice: buildFallbackAdvice(facts), provider: "fallback" };
}
