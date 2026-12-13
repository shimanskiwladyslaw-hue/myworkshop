import { useMemo, useState } from 'react';
import { CheckCircle2, Plus, ShoppingCart, Store, Trash2 } from 'lucide-react';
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

  const groupedByStore = useMemo(() => {
    const map = new Map<string, ShoppingEntry[]>();
    for (const entry of entries) {
      const store = entry.storeTag?.trim() || 'Прочее';
      const list = map.get(store) ?? [];
      list.push(entry);
      map.set(store, list);
    }
    return Array.from(map.entries());
  }, [entries]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#3525cd]">
            Снабжение и пополнение
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#191c1e]">Список покупок</h1>
          <p className="text-sm text-[#464555] mt-0.5">
            Позиции из дефицита и ручные заметки к закупке. Отмеченные можно сразу оприходовать на склад.
          </p>
        </div>
        <button
          type="button"
          disabled={checkedCount === 0}
          onClick={onReceiveChecked}
          className="h-9 px-4 rounded-lg bg-[#3525cd] disabled:opacity-40 hover:bg-[#1e00a9] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
        className="p-3.5 rounded-xl mw-card grid grid-cols-1 sm:grid-cols-12 gap-2"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Что нужно купить (например, Диск отрезной 125 мм)..."
          className="sm:col-span-5 h-9 px-3 rounded-lg bg-[#f8f9fc] border border-[#e1e8fd] text-sm text-[#191c1e] placeholder:text-[#777587] focus:outline-none focus:bg-white focus:border-[#3525cd]"
        />
        <div className="sm:col-span-3 flex gap-2">
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="w-20 h-9 px-2.5 rounded-lg bg-[#f8f9fc] border border-[#e1e8fd] text-sm tabular-nums focus:outline-none focus:bg-white focus:border-[#3525cd]"
          />
          <input
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-[#f8f9fc] border border-[#e1e8fd] text-sm focus:outline-none focus:bg-white focus:border-[#3525cd]"
          />
        </div>
        <input
          value={storeTag}
          onChange={(e) => setStoreTag(e.target.value)}
          placeholder="Магазин"
          className="sm:col-span-2 h-9 px-2.5 rounded-lg bg-[#f8f9fc] border border-[#e1e8fd] text-sm focus:outline-none focus:bg-white focus:border-[#3525cd]"
        />
        <button
          type="submit"
          className="sm:col-span-2 h-9 px-3.5 rounded-lg bg-[#3525cd] hover:bg-[#1e00a9] text-white text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Добавить
        </button>
      </form>

      {/* Список по магазинам */}
      {entries.length === 0 ? (
        <div className="p-10 rounded-xl mw-card text-center text-sm text-[#777587] flex flex-col items-center gap-2">
          <span className="w-10 h-10 rounded-full bg-[#f2f3f6] text-[#3525cd] flex items-center justify-center">
            <ShoppingCart className="w-5 h-5" />
          </span>
          <span>Список покупок пуст</span>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByStore.map(([store, list]) => (
            <div key={store} className="rounded-xl mw-card overflow-hidden">
              <div className="px-4 py-2.5 bg-[#f2f3f6] border-b border-[#e1e8fd] flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#191c1e]">
                  <Store className="w-3.5 h-3.5 text-[#3525cd]" />
                  <span>{store}</span>
                </div>
                <span className="text-[11px] font-medium text-[#777587] tabular-nums">
                  {list.length} поз.
                </span>
              </div>
              <div className="divide-y divide-[#e1e8fd]">
                {list.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3.5 flex items-center justify-between gap-3 hover:bg-[#f8f9fc] transition-colors"
                  >
                    <label className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={entry.checked}
                        onChange={() => onToggle(entry.id)}
                        className="w-4 h-4 accent-[#3525cd] rounded"
                      />
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium truncate ${
                            entry.checked ? 'line-through text-[#777587]' : 'text-[#191c1e]'
                          }`}
                        >
                          {entry.name}
                        </div>
                        <div className="text-xs text-[#464555] tabular-nums mt-0.5">
                          К покупке: <b>{entry.qtyToBuy} {entry.unit}</b>
                        </div>
                      </div>
                    </label>
                    <button
                      type="button"
                      onClick={() => onRemove(entry.id)}
                      className="p-1.5 rounded-lg text-[#777587] hover:bg-[#ffdad6]/50 hover:text-[#ba1a1a] transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
