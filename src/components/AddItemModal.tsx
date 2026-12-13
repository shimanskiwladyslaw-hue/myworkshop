import { useEffect, useMemo, useState } from 'react';
import { Camera, Search, Sparkles, X } from 'lucide-react';
import { CATEGORY_TREE } from '../data/seed';
import { DictionaryEntry, ITEM_DICTIONARY } from '../data/dictionary';
import { InventoryItem, LocationNode } from '../types/inventory';
import { lookupProductBarcode } from '../utils/barcodeLookup';
import { fileToCompressedDataUrl, formatLocationPath, getRootSpace } from '../utils/storage';
import { fallbackThumbForItem } from '../utils/thumbnails';

interface AddItemModalProps {
  open: boolean;
  locations: LocationNode[];
  existingItems?: InventoryItem[];
  defaultLocationId?: string;
  onClose: () => void;
  onCreate: (item: Omit<InventoryItem, 'id' | 'updatedAt' | 'qrCode'>) => void;
}

export function AddItemModal({
  open,
  locations,
  existingItems = [],
  defaultLocationId,
  onClose,
  onCreate,
}: AddItemModalProps) {
  const [name, setName] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [barcodeMsg, setBarcodeMsg] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState(CATEGORY_TREE[0].name);
  const [subcategory, setSubcategory] = useState(CATEGORY_TREE[0].subcategories[0]);
  const [brand, setBrand] = useState('');
  const [locationId, setLocationId] = useState(defaultLocationId || locations[0]?.id || '');
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState('шт');
  const [minStock, setMinStock] = useState(1);
  const [tagsRaw, setTagsRaw] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setLocationId(defaultLocationId || locations[0]?.id || '');
  }, [open, defaultLocationId, locations]);

  const rootSpace = useMemo(
    () => getRootSpace(locationId || locations[0]?.id || '', locations),
    [locationId, locations]
  );

  const suggestions = useMemo(() => {
    const q = name.trim().toLowerCase();
    const userEntries: DictionaryEntry[] = existingItems.map((it) => ({
      name: it.name,
      category: it.category,
      subcategory: it.subcategory,
      unit: it.unit,
      tags: it.tags,
      spaces: [getRootSpace(it.locationId, locations)],
    }));

    const seen = new Set<string>();
    const combined = [...userEntries, ...ITEM_DICTIONARY].filter((e) => {
      const k = e.name.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    const filtered = q
      ? combined.filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q) ||
            e.subcategory.toLowerCase().includes(q) ||
            e.tags.join(' ').toLowerCase().includes(q)
        )
      : combined;

    return filtered
      .sort((a, b) => {
        const aMatch = a.spaces.includes(rootSpace) ? 0 : 1;
        const bMatch = b.spaces.includes(rootSpace) ? 0 : 1;
        return aMatch - bMatch;
      })
      .slice(0, 7);
  }, [name, existingItems, locations, rootSpace]);

  if (!open) return null;

  const activeGroup = CATEGORY_TREE.find((c) => c.name === category) ?? CATEGORY_TREE[0];

  const applySuggestion = (entry: DictionaryEntry) => {
    setName(entry.name);
    setCategory(entry.category);
    setSubcategory(entry.subcategory);
    setUnit(entry.unit);
    setTagsRaw(entry.tags.join(' '));
    setShowSuggestions(false);
  };

  const handleBarcodeSearch = async () => {
    if (!barcode.trim()) return;
    setBarcodeLoading(true);
    setBarcodeMsg('');
    try {
      const result = await lookupProductBarcode(barcode);
      if (result) {
        setName(result.name);
        if (result.brand) setBrand(result.brand);
        setSku(barcode.trim());
        setBarcodeMsg(`Найдено в ${result.source}`);
      } else {
        setBarcodeMsg('Не найдено в открытых базах — введите название вручную.');
      }
    } finally {
      setBarcodeLoading(false);
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToCompressedDataUrl(file);
    setPhotos((prev) => [...prev, url]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const tags = tagsRaw
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    onCreate({
      name: name.trim(),
      sku: sku.trim() || `ART-${Date.now().toString().slice(-5)}`,
      category,
      subcategory,
      brand: brand.trim() || 'Без бренда',
      locationId: locationId || locations[0].id,
      qty: Math.max(0, qty),
      unit: unit.trim() || 'шт',
      minStock: Math.max(0, minStock),
      tags,
      specs: { Категория: subcategory },
      photos: photos.length > 0 ? photos : [fallbackThumbForItem(category, name.trim())],
    });
    setName('');
    setBarcode('');
    setBarcodeMsg('');
    setSku('');
    setBrand('');
    setQty(1);
    setUnit('шт');
    setMinStock(1);
    setTagsRaw('');
    setPhotos([]);
    setCategory(CATEGORY_TREE[0].name);
    setSubcategory(CATEGORY_TREE[0].subcategories[0]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white border border-[#e1e8fd] p-5 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#141b2b]">Добавить предмет</h2>
          <button type="button" onClick={onClose} className="text-[#777587] hover:text-[#141b2b] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Поиск по штрих-коду EAN-13 (Open Products Facts / Open Food Facts) */}
          <div className="sm:col-span-2 p-2.5 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd] space-y-1.5">
            <div className="text-[11px] font-medium text-[#464555]">
              Быстрое заполнение по штрих-коду (Open Products / Food Facts)
            </div>
            <div className="flex gap-2">
              <input
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Введите штрих-код EAN-13 (напр. 3017620422003)"
                className="flex-1 h-8 px-2.5 rounded-lg bg-white border border-[#e1e8fd] text-xs font-mono"
              />
              <button
                type="button"
                disabled={barcodeLoading || !barcode.trim()}
                onClick={() => void handleBarcodeSearch()}
                className="h-8 px-3 rounded-lg bg-[#3525cd] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{barcodeLoading ? '...' : 'Найти'}</span>
              </button>
            </div>
            {barcodeMsg && <div className="text-[11px] text-[#3525cd]">{barcodeMsg}</div>}
          </div>

          <div className="sm:col-span-2 relative">
            <label className="text-xs font-medium text-[#464555] flex items-center justify-between">
              <span>Название *</span>
              <span className="text-[10px] text-[#4f46e5] inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Подсказки: {rootSpace}
              </span>
            </label>
            <input
              required
              value={name}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setName(e.target.value);
                setShowSuggestions(true);
              }}
              placeholder={
                rootSpace === 'Дом'
                  ? 'Начните ввод: тарелка, кружка, лампочка...'
                  : rootSpace === 'Территория'
                  ? 'Начните ввод: лопата, шланг, триммер...'
                  : 'Начните ввод: дрель, ключ гаечный, болт М8...'
              }
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#e1e8fd] text-sm focus:outline-none focus:border-[#4f46e5]"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-[62px] z-30 rounded-xl bg-white border border-[#c7c4d8] shadow-lg overflow-hidden divide-y divide-[#f1f3ff]">
                {suggestions.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applySuggestion(s)}
                    className="w-full px-3 py-2 text-left hover:bg-[#e9edff] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="text-xs font-medium text-[#141b2b] truncate">{s.name}</span>
                    <span className="text-[10px] text-[#777587] shrink-0">
                      {s.subcategory} · {s.unit}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-medium text-[#464555]">Артикул / SKU</label>
            <input
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="MAK-HR2470"
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#e1e8fd] text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#464555]">Бренд</label>
            <input
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#e1e8fd] text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#464555]">Категория</label>
            <select
              value={category}
              onChange={(e) => {
                const next = e.target.value;
                setCategory(next);
                const grp = CATEGORY_TREE.find((c) => c.name === next);
                if (grp) setSubcategory(grp.subcategories[0]);
              }}
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#e1e8fd] text-sm bg-white"
            >
              {CATEGORY_TREE.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-[#464555]">Подкатегория</label>
            <select
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#e1e8fd] text-sm bg-white"
            >
              {activeGroup.subcategories.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#464555]">Место хранения (Матрёшка)</label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#e1e8fd] text-sm bg-white"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {formatLocationPath(l.id, locations)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-[#464555]">Количество и ед.</label>
            <div className="mt-1 flex gap-2">
              <input
                type="number"
                min={0}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-24 h-9 px-2.5 rounded-lg border border-[#e1e8fd] text-sm tabular-nums"
              />
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="flex-1 h-9 px-2.5 rounded-lg border border-[#e1e8fd] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#464555]">Мин. остаток</label>
            <input
              type="number"
              min={0}
              value={minStock}
              onChange={(e) => setMinStock(Number(e.target.value))}
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#e1e8fd] text-sm tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#464555]">Теги (через пробел)</label>
            <input
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="#гарантия #дача #сезонное"
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#e1e8fd] text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#464555] block mb-1">Фотографии предмета</label>
            <div className="flex items-center gap-2 flex-wrap">
              {photos.map((p, idx) => (
                <div key={idx} className="relative group">
                  <img src={p} alt="" className="w-12 h-12 rounded-lg object-cover border border-[#e1e8fd]" />
                  <button
                    type="button"
                    title="Удалить фото"
                    onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#93000a] text-white flex items-center justify-center opacity-90 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
              <label className="h-12 px-3 rounded-lg border border-[#4f46e5] bg-[#e9edff] hover:bg-[#e2dfff] inline-flex items-center gap-1.5 text-xs font-medium text-[#3525cd] cursor-pointer">
                <Camera className="w-4 h-4" />
                <span>Сделать фото</span>
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
              </label>
              <label className="h-12 px-3 rounded-lg border border-dashed border-[#c7c4d8] hover:border-[#4f46e5] inline-flex items-center gap-1.5 text-xs text-[#777587] cursor-pointer">
                <span>Из галереи</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </label>
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-9 px-4 rounded-lg border border-[#e1e8fd] text-xs font-medium cursor-pointer">
            Отмена
          </button>
          <button type="submit" className="h-9 px-4 rounded-lg bg-[#3525cd] hover:bg-[#4f46e5] text-white text-xs font-medium cursor-pointer">
            Сохранить предмет
          </button>
        </div>
      </form>
    </div>
  );
}
