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

/** Official INSPIRE cadastral WFS (particelle, free, no API key). */
export const CATASTO_WFS_BASE =
  "https://wfs.cartografia.agenziaentrate.gov.it/inspire/wfs/owfs01.php";

/** Official INSPIRE cadastral WMS. */
export const CATASTO_WMS_BASE =
  "https://wms.cartografia.agenziaentrate.gov.it/inspire/wms/ows01.php";

export function catastoWfsCapabilitiesUrl(): string {
  return `${CATASTO_WFS_BASE}?SERVICE=WFS&REQUEST=GetCapabilities&VERSION=2.0.0`;
}

export function catastoWmsCapabilitiesUrl(): string {
  return `${CATASTO_WMS_BASE}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities`;
}

/**
 * Example GetFeature URL for a tiny bbox around a WGS84 point (EPSG:6706).
 * AdE WFS accepts BBOX queries only (no attribute filter).
 */
export function catastoWfsBboxUrl(lat: number, lng: number, delta = 0.0003): string {
  const minLat = lat - delta;
  const maxLat = lat + delta;
  const minLng = lng - delta;
  const maxLng = lng + delta;
  const params = new URLSearchParams({
    language: "ita",
    SERVICE: "WFS",
    VERSION: "2.0.0",
    REQUEST: "GetFeature",
    TYPENAMES: "CP:CadastralParcel",
    SRSNAME: "urn:ogc:def:crs:EPSG::6706",
    BBOX: `${minLat},${minLng},${maxLat},${maxLng}`,
    COUNT: "20",
  });
  return `${CATASTO_WFS_BASE}?${params.toString()}`;
}

export const CATASTO_WFS_DOCS_URL =
  "https://www.agenziaentrate.gov.it/portale/cartografia-catastale-wfs";

export const DATA_SOURCES = {
  omiOfficial:
    "https://www.agenziaentrate.gov.it/portale/schede/fabbricatiterreni/omi/iniziative-omi",
  omiOndata:
    "https://github.com/ondata/quotazioni-immobiliari-agenzia-entrate",
  omiDataset: "https://github.com/dedoitalia/omi-data",
  zornadeOmi: "https://app.zornade.com/api/quotazioni-omi/",
  catastoWfsDocs: CATASTO_WFS_DOCS_URL,
  prezzariAnce: "https://ance.it/prezzari-regionali/",
  bonusRistrutturazioni:
    "https://www.agenziaentrate.gov.it/portale/web/guest/schede/agevolazioni/detrazione-recupero-ediliz/scheda-info-detrazione-recupero-ediliz",
  idealista: "https://www.idealista.it/",
  immobiliare: "https://www.immobiliare.it/",
} as const;
