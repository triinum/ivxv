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
import { FlipCalcCard } from "./FlipCalcCard";
import { LinkInput } from "./LinkInput";
import { PdfPanel, type ActiveDoc } from "./PdfPanel";

type PropertyDoc = {
  name: string;
  url: string;
  text: string;
  kind: "link" | "pdf" | "sample";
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

  const askAboutProperty = useCallback(
    async (text: string, name: string, question = "Kas see sobib flipiks?") => {
      setBusy(true);
      setError(null);
      const userMsg: UiMessage = { id: nextId(), role: "user", content: question };
      setMessages((prev) => [...prev, userMsg]);

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            propertyText: text,
            propertyName: name,
            history: [],
          }),
        });
        const data = (await response.json()) as {
          answer?: string;
          underwrite?: UnderwriteResult;
          error?: string;
        };
        if (!response.ok) throw new Error(data.error || "Analüüs ebaõnnestus");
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
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const onSubmitUrl = useCallback(async (url: string) => {
    setExtracting(true);
    setBusy(true);
    setError(null);
    setMessages([]);
    setUnderwrite(null);

    const userMsg: UiMessage = {
      id: nextId(),
      role: "user",
      content: `Analüüsi linki: ${url}`,
    };
    setMessages([userMsg]);

    try {
      const response = await fetch("/api/fetch-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url,
          question: "Kas see sobib flipiks?",
        }),
      });
      const data = (await response.json()) as {
        listing?: { url: string; title: string; text: string };
        underwrite?: UnderwriteResult;
        answer?: string;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Lingi lugemine ebaõnnestus");

      if (data.listing) {
        setProperty({
          name: data.listing.title || data.listing.url,
          url: data.listing.url,
          text: data.listing.text,
          kind: "link",
        });
        setShowProperty(false);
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
      setError(err instanceof Error ? err.message : "Lingi analüüs ebaõnnestus");
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          role: "assistant",
          content:
            "Lingist ei õnnestunud kuulutust lugeda. Proovi teist linki, näidist või PDF-i.",
        },
      ]);
    } finally {
      setExtracting(false);
      setBusy(false);
    }
  }, []);

  const ingestFile = useCallback(
    async (file: File) => {
      setExtracting(true);
      setError(null);
      try {
        const buffer = await file.arrayBuffer();
        const text = await extractPdfText(buffer);
        if (!text || text.length < 20) {
          throw new Error("PDF-ist ei saanud teksti kätte.");
        }
        const blobUrl = URL.createObjectURL(
          new Blob([buffer], { type: "application/pdf" }),
        );
        setProperty({ name: file.name, url: blobUrl, text, kind: "pdf" });
        setShowProperty(true);
        setMessages([]);
        setUnderwrite(null);
        await askAboutProperty(text, file.name);
      } catch (err) {
        setError(err instanceof Error ? err.message : "PDF lugemine ebaõnnestus");
      } finally {
        setExtracting(false);
      }
    },
    [askAboutProperty],
  );

  const loadSample = useCallback(async () => {
    setExtracting(true);
    setError(null);
    try {
      const text = await extractPdfTextFromUrl(SAMPLE_PROPERTY_PDF_PATH);
      setProperty({
        name: "näidis-objekt.pdf",
        url: SAMPLE_PROPERTY_PDF_PATH,
        text,
        kind: "sample",
      });
      setShowProperty(true);
      setMessages([]);
      setUnderwrite(null);
      await askAboutProperty(text, "näidis-objekt.pdf");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Näidise laadimine ebaõnnestus");
    } finally {
      setExtracting(false);
    }
  }, [askAboutProperty]);

  const onSend = useCallback(
    async (question: string) => {
      if (!property) {
        setError("Kleebi kõigepealt kuulutuse link või laadi PDF.");
        return;
      }
      const userMsg: UiMessage = { id: nextId(), role: "user", content: question };
      setMessages((prev) => [...prev, userMsg]);
      setBusy(true);
      setError(null);
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            propertyText: property.text,
            propertyName: property.name,
            history: messages.map(({ role, content }) => ({ role, content })),
          }),
        });
        const data = (await response.json()) as {
          answer?: string;
          underwrite?: UnderwriteResult;
          error?: string;
        };
        if (!response.ok) throw new Error(data.error || "Analüüs ebaõnnestus");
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
          <p className="tagline">Kleebi link → Flip Calc ütleb, kas sobib</p>
        </div>
        <p className="topbar-note">
          Holding + hard money + müügikulud · MAO soovitud kasumi järgi
        </p>
      </header>

      <LinkInput
        busy={extracting || busy}
        onSubmitUrl={(url) => {
          void onSubmitUrl(url);
        }}
        onTrySample={() => {
          void loadSample();
        }}
      />

      {error && (
        <p className="banner-error" role="alert">
          {error}
        </p>
      )}

      {underwrite?.flipBase && <FlipCalcCard underwrite={underwrite} />}

      <div className="workspace-grid">
        <PdfPanel
          active={active}
          propertyName={property?.name ?? null}
          extracting={extracting}
          onSelectRoadmap={() => setShowProperty(false)}
          onSelectProperty={() => {
            if (property?.kind !== "link") setShowProperty(true);
            else if (property.url) window.open(property.url, "_blank", "noopener,noreferrer");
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
