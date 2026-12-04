import { ROADMAP_SYSTEM_KNOWLEDGE } from "./roadmap";
import {
  extractDealInputs,
  formatUnderwriteAnswer,
  underwriteDeal,
  type UnderwriteResult,
} from "./underwrite";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ChatRequest = {
  question: string;
  propertyText?: string;
  propertyName?: string;
  history?: ChatMessage[];
};

export type ChatResponse = {
  answer: string;
  underwrite?: UnderwriteResult;
  mode: "rules" | "llm";
};

function buildRulesAnswer(req: ChatRequest): ChatResponse {
  const text = (req.propertyText || "").trim();
  if (!text) {
    return {
      mode: "rules",
      answer: [
        "Laadi kõigepealt objekti PDF (kuulutus, estimate või comps kokkuvõte).",
        "",
        "Seejärel küsi nt **„Kas see sobib flipiks?“** — ma kontrollin selle Cam Burke'i Stage 0 buy boxi ja MAO valemi järgi:",
        "",
        "- All-in = ost + remont + closing + holding",
        "- MAO = (ARV × 70%) − remont − closing − holding",
        "",
        "Või ava näidisobjekt nupuga „Proovi näidisega“.",
      ].join("\n"),
    };
  }

  const inputs = extractDealInputs(text);
  const underwrite = underwriteDeal(inputs);
  const answer = formatUnderwriteAnswer(req.question, underwrite);

  return { mode: "rules", answer, underwrite };
}

async function tryGemini(
  req: ChatRequest,
  fallback: ChatResponse,
): Promise<ChatResponse | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const propertyBlock = (req.propertyText || "").slice(0, 12000);
  const underwriteJson = fallback.underwrite
    ? JSON.stringify(
        {
          verdict: fallback.underwrite.verdict,
          verdictLabel: fallback.underwrite.verdictLabel,
          allIn: fallback.underwrite.allIn,
          mao: fallback.underwrite.mao,
          moaFlip: fallback.underwrite.moaFlip,
          allInPctOfArv: fallback.underwrite.allInPctOfArv,
          flipBase: fallback.underwrite.flipBase,
          flipBest: fallback.underwrite.flipBest,
          assumptions: fallback.underwrite.assumptions,
          checks: fallback.underwrite.checks,
          inputs: fallback.underwrite.inputs,
        },
        null,
        2,
      )
    : "null";

  const historyText = (req.history || [])
    .slice(-6)
    .map((m) => `${m.role === "user" ? "Kasutaja" : "Assistent"}: ${m.content}`)
    .join("\n");

  const prompt = [
    ROADMAP_SYSTEM_KNOWLEDGE,
    "",
    `Objekti PDF tekst:\n${propertyBlock || "(puudub)"}`,
    "",
    `Reeglimootori eelarvutus (JSON):\n${underwriteJson}`,
    historyText ? `\nHiljutine vestlus:\n${historyText}` : "",
    "",
    `Kasutaja küsimus: ${req.question}`,
  ].join("\n");

  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2 },
      }),
    });

    if (!response.ok) return null;

    const data = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const content = data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || "")
      .join("")
      .trim();
    if (!content) return null;

    return {
      mode: "llm",
      answer: content,
      underwrite: fallback.underwrite,
    };
  } catch {
    return null;
  }
}

export async function answerQuestion(req: ChatRequest): Promise<ChatResponse> {
  const question = req.question.trim() || "Kas see sobib flipiks?";
  const fallback = buildRulesAnswer({ ...req, question });
  const llm = await tryGemini({ ...req, question }, fallback);
  return llm || fallback;
}
