"use client";

import { useCallback, useMemo, useState } from "react";
import {
  ROADMAP_PDF_PATH,
  ROADMAP_TITLE,
  SAMPLE_PROPERTY_PDF_PATH,
} from "@/lib/roadmap";
import { extractPdfText, extractPdfTextFromUrl } from "@/lib/pdfText";
import type { UnderwriteResult } from "@/lib/underwrite";
import { ChatPanel, type UiMessage } from "./ChatPanel";
import { PdfPanel, type ActiveDoc } from "./PdfPanel";

type PropertyDoc = {
  name: string;
  url: string;
  text: string;
};

let msgSeq = 0;
function nextId() {
  msgSeq += 1;
  return `m-${msgSeq}`;
}

export function AppWorkspace() {
  const [property, setProperty] = useState<PropertyDoc | null>(null);
  const [showProperty, setShowProperty] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [underwrite, setUnderwrite] = useState<UnderwriteResult | null>(null);
  const [busy, setBusy] = useState(false);

  const active: ActiveDoc = useMemo(() => {
    if (showProperty && property) {
      return { kind: "property", name: property.name, url: property.url };
    }
    return {
      kind: "roadmap",
      name: ROADMAP_TITLE,
      url: ROADMAP_PDF_PATH,
    };
  }, [property, showProperty]);

  const ingestFile = useCallback(async (file: File) => {
    setExtracting(true);
    setError(null);
    try {
      const buffer = await file.arrayBuffer();
      const text = await extractPdfText(buffer);
      if (!text || text.length < 20) {
        throw new Error(
          "PDF-ist ei saanud teksti kätte. Proovi tekstipõhist kuulutust või näidis-PDF-i.",
        );
      }
      const url = URL.createObjectURL(new Blob([buffer], { type: "application/pdf" }));
      setProperty({ name: file.name, url, text });
      setShowProperty(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PDF lugemine ebaõnnestus");
    } finally {
      setExtracting(false);
    }
  }, []);

  const loadSample = useCallback(async () => {
    setExtracting(true);
    setError(null);
    try {
      const text = await extractPdfTextFromUrl(SAMPLE_PROPERTY_PDF_PATH);
      setProperty({
        name: "näidis-objekt.pdf",
        url: SAMPLE_PROPERTY_PDF_PATH,
        text,
      });
      setShowProperty(true);
      setMessages([]);
      setUnderwrite(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Näidise laadimine ebaõnnestus");
    } finally {
      setExtracting(false);
    }
  }, []);

  const onSend = useCallback(
    async (question: string) => {
      const userMsg: UiMessage = { id: nextId(), role: "user", content: question };
      setMessages((prev) => [...prev, userMsg]);
      setBusy(true);
      setError(null);

      try {
        const history = [...messages, userMsg].map(({ role, content }) => ({
          role,
          content,
        }));

        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            propertyText: property?.text,
            propertyName: property?.name,
            history,
          }),
        });

        const data = (await response.json()) as {
          answer?: string;
          underwrite?: UnderwriteResult;
          error?: string;
        };

        if (!response.ok) {
          throw new Error(data.error || "Analüüs ebaõnnestus");
        }

        if (data.underwrite) setUnderwrite(data.underwrite);
        setMessages((prev) => [
          ...prev,
          {
            id: nextId(),
            role: "assistant",
            content: data.answer || "Vastust ei saanud.",
          },
        ]);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Võrguviga");
        setMessages((prev) => [
          ...prev,
          {
            id: nextId(),
            role: "assistant",
            content: "Analüüs ebaõnnestus. Proovi uuesti või laadi teine PDF.",
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [messages, property],
  );

  return (
    <div className="workspace">
      <header className="topbar">
        <div className="brand-block">
          <p className="brand">Flippifilter</p>
          <p className="tagline">Esimene flipp ilma arvamiseta</p>
        </div>
        <p className="topbar-note">
          Stage 0 buy box · MAO = (ARV × 70%) − remont − closing − holding
        </p>
      </header>

      {error && (
        <p className="banner-error" role="alert">
          {error}
        </p>
      )}

      <div className="workspace-grid">
        <PdfPanel
          active={active}
          propertyName={property?.name ?? null}
          extracting={extracting}
          onSelectRoadmap={() => setShowProperty(false)}
          onSelectProperty={() => {
            if (property) setShowProperty(true);
          }}
          onPropertyFile={(file) => {
            void ingestFile(file);
          }}
          onLoadSample={() => {
            void loadSample();
          }}
        />
        <ChatPanel
          propertyReady={Boolean(property)}
          propertyName={property?.name ?? null}
          messages={messages}
          underwrite={underwrite}
          busy={busy}
          onSend={(q) => {
            void onSend(q);
          }}
        />
      </div>
    </div>
  );
}
