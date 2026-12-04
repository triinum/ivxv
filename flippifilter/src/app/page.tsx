import { AppWorkspace } from "@/components/AppWorkspace";

export default function HomePage() {
  return (
    <main className="shell">
      <section className="hero" aria-label="Flippifilter">
        <h1 className="hero-brand">Flippifilter</h1>
        <p className="hero-line">
          Kleebi kuulutuse link — nagu DealMachine’is — ja saa Flip Calc’i järgi
          vastus: kas see sobib flipiks, mis on kasum ja mis on sinu MAO.
        </p>
        <div className="hero-cta">
          <a className="solid" href="#tootuba">
            Kleebi link
          </a>
          <a className="ghost" href="/guides/0-to-10-roadmap.pdf" target="_blank" rel="noreferrer">
            Roadmap PDF
          </a>
        </div>
      </section>

      <div id="tootuba">
        <AppWorkspace />
      </div>

      <p className="footer-note">
        Hariduslik MVP Stage 0/1 buy boxi järgi. Ei ole investeerimis-, maksu- ega õigusnõuanne.
      </p>
    </main>
  );
}
