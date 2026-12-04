import {
  ECB_EA_HOUSE_PURCHASE_KEY,
  ECB_IT_HOUSE_PURCHASE_KEY,
  ECB_MIR_FLOW,
  ecbSeriesUrl,
  parseEcbMirJson,
  type EcbMortgageRates,
} from "@flip-finder/shared";

async function fetchArea(
  area: "IT" | "U2",
  key: string,
): Promise<EcbMortgageRates | null> {
  const sourceUrl = ecbSeriesUrl(ECB_MIR_FLOW, key, 6);
  try {
    const res = await fetch(sourceUrl, {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as unknown;
    const parsed = parseEcbMirJson(json, area);
    return {
      ...parsed,
      key,
      sourceUrl,
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export async function fetchEcbMortgageRates(): Promise<{
  italy: EcbMortgageRates | null;
  euroArea: EcbMortgageRates | null;
}> {
  const [italy, euroArea] = await Promise.all([
    fetchArea("IT", ECB_IT_HOUSE_PURCHASE_KEY),
    fetchArea("U2", ECB_EA_HOUSE_PURCHASE_KEY),
  ]);
  return { italy, euroArea };
}
