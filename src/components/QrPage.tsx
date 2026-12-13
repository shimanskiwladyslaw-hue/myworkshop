import { useMemo, useState } from 'react';
import { Printer, QrCode, Warehouse, Boxes, Search } from 'lucide-react';
import { InventoryItem, LocationNode } from '../types/inventory';
import { formatLocationPath, getLocationItemsCount } from '../utils/storage';
import { QrCodeBox } from './QrCodeBox';

interface QrPageProps {
  locations: LocationNode[];
  items: InventoryItem[];
  onOpenScanner: () => void;
}

export function QrPage({ locations, items, onOpenScanner }: QrPageProps) {
  const [tab, setTab] = useState<'locations' | 'items'>('locations');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    locations.slice(0, 6).map((l) => l.id)
  );

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const filteredLocations = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return locations;
    return locations.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.qrCode.toLowerCase().includes(q) ||
        formatLocationPath(l.id, locations).toLowerCase().includes(q)
    );
  }, [locations, query]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.qrCode.toLowerCase().includes(q)
    );
  }, [items, query]);

  const activeIds = tab === 'locations' ? filteredLocations.map((l) => l.id) : filteredItems.map((i) => i.id);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#e2dfff] text-[#3525cd] text-[10px] font-semibold uppercase tracking-wider">
              Печать и маркировка
            </span>
            <span className="text-xs text-[#464555]">Термопринтер 58×40 мм</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#191c1e] mt-1">
            QR-коды и этикетки
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenScanner}
            className="h-9 px-3.5 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] text-xs font-medium text-[#191c1e] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#3525cd]" />
            <span>Сканировать QR</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-4 rounded-lg bg-[#3525cd] hover:bg-[#1e00a9] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Печать выбранных ({selectedIds.length})</span>
          </button>
        </div>
      </div>

      <div className="no-print flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl mw-card">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 p-0.5 rounded-lg bg-[#f2f3f6]">
            <button
              type="button"
              onClick={() => setTab('locations')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'locations'
                  ? 'bg-white text-[#191c1e] shadow-xs font-semibold'
                  : 'text-[#464555] hover:text-[#191c1e]'
              }`}
            >
              <Warehouse className="w-3.5 h-3.5 text-[#3525cd]" />
              <span>Места хранения</span>
              <span className="px-1.5 py-0.2 rounded-full bg-[#e2dfff] text-[10px] tabular-nums text-[#3525cd]">
                {locations.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab('items')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'items'
                  ? 'bg-white text-[#191c1e] shadow-xs font-semibold'
                  : 'text-[#464555] hover:text-[#191c1e]'
              }`}
            >
              <Boxes className="w-3.5 h-3.5 text-[#3525cd]" />
              <span>Инвентарь</span>
              <span className="px-1.5 py-0.2 rounded-full bg-[#e2dfff] text-[10px] tabular-nums text-[#3525cd]">
                {items.length}
              </span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#777587] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Фильтр этикеток..."
              className="h-8 pl-8 pr-3 rounded-lg bg-[#f8f9fc] border border-[#e1e8fd] text-xs text-[#191c1e] focus:outline-none focus:border-[#3525cd] w-48"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 px-1">
          <button
            type="button"
            onClick={() => setSelectedIds(Array.from(new Set([...selectedIds, ...activeIds])))}
            className="text-xs font-medium text-[#3525cd] hover:underline cursor-pointer"
          >
            Выбрать все
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="text-xs font-medium text-[#777587] hover:text-[#191c1e] cursor-pointer"
          >
            Снять выделение
          </button>
        </div>
      </div>

      {/* Сетка макетов термоэтикеток 58×40 мм */}
      {tab === 'locations' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredLocations.map((loc) => {
            const checked = selectedIds.includes(loc.id);
            const stats = getLocationItemsCount(loc.id, locations, items);
            return (
              <div
                key={loc.id}
                onClick={() => toggle(loc.id)}
                className={`qr-print-label p-4 rounded-xl bg-white border transition-all cursor-pointer flex items-center gap-3.5 ${
                  checked
                    ? 'border-[#3525cd] ring-2 ring-[#3525cd]/15'
                    : 'border-[#e1e8fd] hover:border-[#c3c0ff] no-print'
                }`}
              >
                <div className="shrink-0 p-1.5 rounded-lg bg-[#f8f9fc] border border-[#e1e8fd]">
                  <QrCodeBox value={loc.qrCode} size={88} />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between h-full gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#3525cd]">
                      MyWorkshop · 58×40
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {}}
                      className="no-print w-4 h-4 accent-[#3525cd] rounded"
                    />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#191c1e] truncate">{loc.name}</div>
                    <div className="text-[11px] text-[#464555] line-clamp-2 mt-0.5">
                      {formatLocationPath(loc.id, locations)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#e1e8fd]">
                    <span className="text-[11px] font-mono text-[#777587]">{loc.qrCode}</span>
                    <span className="text-[10px] text-[#464555] tabular-nums">
                      {stats.itemsCount} поз.
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const checked = selectedIds.includes(item.id);
            return (
              <div
                key={item.id}
                onClick={() => toggle(item.id)}
                className={`qr-print-label p-4 rounded-xl bg-white border transition-all cursor-pointer flex items-center gap-3.5 ${
                  checked
                    ? 'border-[#3525cd] ring-2 ring-[#3525cd]/15'
                    : 'border-[#e1e8fd] hover:border-[#c3c0ff] no-print'
                }`}
              >
                <div className="shrink-0 p-1.5 rounded-lg bg-[#f8f9fc] border border-[#e1e8fd]">
                  <QrCodeBox value={item.qrCode} size={88} />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between h-full gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#3525cd]">
                      MyWorkshop · 58×40
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {}}
                      className="no-print w-4 h-4 accent-[#3525cd] rounded"
                    />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#191c1e] line-clamp-2">{item.name}</div>
                    <div className="text-[11px] font-mono text-[#464555] truncate mt-0.5">{item.sku}</div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#e1e8fd]">
                    <span className="text-[11px] font-mono text-[#777587]">{item.qrCode}</span>
                    <span className="text-[10px] text-[#464555] tabular-nums">
                      {item.qty} {item.unit}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
