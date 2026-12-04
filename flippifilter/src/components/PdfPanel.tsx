"use client";

import { useRef, useState } from "react";
import { ROADMAP_TITLE } from "@/lib/roadmap";

export type ActiveDoc = {
  kind: "roadmap" | "property";
  name: string;
  url: string;
};

type Props = {
  active: ActiveDoc;
  propertyName: string | null;
  extracting: boolean;
  onSelectRoadmap: () => void;
  onSelectProperty: () => void;
  onPropertyFile: (file: File) => void;
  onLoadSample: () => void;
};

export function PdfPanel({
  active,
  propertyName,
  extracting,
  onSelectRoadmap,
  onSelectProperty,
  onPropertyFile,
  onLoadSample,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  return (
    <section className="pdf-panel">
      <header className="pdf-toolbar">
        <div className="pdf-tabs" role="tablist" aria-label="Dokumendid">
          <button
            type="button"
            role="tab"
            aria-selected={active.kind === "roadmap"}
            className={active.kind === "roadmap" ? "tab active" : "tab"}
            onClick={onSelectRoadmap}
          >
            Roadmap
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={active.kind === "property"}
            className={active.kind === "property" ? "tab active" : "tab"}
            onClick={() => {
              if (propertyName) onSelectProperty();
              else inputRef.current?.click();
            }}
          >
            {propertyName || "Objekti PDF"}
          </button>
        </div>

        <div className="pdf-actions">
          <button type="button" className="ghost" onClick={onLoadSample}>
            Proovi näidisega
          </button>
          <button
            type="button"
            className="solid"
            onClick={() => inputRef.current?.click()}
            disabled={extracting}
          >
            {extracting ? "Loen PDF-i…" : "Lisa PDF"}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onPropertyFile(file);
              e.target.value = "";
            }}
          />
        </div>
      </header>

      <div
        className={dragOver ? "pdf-frame drag" : "pdf-frame"}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const file = e.dataTransfer.files?.[0];
          if (file && (file.type === "application/pdf" || file.name.endsWith(".pdf"))) {
            onPropertyFile(file);
          }
        }}
      >
        <iframe
          key={active.url}
          title={active.name}
          src={`${active.url}#view=FitH`}
          className="pdf-iframe"
        />
        <p className="pdf-caption">
          {active.kind === "roadmap"
            ? `${ROADMAP_TITLE} — Stage 0/1 buy box & MAO`
            : `Analüüsitav objekt: ${active.name}`}
          {" · "}
          <a href={active.url} target="_blank" rel="noreferrer">
            Ava eraldi
          </a>
        </p>
      </div>
    </section>
  );
}
