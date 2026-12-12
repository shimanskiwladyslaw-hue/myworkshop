export interface BarcodeResult {
  name: string;
  brand?: string;
  source: string;
}

export async function lookupProductBarcode(rawBarcode: string): Promise<BarcodeResult | null> {
  const code = rawBarcode.trim().replace(/\s+/g, '');
  if (!code || code.length < 6) return null;

  const endpoints = [
    {
      source: 'Open Products Facts',
      url: `https://world.openproductsfacts.org/api/v3/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_ru,brands`,
    },
    {
      source: 'Open Food Facts',
      url: `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_ru,brands`,
    },
    {
      source: 'Open Beauty Facts',
      url: `https://world.openbeautyfacts.org/api/v0/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_ru,brands`,
    },
  ];

  for (const ep of endpoints) {
    try {
      const res = await fetch(ep.url);
      if (!res.ok) continue;
      const data = await res.json();
      const prod = data?.product;
      const title = prod?.product_name_ru || prod?.product_name;
      if (title) {
        return {
          name: String(title).trim(),
          brand: prod?.brands ? String(prod.brands).split(',')[0].trim() : undefined,
          source: ep.source,
        };
      }
    } catch {
      // Try next open database
    }
  }

  return null;
}
