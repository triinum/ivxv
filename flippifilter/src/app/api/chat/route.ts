import { NextResponse } from "next/server";
import { answerQuestion, type ChatMessage } from "@/lib/chatEngine";

export const runtime = "nodejs";

type Body = {
  question?: string;
  propertyText?: string;
  propertyName?: string;
  history?: ChatMessage[];
};

export async function POST(request: Request) {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Vigane JSON" }, { status: 400 });
  }

  const question = (body.question || "").trim();
  if (!question) {
    return NextResponse.json({ error: "Küsimus puudub" }, { status: 400 });
  }

  if ((body.propertyText || "").length > 200_000) {
    return NextResponse.json(
      { error: "PDF tekst on liiga pikk (MVP limiit)" },
      { status: 413 },
    );
  }

  const result = await answerQuestion({
    question,
    propertyText: body.propertyText,
    propertyName: body.propertyName,
    history: Array.isArray(body.history) ? body.history.slice(-8) : [],
  });

  return NextResponse.json(result, {
    headers: { "cache-control": "no-store" },
  });
}
