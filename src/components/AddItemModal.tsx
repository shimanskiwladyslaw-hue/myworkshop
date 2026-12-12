import { useState } from 'react';
import { Camera, X } from 'lucide-react';
import { CATEGORY_TREE } from '../data/seed';
import { InventoryItem, LocationNode } from '../types/inventory';
import { fileToCompressedDataUrl, formatLocationPath } from '../utils/storage';
import { makeSvgThumb } from '../utils/thumbnails';

interface AddItemModalProps {
  open: boolean;
  locations: LocationNode[];
  defaultLocationId?: string;
  onClose: () => void;
  onCreate: (item: Omit<InventoryItem, 'id' | 'updatedAt' | 'qrCode'>) => void;
}

export function AddItemModal({ open, locations, defaultLocationId, onClose, onCreate }: AddItemModalProps) {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState(CATEGORY_TREE[0].name);
  const [subcategory, setSubcategory] = useState(CATEGORY_TREE[0].subcategories[0]);
  const [brand, setBrand] = useState('Makita');
  const [locationId, setLocationId] = useState(defaultLocationId || locations[0]?.id || '');
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState('шт');
  const [minStock, setMinStock] = useState(1);
  const [tagsRaw, setTagsRaw] = useState('#инструмент');
  const [photos, setPhotos] = useState<string[]>([]);

  if (!open) return null;

  const activeGroup = CATEGORY_TREE.find((c) => c.name === category) ?? CATEGORY_TREE[0];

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
      photos: photos.length > 0 ? photos : [makeSvgThumb('#eef2ff', '#4f46e5', name.slice(0, 10), 'drill')],
    });
    setName('');
    setSku('');
    setPhotos([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white border border-[#e5e7eb] p-5 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#141b2b]">Добавить предмет</h2>
          <button type="button" onClick={onClose} className="text-[#6b7280] hover:text-[#141b2b] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#464555]">Название *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, Перфоратор Makita HR2470"
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#e5e7eb] text-sm focus:outline-none focus:border-[#4f46e5]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#464555]">Артикул / SKU</label>
            <input
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="MAK-HR2470"
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#e5e7eb] text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#464555]">Бренд</label>
            <input
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#e5e7eb] text-sm"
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
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#e5e7eb] text-sm bg-white"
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
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#e5e7eb] text-sm bg-white"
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
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#e5e7eb] text-sm bg-white"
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
                className="w-24 h-9 px-2.5 rounded-lg border border-[#e5e7eb] text-sm tabular-nums"
              />
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="flex-1 h-9 px-2.5 rounded-lg border border-[#e5e7eb] text-sm"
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
              className="mt-1 w-full h-9 px-2.5 rounded-lg border border-[#e5e7eb] text-sm tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#464555]">Теги (через пробел)</label>
            <input
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="#гарантия #дача #сезонное"
              className="mt-1 w-full h-9 px-3 rounded-lg border border-[#e5e7eb] text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[#464555] block mb-1">Фотографии предмета</label>
            <div className="flex items-center gap-2 flex-wrap">
              {photos.map((p, idx) => (
                <img key={idx} src={p} alt="" className="w-12 h-12 rounded-lg object-cover border border-[#e5e7eb]" />
              ))}
              <label className="h-12 px-3 rounded-lg border border-[#4f46e5] bg-[#eef2ff] hover:bg-[#e2dfff] inline-flex items-center gap-1.5 text-xs font-medium text-[#3525cd] cursor-pointer">
                <Camera className="w-4 h-4" />
                <span>Сделать фото</span>
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
              </label>
              <label className="h-12 px-3 rounded-lg border border-dashed border-[#c7c4d8] hover:border-[#4f46e5] inline-flex items-center gap-1.5 text-xs text-[#6b7280] cursor-pointer">
                <span>Из галереи</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </label>
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-9 px-4 rounded-lg border border-[#e5e7eb] text-xs font-medium cursor-pointer">
            Отмена
          </button>
          <button type="submit" className="h-9 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#3525cd] text-white text-xs font-medium cursor-pointer">
            Сохранить предмет
          </button>
        </div>
      </form>
    </div>
  );
}
