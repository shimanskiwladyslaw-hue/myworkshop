import { useState } from 'react';
import { Minus, Plus, QrCode, X } from 'lucide-react';
import { InventoryItem, LocationNode } from '../types/inventory';
import { formatLocationPath } from '../utils/storage';

interface QrScannerModalProps {
  open: boolean;
  locations: LocationNode[];
  items: InventoryItem[];
  onClose: () => void;
  onAdjustQty: (itemId: string, delta: number) => void;
  onAddItemInLocation: (locId: string) => void;
}

export function QrScannerModal({
  open,
  locations,
  items,
  onClose,
  onAdjustQty,
  onAddItemInLocation,
}: QrScannerModalProps) {
  const [code, setCode] = useState('LOC-GAR-S01-P02-O01-C05');

  if (!open) return null;

  const q = code.trim().toLowerCase();
  const matchedLoc = locations.find((l) => l.qrCode.toLowerCase() === q);
  const matchedItem = items.find((i) => i.qrCode.toLowerCase() === q || i.sku.toLowerCase() === q);
  const locItems = matchedLoc ? items.filter((i) => i.locationId === matchedLoc.id) : [];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-[#e5e7eb] overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
      >
        {/* Имитация видоискателя камеры */}
        <div className="bg-[#141b2b] text-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#c3c0ff]" /> Сканер QR-меток
            </span>
            <button type="button" onClick={onClose} className="text-white/70 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Введите или вставьте QR-код..."
              className="flex-1 h-9 px-3 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#c3c0ff]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['LOC-GAR-S01-P02-O01-C05', 'LOC-GAR-O02-C03', 'ITM-MAK-DDF485'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setCode(sample)}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-mono cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom-sheet результат */}
        <div className="p-4 space-y-3">
          {matchedLoc ? (
            <>
              <div>
                <div className="text-xs text-[#6b7280]">{formatLocationPath(matchedLoc.id, locations)}</div>
                <h3 className="text-base font-semibold text-[#141b2b]">{matchedLoc.name}</h3>
              </div>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {locItems.length === 0 ? (
                  <div className="text-xs text-[#6b7280] py-3 text-center">Ячейка пуста</div>
                ) : (
                  locItems.map((it) => (
                    <div
                      key={it.id}
                      className="p-2.5 rounded-xl bg-[#f9f9ff] border border-[#e5e7eb] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-medium text-[#141b2b] truncate">{it.name}</div>
                        <div className="text-[11px] text-[#6b7280] tabular-nums">
                          {it.qty} {it.unit}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onAdjustQty(it.id, -1)}
                          className="w-7 h-7 rounded-md bg-white border border-[#e5e7eb] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustQty(it.id, 1)}
                          className="w-7 h-7 rounded-md bg-white border border-[#e5e7eb] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAddItemInLocation(matchedLoc.id);
                }}
                className="w-full h-9 rounded-lg bg-[#4f46e5] text-white text-xs font-medium cursor-pointer"
              >
                + Положить в эту ячейку
              </button>
            </>
          ) : matchedItem ? (
            <div className="p-3 rounded-xl bg-[#f9f9ff] border border-[#e5e7eb] space-y-2">
              <div className="text-sm font-semibold">{matchedItem.name}</div>
              <div className="text-xs text-[#6b7280]">
                Место: {formatLocationPath(matchedItem.locationId, locations)}
              </div>
              <div className="text-xs font-semibold tabular-nums">
                Остаток: {matchedItem.qty} {matchedItem.unit}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-[#6b7280]">
              Код не найден в локальной базе. Выберите тестовый код выше или введите существующий QR.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
