/** Agenzia delle Entrate — consultazione catastale (visura). */
export function catastoUrl(): string {
  return "https://www.agenziaentrate.gov.it/portale/schede/fabbricatiterreni/visura-catastale/scheda-info-visura-catastale";
}

/** Search the national cadastral / cartographic portal by address hint. */
export function geoportaleCatastoUrl(address: string): string {
  return `https://geoportale.cartografia.agenziaentrate.gov.it/age-internet/getWmsLayer.htm?search=${encodeURIComponent(address)}`;
}

/** Conservatoria dei Registri Immobiliari (ipoteche, trascrizioni). */
export function conservatoriaUrl(): string {
  return "https://www.agenziaentrate.gov.it/portale/web/guest/schede/fabbricatiterreni/visure-ipotecarie/info-generali";
}
