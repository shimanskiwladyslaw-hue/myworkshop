import { useState } from 'react';
import { CheckCircle2, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { ShoppingEntry } from '../types/inventory';

interface ShoppingPageProps {
  entries: ShoppingEntry[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onAddManual: (name: string, qty: number, unit: string, storeTag: string) => void;
  onReceiveChecked: () => void;
}

export function ShoppingPage({
  entries,
  onToggle,
  onRemove,
  onAddManual,
  onReceiveChecked,
}: ShoppingPageProps) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState('шт');
  const [storeTag, setStoreTag] = useState('7745.by');

  const checkedCount = entries.filter((e) => e.checked).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#141b2b]">Список покупок</h1>
          <p className="text-sm text-[#464555]">
            Позиции из дефицита и ручные заметки к закупке. Отмеченные можно сразу оприходовать на склад.
          </p>
        </div>
        <button
          type="button"
          disabled={checkedCount === 0}
          onClick={onReceiveChecked}
          className="h-9 px-4 rounded-lg bg-[#4f46e5] disabled:opacity-40 hover:bg-[#3525cd] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Оприходовать отмеченные ({checkedCount})</span>
        </button>
      </div>

      {/* Быстрое добавление */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onAddManual(name.trim(), Math.max(1, qty), unit.trim() || 'шт', storeTag.trim() || '7745.by');
          setName('');
          setQty(1);
        }}
        className="p-3.5 rounded-xl bg-white border border-[#e5e7eb] flex flex-wrap gap-2"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Что нужно купить (например, Диск отрезной 125 мм)..."
          className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-[#e5e7eb] text-sm"
        />
        <input
          type="number"
          min={1}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          className="w-20 h-9 px-2.5 rounded-lg border border-[#e5e7eb] text-sm tabular-nums"
        />
        <input
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          className="w-16 h-9 px-2.5 rounded-lg border border-[#e5e7eb] text-sm"
        />
        <input
          value={storeTag}
          onChange={(e) => setStoreTag(e.target.value)}
          placeholder="Магазин"
          className="w-28 h-9 px-2.5 rounded-lg border border-[#e5e7eb] text-sm"
        />
        <button
          type="submit"
          className="h-9 px-3.5 rounded-lg bg-[#141b2b] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Добавить
        </button>
      </form>

      {/* Список */}
      <div className="rounded-xl bg-white border border-[#e5e7eb] divide-y divide-[#e5e7eb]">
        {entries.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6b7280] flex flex-col items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-[#9ca3af]" />
            <span>Список покупок пуст</span>
          </div>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#f9fafb]">
              <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={entry.checked}
                  onChange={() => onToggle(entry.id)}
                  className="w-4 h-4 accent-[#4f46e5] rounded"
                />
                <div className="min-w-0">
                  <div className={`text-sm font-medium truncate ${entry.checked ? 'line-through text-[#9ca3af]' : 'text-[#141b2b]'}`}>
                    {entry.name}
                  </div>
                  <div className="text-xs text-[#6b7280] tabular-nums">
                    К покупке: <b>{entry.qtyToBuy} {entry.unit}</b>
                  </div>
                </div>
              </label>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-0.5 rounded-full bg-[#f1f3ff] text-[#3525cd] text-xs font-medium">
                  {entry.storeTag}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(entry.id)}
                  className="p-1.5 text-[#6b7280] hover:text-[#be123c] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
