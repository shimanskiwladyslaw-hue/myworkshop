import { useState } from 'react';
import { Printer, QrCode } from 'lucide-react';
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
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    locations.slice(0, 6).map((l) => l.id)
  );

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#4f46e5]">
            Печать и маркировка · Термопринтер 58×40 мм
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#141b2b]">QR-коды и этикетки</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenScanner}
            className="h-9 px-3.5 rounded-lg border border-[#e5e7eb] bg-white hover:bg-[#f9fafb] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-[#4f46e5]" />
            <span>Сканировать QR</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#3525cd] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Печать выбранных ({selectedIds.length})</span>
          </button>
        </div>
      </div>

      <div className="no-print flex items-center justify-between p-2 rounded-xl bg-white border border-[#e5e7eb]">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('locations')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              tab === 'locations' ? 'bg-[#eef2ff] text-[#3525cd]' : 'text-[#6b7280]'
            }`}
          >
            Места хранения ({locations.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('items')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              tab === 'items' ? 'bg-[#eef2ff] text-[#3525cd]' : 'text-[#6b7280]'
            }`}
          >
            Инвентарь ({items.length})
          </button>
        </div>
        <button
          type="button"
          onClick={() => setSelectedIds([])}
          className="text-xs text-[#4f46e5] hover:underline px-2 cursor-pointer"
        >
          Снять выделение
        </button>
      </div>

      {tab === 'locations' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {locations.map((loc) => {
            const checked = selectedIds.includes(loc.id);
            const stats = getLocationItemsCount(loc.id, locations, items);
            return (
              <div
                key={loc.id}
                onClick={() => toggle(loc.id)}
                className={`p-4 rounded-xl bg-white border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  checked ? 'border-[#4f46e5] ring-2 ring-[#4f46e5]/10' : 'border-[#e5e7eb]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#f1f3ff] text-[#3525cd] text-[11px] font-mono">
                    {loc.qrCode}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {}}
                    className="w-4 h-4 accent-[#4f46e5]"
                  />
                </div>
                <div className="flex justify-center py-2 bg-[#f9f9ff] rounded-lg border border-[#e5e7eb]">
                  <QrCodeBox value={loc.qrCode} size={104} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141b2b] truncate">
                    {formatLocationPath(loc.id, locations)}
                  </div>
                  <div className="text-xs text-[#6b7280] mt-0.5 tabular-nums">
                    {stats.itemsCount} поз. · {stats.totalQty} ед.
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => {
            const checked = selectedIds.includes(item.id);
            return (
              <div
                key={item.id}
                onClick={() => toggle(item.id)}
                className={`p-4 rounded-xl bg-white border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  checked ? 'border-[#4f46e5] ring-2 ring-[#4f46e5]/10' : 'border-[#e5e7eb]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#f1f3ff] text-[#3525cd] text-[11px] font-mono">
                    {item.qrCode}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {}}
                    className="w-4 h-4 accent-[#4f46e5]"
                  />
                </div>
                <div className="flex justify-center py-2 bg-[#f9f9ff] rounded-lg border border-[#e5e7eb]">
                  <QrCodeBox value={item.qrCode} size={104} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#141b2b] truncate">{item.name}</div>
                  <div className="text-xs text-[#6b7280] truncate">{item.sku}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
