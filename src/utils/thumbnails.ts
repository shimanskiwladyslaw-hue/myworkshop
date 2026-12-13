export function makeSvgThumb(bg: string, accent: string, label: string, glyph: 'drill' | 'bolt' | 'bits' | 'filter' | 'laser' | 'pipe' | 'nut' | 'tape'): string {
  const shapes: Record<typeof glyph, string> = {
    drill: `<rect x="28" y="30" width="44" height="18" rx="4" fill="${accent}"/><rect x="44" y="48" width="12" height="24" rx="3" fill="#1e293b"/><rect x="38" y="70" width="24" height="10" rx="2" fill="${accent}"/><rect x="72" y="34" width="12" height="10" rx="2" fill="#64748b"/>`,
    bolt: `<rect x="30" y="36" width="14" height="28" rx="2" fill="${accent}"/><rect x="44" y="43" width="42" height="14" rx="2" fill="#94a3b8"/><path d="M52 43v14M60 43v14M68 43v14M76 43v14" stroke="#475569" stroke-width="2"/>`,
    bits: `<rect x="28" y="46" width="56" height="32" rx="4" fill="#334155"/><rect x="34" y="26" width="4" height="26" rx="1" fill="${accent}"/><rect x="44" y="22" width="5" height="30" rx="1" fill="${accent}"/><rect x="55" y="26" width="6" height="26" rx="1" fill="${accent}"/><rect x="67" y="20" width="7" height="32" rx="1" fill="${accent}"/>`,
    filter: `<rect x="36" y="24" width="40" height="52" rx="6" fill="#1e293b"/><rect x="36" y="32" width="40" height="10" fill="${accent}"/><ellipse cx="56" cy="24" rx="20" ry="5" fill="#475569"/>`,
    laser: `<rect x="34" y="28" width="44" height="44" rx="6" fill="#1e293b"/><rect x="40" y="34" width="32" height="16" rx="2" fill="${accent}"/><circle cx="56" cy="60" r="5" fill="#10b981"/>`,
    pipe: `<circle cx="56" cy="50" r="24" fill="none" stroke="#1e293b" stroke-width="10"/><circle cx="56" cy="50" r="14" fill="none" stroke="${accent}" stroke-width="4"/>`,
    nut: `<polygon points="56,24 78,37 78,63 56,76 34,63 34,37" fill="#94a3b8" stroke="#475569" stroke-width="3"/><circle cx="56" cy="50" r="11" fill="${bg}" stroke="#475569" stroke-width="3"/>`,
    tape: `<circle cx="56" cy="50" r="24" fill="${accent}"/><circle cx="56" cy="50" r="11" fill="${bg}" stroke="#475569" stroke-width="2"/>`,
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 100"><rect width="112" height="100" rx="12" fill="${bg}"/>${shapes[glyph]}<text x="56" y="92" font-family="Inter,sans-serif" font-size="9" font-weight="600" fill="#464555" text-anchor="middle">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function fallbackThumbForItem(category: string, name: string): string {
  const short = name.slice(0, 10);
  if (category.includes('Крепёж')) return makeSvgThumb('#eef2ff', '#4f46e5', short, 'bolt');
  if (category.includes('Авто')) return makeSvgThumb('#fefce8', '#ca8a04', short, 'filter');
  if (category.includes('Сад')) return makeSvgThumb('#eff6ff', '#2563eb', short, 'pipe');
  if (category.includes('Расходники')) return makeSvgThumb('#fff7ed', '#ea580c', short, 'bits');
  if (category.includes('Электрика')) return makeSvgThumb('#fef9c3', '#d97706', short, 'laser');
  if (category.includes('Дом')) return makeSvgThumb('#f0fdf4', '#16a34a', short, 'nut');
  if (category.includes('Ручной')) return makeSvgThumb('#f1f5f9', '#475569', short, 'tape');
  return makeSvgThumb('#ecfeff', '#0891b2', short, 'drill');
}
