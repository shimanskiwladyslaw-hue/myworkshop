import { useEffect, useState } from 'react';
import { Camera, HandHelping, MapPin, Minus, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { CATEGORY_TREE } from '../data/seed';
import { InventoryItem, LocationNode } from '../types/inventory';
import { fileToCompressedDataUrl, formatLocationPath, isLoanOverdue } from '../utils/storage';
import { QrCodeBox } from './QrCodeBox';

interface ItemDrawerProps {
  item: InventoryItem | null;
  locations: LocationNode[];
  onClose: () => void;
  onJumpToLocation: (locationId: string) => void;
  onMoveItem: (itemId: string, newLocationId: string) => void;
  onUpdateItem: (itemId: string, patch: Partial<InventoryItem>) => void;
  onLoanItem: (itemId: string, borrower: string, dueDate: string, note: string) => void;
  onReturnLoan: (itemId: string) => void;
  onAddPhoto: (itemId: string, dataUrl: string) => void;
  onDeleteItem: (itemId: string) => void;
  onAdjustQty?: (itemId: string, delta: number) => void;
}

export function ItemDrawer({
  item,
  locations,
  onClose,
  onJumpToLocation,
  onMoveItem,
  onUpdateItem,
  onLoanItem,
  onReturnLoan,
  onAddPhoto,
  onDeleteItem,
  onAdjustQty,
}: ItemDrawerProps) {
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [borrower, setBorrower] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [loanNote, setLoanNote] = useState('');
  const [moving, setMoving] = useState(false);
  const [targetLoc, setTargetLoc] = useState('');

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSku, setEditSku] = useState('');
  const [editBrand, setEditBrand] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editSubcategory, setEditSubcategory] = useState('');
  const [editUnit, setEditUnit] = useState('шт');
  const [editMinStock, setEditMinStock] = useState(1);
  const [editTags, setEditTags] = useState('');

  useEffect(() => {
    setActivePhotoIdx(0);
    setMoving(false);
    setShowLoanForm(false);
    setEditing(false);
  }, [item?.id]);

  if (!item) return null;

  const startEdit = () => {
    const catExists = CATEGORY_TREE.some((c) => c.name === item.category);
    const cat = catExists ? item.category : CATEGORY_TREE[0].name;
    const grp = CATEGORY_TREE.find((c) => c.name === cat) ?? CATEGORY_TREE[0];
    const sub = grp.subcategories.includes(item.subcategory) ? item.subcategory : grp.subcategories[0];
    setEditName(item.name);
    setEditSku(item.sku);
    setEditBrand(item.brand);
    setEditCategory(cat);
    setEditSubcategory(sub);
    setEditUnit(item.unit);
    setEditMinStock(item.minStock);
    setEditTags(item.tags.join(' '));
    setEditing(true);
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    const tags = editTags
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    onUpdateItem(item.id, {
      name: editName.trim(),
      sku: editSku.trim() || item.sku,
      brand: editBrand.trim() || 'Без бренда',
      category: editCategory,
      subcategory: editSubcategory,
      unit: editUnit.trim() || 'шт',
      minStock: Math.max(0, editMinStock),
      tags,
      specs: { ...item.specs, Категория: editSubcategory },
    });
    setEditing(false);
  };

  const activeEditGroup = CATEGORY_TREE.find((c) => c.name === editCategory) ?? CATEGORY_TREE[0];

  const photos = item.photos.length > 0 ? item.photos : [];
  const mainPhoto = photos[activePhotoIdx] ?? photos[0];

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToCompressedDataUrl(file);
    onAddPhoto(item.id, url);
    setActivePhotoIdx(photos.length);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={onClose}>
      <div
        className="w-full max-w-md bg-white h-full border-l border-[#e1e8fd] p-5 overflow-y-auto flex flex-col justify-between gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono text-[#777587]">{item.sku} · {item.brand}</div>
              <h2 className="text-lg font-semibold text-[#141b2b] leading-snug">{item.name}</h2>
              <div className="text-xs text-[#4f46e5] mt-0.5">
                {item.category} / {item.subcategory}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                title="Редактировать"
                onClick={() => (editing ? setEditing(false) : startEdit())}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  editing ? 'bg-[#e9edff] text-[#4f46e5]' : 'hover:bg-[#f1f3ff] text-[#777587]'
                }`}
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-[#f1f3ff] text-[#777587] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {editing && (
            <form onSubmit={saveEdit} className="p-3 rounded-xl bg-[#f9f9ff] border border-[#c7c4d8] space-y-2.5">
              <div className="text-xs font-semibold text-[#3525cd]">Редактирование карточки</div>
              <input
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Название"
                className="w-full h-8 px-2.5 rounded-lg border border-[#e1e8fd] bg-white text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={editSku}
                  onChange={(e) => setEditSku(e.target.value)}
                  placeholder="Артикул"
                  className="h-8 px-2.5 rounded-lg border border-[#e1e8fd] bg-white text-xs"
                />
                <input
                  value={editBrand}
                  onChange={(e) => setEditBrand(e.target.value)}
                  placeholder="Бренд"
                  className="h-8 px-2.5 rounded-lg border border-[#e1e8fd] bg-white text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={editCategory}
                  onChange={(e) => {
                    const next = e.target.value;
                    setEditCategory(next);
                    const grp = CATEGORY_TREE.find((c) => c.name === next);
                    if (grp) setEditSubcategory(grp.subcategories[0]);
                  }}
                  className="h-8 px-2 rounded-lg border border-[#e1e8fd] bg-white text-xs"
                >
                  {CATEGORY_TREE.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={editSubcategory}
                  onChange={(e) => setEditSubcategory(e.target.value)}
                  className="h-8 px-2 rounded-lg border border-[#e1e8fd] bg-white text-xs"
                >
                  {activeEditGroup.subcategories.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={editUnit}
                  onChange={(e) => setEditUnit(e.target.value)}
                  placeholder="Ед. изм."
                  className="h-8 px-2.5 rounded-lg border border-[#e1e8fd] bg-white text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={editMinStock}
                  onChange={(e) => setEditMinStock(Number(e.target.value))}
                  placeholder="Мин. остаток"
                  className="h-8 px-2.5 rounded-lg border border-[#e1e8fd] bg-white text-xs tabular-nums"
                />
              </div>
              <input
                value={editTags}
                onChange={(e) => setEditTags(e.target.value)}
                placeholder="Теги: #гарантия #дача"
                className="w-full h-8 px-2.5 rounded-lg border border-[#e1e8fd] bg-white text-xs"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="h-7 px-3 rounded-lg border border-[#e1e8fd] bg-white text-xs cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="h-7 px-3 rounded-lg bg-[#3525cd] text-white text-xs font-medium cursor-pointer"
                >
                  Сохранить
                </button>
              </div>
            </form>
          )}

          {/* Быстрое изменение остатка */}
          <div className="p-3 rounded-xl bg-[#f8f9fc] border border-[#e1e8fd] flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-medium text-[#777587]">Текущий остаток</div>
              <div className="text-base font-semibold tabular-nums text-[#191c1e]">
                {item.qty} {item.unit}{' '}
                <span className="text-xs font-normal text-[#777587]">· мин. {item.minStock}</span>
              </div>
            </div>
            {onAdjustQty && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onAdjustQty(item.id, -1)}
                  className="w-8 h-8 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustQty(item.id, 1)}
                  className="w-8 h-8 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Галерея фото */}
          <div className="space-y-2">
            <div className="h-44 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd] flex items-center justify-center overflow-hidden">
              {mainPhoto && <img src={mainPhoto} alt={item.name} className="max-h-full object-contain" />}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {photos.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhotoIdx(idx)}
                  className={`w-12 h-12 rounded-lg border overflow-hidden shrink-0 cursor-pointer ${
                    idx === activePhotoIdx ? 'border-[#4f46e5] ring-2 ring-[#4f46e5]/20' : 'border-[#e1e8fd]'
                  }`}
                >
                  <img src={p} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
              <label className="w-12 h-12 rounded-lg border border-[#4f46e5] bg-[#e9edff] hover:bg-[#e2dfff] flex flex-col items-center justify-center text-[10px] text-[#3525cd] font-medium cursor-pointer shrink-0">
                <Camera className="w-4 h-4 mb-0.5" />
                <span>Камера</span>
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoUpload} />
              </label>
              <label className="w-12 h-12 rounded-lg border border-dashed border-[#c7c4d8] hover:border-[#4f46e5] flex flex-col items-center justify-center text-[10px] text-[#777587] cursor-pointer shrink-0">
                <span>Файл</span>
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>
          </div>

          {/* Где лежит (Матрёшка) */}
          <div className="p-3 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#141b2b] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#4f46e5]" /> Место хранения
              </span>
              <button
                type="button"
                onClick={() => {
                  onJumpToLocation(item.locationId);
                  onClose();
                }}
                className="text-xs text-[#4f46e5] hover:underline cursor-pointer"
              >
                Открыть ячейку →
              </button>
            </div>
            <div className="text-xs text-[#464555]">{formatLocationPath(item.locationId, locations)}</div>
            {moving ? (
              <div className="flex gap-2 pt-1">
                <select
                  value={targetLoc || item.locationId}
                  onChange={(e) => setTargetLoc(e.target.value)}
                  className="flex-1 h-8 px-2 rounded-lg border border-[#e1e8fd] bg-white text-xs"
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {formatLocationPath(l.id, locations)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    onMoveItem(item.id, targetLoc || item.locationId);
                    setMoving(false);
                  }}
                  className="px-2.5 h-8 rounded-lg bg-[#3525cd] text-white text-xs cursor-pointer"
                >
                  ОК
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTargetLoc(item.locationId);
                  setMoving(true);
                }}
                className="text-xs font-medium text-[#4f46e5] hover:underline cursor-pointer"
              >
                Переместить в другое место
              </button>
            )}
          </div>

          {/* Выдача / Одолжено (ГдеЛежит) */}
          <div className="p-3 rounded-xl border border-[#e1e8fd] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#141b2b] flex items-center gap-1.5">
                <HandHelping className="w-3.5 h-3.5 text-[#f59e0b]" /> Временная передача
              </span>
            </div>
            {item.loan ? (
              <div className="space-y-2">
                <div
                  className={`p-2.5 rounded-lg text-xs ${
                    isLoanOverdue(item.loan.dueDate)
                      ? 'bg-[#ffdad6] text-[#93000a]'
                      : 'bg-[#fffbeb] text-[#b45309]'
                  }`}
                >
                  <div>
                    На руках у: <b>{item.loan.borrower}</b>
                  </div>
                  <div>Вернуть до: {item.loan.dueDate}</div>
                  {item.loan.note && <div className="mt-1 opacity-80">{item.loan.note}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => onReturnLoan(item.id)}
                  className="w-full h-8 rounded-lg bg-[#3525cd] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Отметить возврат на место
                </button>
              </div>
            ) : showLoanForm ? (
              <div className="space-y-2">
                <input
                  value={borrower}
                  onChange={(e) => setBorrower(e.target.value)}
                  placeholder="Кому отдали (например, Иван)"
                  className="w-full h-8 px-2.5 rounded-lg border border-[#e1e8fd] text-xs"
                />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-[#e1e8fd] text-xs"
                />
                <input
                  value={loanNote}
                  onChange={(e) => setLoanNote(e.target.value)}
                  placeholder="Комментарий (необязательно)"
                  className="w-full h-8 px-2.5 rounded-lg border border-[#e1e8fd] text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLoanForm(false)}
                    className="flex-1 h-8 rounded-lg border border-[#e1e8fd] text-xs cursor-pointer"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    disabled={!borrower.trim()}
                    onClick={() => {
                      onLoanItem(item.id, borrower.trim(), dueDate, loanNote.trim());
                      setShowLoanForm(false);
                      setBorrower('');
                      setLoanNote('');
                    }}
                    className="flex-1 h-8 rounded-lg bg-[#3525cd] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
                  >
                    Выдать
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoanForm(true)}
                className="w-full h-8 rounded-lg border border-[#e1e8fd] hover:bg-[#f9f9ff] text-xs font-medium text-[#141b2b] cursor-pointer"
              >
                Одолжить человеку
              </button>
            )}
          </div>

          {/* Характеристики */}
          <div>
            <div className="text-xs font-semibold text-[#141b2b] mb-1.5">Характеристики</div>
            <div className="divide-y divide-[#e1e8fd] border border-[#e1e8fd] rounded-xl px-3">
              {Object.entries(item.specs).map(([k, v]) => (
                <div key={k} className="py-2 flex justify-between text-xs">
                  <span className="text-[#777587]">{k}</span>
                  <span className="font-medium text-[#141b2b]">{v}</span>
                </div>
              ))}
              <div className="py-2 flex justify-between text-xs">
                <span className="text-[#777587]">Остаток / Мин. запас</span>
                <span className="font-semibold tabular-nums">
                  {item.qty} / {item.minStock} {item.unit}
                </span>
              </div>
            </div>
          </div>

          {/* Теги и QR */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd]">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#141b2b]">QR-метка предмета</div>
              <div className="text-[11px] font-mono text-[#777587]">{item.qrCode}</div>
              <div className="flex flex-wrap gap-1">
                {item.tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded-full bg-white border border-[#e1e8fd] text-[11px]">
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <QrCodeBox value={item.qrCode} size={76} />
          </div>
        </div>

        <div className="pt-3 border-t border-[#e1e8fd] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onDeleteItem(item.id);
              onClose();
            }}
            className="h-9 px-3 rounded-lg border border-[#fecdd3] text-[#93000a] hover:bg-[#ffdad6] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Удалить
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg bg-[#141b2b] text-white text-xs font-medium cursor-pointer"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
}
