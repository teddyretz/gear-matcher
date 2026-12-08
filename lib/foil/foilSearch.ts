export interface FoilSearchItem {
  slug: string;
  brand: string;
  model: string;
  year: number;
  areaCm2: number;
  aspectRatio: number;
  ecosystem: string;
}

export function searchFoils(
  items: FoilSearchItem[],
  query: string,
  limit = 6,
): FoilSearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);

  return items
    .map((item) => {
      const hay = `${item.brand} ${item.model} ${item.areaCm2} ${item.ecosystem} ${item.year}`.toLowerCase();
      if (!tokens.every((t) => hay.includes(t))) return null;
      const modelLower = item.model.toLowerCase();
      const brandLower = item.brand.toLowerCase();
      let rank = 0;
      if (modelLower.startsWith(q)) rank += 40;
      else if (`${brandLower} ${modelLower}`.startsWith(q)) rank += 35;
      else if (modelLower.includes(q)) rank += 20;
      else if (brandLower.startsWith(q)) rank += 15;
      else rank += 5;
      return { item, rank };
    })
    .filter((x): x is { item: FoilSearchItem; rank: number } => x !== null)
    .sort((a, b) => b.rank - a.rank || b.item.year - a.item.year || a.item.areaCm2 - b.item.areaCm2)
    .slice(0, limit)
    .map((x) => x.item);
}
