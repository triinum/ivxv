/** Italian regions + common city aliases for wish / listing matching. */
export const ITALY_REGIONS: { name: string; aliases: string[] }[] = [
  { name: "Abruzzo", aliases: ["abruzzo", "abruzzos", "abruzzis", "l'aquila", "pescara", "chieti", "teramo"] },
  { name: "Sicilia", aliases: ["sicilia", "sicily", "palermo", "catania", "messina"] },
  { name: "Calabria", aliases: ["calabria", "reggio", "cosenza", "crotone"] },
  { name: "Puglia", aliases: ["puglia", "apulia", "bari", "lecce", "taranto"] },
  { name: "Campania", aliases: ["campania", "napoli", "naples", "salerno"] },
  { name: "Lazio", aliases: ["lazio", "roma", "rome", "viterbo"] },
  { name: "Lombardia", aliases: ["lombardia", "lombardy", "milano", "milan", "bergamo", "brescia"] },
  { name: "Piemonte", aliases: ["piemonte", "piedmont", "torino", "turin"] },
  { name: "Toscana", aliases: ["toscana", "tuscany", "firenze", "florence", "siena"] },
  { name: "Emilia-Romagna", aliases: ["emilia", "romagna", "emilia-romagna", "bologna", "parma"] },
  { name: "Veneto", aliases: ["veneto", "venezia", "venice", "verona", "padova"] },
  { name: "Liguria", aliases: ["liguria", "genova", "genoa"] },
  { name: "Marche", aliases: ["marche", "ancona"] },
  { name: "Umbria", aliases: ["umbria", "perugia"] },
  { name: "Sardegna", aliases: ["sardegna", "sardinia", "cagliari"] },
  { name: "Molise", aliases: ["molise", "campobasso"] },
  { name: "Basilicata", aliases: ["basilicata", "materi", "potenza"] },
  { name: "Friuli-Venezia Giulia", aliases: ["friuli", "trieste", "udine"] },
  { name: "Trentino-Alto Adige", aliases: ["trentino", "alto adige", "bolzano", "trento"] },
  { name: "Valle d'Aosta", aliases: ["aosta", "valle d'aosta"] },
];

export function matchRegion(text: string): string | undefined {
  const lower = text.toLowerCase();
  for (const region of ITALY_REGIONS) {
    if (lower.includes(region.name.toLowerCase())) return region.name;
    for (const alias of region.aliases) {
      if (new RegExp(`(?:^|[^a-zà-ÿ])${escapeRe(alias)}(?:$|[^a-zà-ÿ])`, "i").test(lower)) {
        return region.name;
      }
    }
  }
  return undefined;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function regionOfListing(address: string, city: string): string | undefined {
  return matchRegion(`${address} ${city}`);
}
