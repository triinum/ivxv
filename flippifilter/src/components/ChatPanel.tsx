"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { SUGGESTED_PROMPTS } from "@/lib/roadmap";
import type { UnderwriteResult } from "@/lib/underwrite";

export type UiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type Props = {
  propertyReady: boolean;
  propertyName: string | null;
  messages: UiMessage[];
  underwrite: UnderwriteResult | null;
  busy: boolean;
  onSend: (question: string) => void;
};

function inlineMd(text: string) {
  const parts = text.split(/(\*\*.+?\*\*|_.+?_)/g);
  return parts.map((part, j) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={j}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
      return <em key={j}>{part.slice(1, -1)}</em>;
    }
    return <span key={j}>{part}</span>;
  });
}

function renderMarkdownLite(text: string) {
  const blocks = text.split("\n");
  return blocks.map((line, i) => {
    if (line.startsWith("### ")) {
      return (
        <h4 key={i} className="md-h">
          {line.slice(4)}
        </h4>
      );
    }
    if (line.startsWith("- ")) {
      return (
        <li key={i} className="md-li">
          {inlineMd(line.slice(2))}
        </li>
      );
    }
    if (!line.trim()) return <div key={i} className="md-gap" />;
    return (
      <p key={i} className="md-p">
        {inlineMd(line)}
      </p>
    );
  });
}

export function ChatPanel({
  propertyReady,
  propertyName,
  messages,
  underwrite,
  busy,
  onSend,
}: Props) {
  const [draft, setDraft] = useState("Kas see sobib flipiks?");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    const q = draft.trim();
    if (!q || busy) return;
    onSend(q);
    setDraft("");
  }

  return (
    <section className="chat-panel">
      <header className="chat-header">
        <div>
          <p className="eyebrow">Küsi tehingu kohta</p>
          <h2>Kas see sobib flipiks?</h2>
        </div>
        <p className="chat-status">
          {propertyReady
            ? `Kontekst: ${propertyName}`
            : "Lisa objekti PDF või proovi näidisega"}
        </p>
      </header>

      {underwrite && (
        <div className={`verdict verdict-${underwrite.verdict}`} aria-live="polite">
          <span className="verdict-kicker">Flip Calc + buy box</span>
          <strong>{underwrite.verdictLabel}</strong>
          <span className="verdict-meta">
            {underwrite.flipBase && (
              <>
                Kasum{" "}
                {new Intl.NumberFormat("et-EE", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }).format(underwrite.flipBase.profit)}
                {" · "}
              </>
            )}
            {underwrite.mao != null && (
              <>
                MOA{" "}
                {new Intl.NumberFormat("et-EE", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }).format(underwrite.mao)}
              </>
            )}
            {underwrite.allInPctOfArv != null &&
              ` · All-in ${(underwrite.allInPctOfArv * 100).toFixed(1)}% ARV`}
          </span>
        </div>
      )}

      <div className="chat-thread" role="log" aria-relevant="additions">
        {messages.length === 0 && (
          <div className="chat-empty">
            <p>
              Rakendus avanes roadmapiga. Lisa objekti PDF ja küsi otse — näiteks
              kas numbrid mahuvad esimese flippi buy boxi.
            </p>
            <div className="prompt-row">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="chip"
                  onClick={() => {
                    onSend(prompt);
                    setDraft("");
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <article
            key={m.id}
            className={m.role === "user" ? "bubble user" : "bubble assistant"}
          >
            {m.role === "assistant" ? (
              <div className="md">{renderMarkdownLite(m.content)}</div>
            ) : (
              <p>{m.content}</p>
            )}
          </article>
        ))}

        {busy && (
          <article className="bubble assistant pending">
            <p>Analüüsin buy boxi järgi…</p>
          </article>
        )}
        <div ref={endRef} />
      </div>

      <form className="chat-composer" onSubmit={submit}>
        <label className="sr-only" htmlFor="flip-q">
          Küsimus
        </label>
        <textarea
          id="flip-q"
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Kas see sobib flipiks?"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <button type="submit" className="solid send" disabled={busy || !draft.trim()}>
          Küsi
        </button>
      </form>
    </section>
  );
}
