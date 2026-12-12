import { useState } from 'react';
import { Camera, HandHelping, MapPin, RotateCcw, Trash2, X } from 'lucide-react';
import { InventoryItem, LocationNode } from '../types/inventory';
import { fileToCompressedDataUrl, formatLocationPath, isLoanOverdue } from '../utils/storage';
import { QrCodeBox } from './QrCodeBox';

interface ItemDrawerProps {
  item: InventoryItem | null;
  locations: LocationNode[];
  onClose: () => void;
  onJumpToLocation: (locationId: string) => void;
  onMoveItem: (itemId: string, newLocationId: string) => void;
  onLoanItem: (itemId: string, borrower: string, dueDate: string, note: string) => void;
  onReturnLoan: (itemId: string) => void;
  onAddPhoto: (itemId: string, dataUrl: string) => void;
  onDeleteItem: (itemId: string) => void;
}

export function ItemDrawer({
  item,
  locations,
  onClose,
  onJumpToLocation,
  onMoveItem,
  onLoanItem,
  onReturnLoan,
  onAddPhoto,
  onDeleteItem,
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

  if (!item) return null;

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
        className="w-full max-w-md bg-white h-full border-l border-[#e5e7eb] p-5 overflow-y-auto flex flex-col justify-between gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono text-[#6b7280]">{item.sku} · {item.brand}</div>
              <h2 className="text-lg font-semibold text-[#141b2b] leading-snug">{item.name}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[#f3f4f6] text-[#6b7280] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Галерея фото */}
          <div className="space-y-2">
            <div className="h-44 rounded-xl bg-[#f9f9ff] border border-[#e5e7eb] flex items-center justify-center overflow-hidden">
              {mainPhoto && <img src={mainPhoto} alt={item.name} className="max-h-full object-contain" />}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {photos.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhotoIdx(idx)}
                  className={`w-12 h-12 rounded-lg border overflow-hidden shrink-0 cursor-pointer ${
                    idx === activePhotoIdx ? 'border-[#4f46e5] ring-2 ring-[#4f46e5]/20' : 'border-[#e5e7eb]'
                  }`}
                >
                  <img src={p} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
              <label className="w-12 h-12 rounded-lg border border-[#4f46e5] bg-[#eef2ff] hover:bg-[#e2dfff] flex flex-col items-center justify-center text-[10px] text-[#3525cd] font-medium cursor-pointer shrink-0">
                <Camera className="w-4 h-4 mb-0.5" />
                <span>Камера</span>
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoUpload} />
              </label>
              <label className="w-12 h-12 rounded-lg border border-dashed border-[#c7c4d8] hover:border-[#4f46e5] flex flex-col items-center justify-center text-[10px] text-[#6b7280] cursor-pointer shrink-0">
                <span>Файл</span>
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>
          </div>

          {/* Где лежит (Матрёшка) */}
          <div className="p-3 rounded-xl bg-[#f9f9ff] border border-[#e5e7eb] space-y-2">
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
                  className="flex-1 h-8 px-2 rounded-lg border border-[#e5e7eb] bg-white text-xs"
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
                  className="px-2.5 h-8 rounded-lg bg-[#4f46e5] text-white text-xs cursor-pointer"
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
          <div className="p-3 rounded-xl border border-[#e5e7eb] space-y-2">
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
                      ? 'bg-[#fff1f2] text-[#be123c]'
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
                  className="w-full h-8 rounded-lg bg-[#4f46e5] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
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
                  className="w-full h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-xs"
                />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-xs"
                />
                <input
                  value={loanNote}
                  onChange={(e) => setLoanNote(e.target.value)}
                  placeholder="Комментарий (необязательно)"
                  className="w-full h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-xs"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowLoanForm(false)}
                    className="flex-1 h-8 rounded-lg border border-[#e5e7eb] text-xs cursor-pointer"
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
                    className="flex-1 h-8 rounded-lg bg-[#4f46e5] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
                  >
                    Выдать
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoanForm(true)}
                className="w-full h-8 rounded-lg border border-[#e5e7eb] hover:bg-[#f9fafb] text-xs font-medium text-[#141b2b] cursor-pointer"
              >
                Одолжить человеку
              </button>
            )}
          </div>

          {/* Характеристики */}
          <div>
            <div className="text-xs font-semibold text-[#141b2b] mb-1.5">Характеристики</div>
            <div className="divide-y divide-[#e5e7eb] border border-[#e5e7eb] rounded-xl px-3">
              {Object.entries(item.specs).map(([k, v]) => (
                <div key={k} className="py-2 flex justify-between text-xs">
                  <span className="text-[#6b7280]">{k}</span>
                  <span className="font-medium text-[#141b2b]">{v}</span>
                </div>
              ))}
              <div className="py-2 flex justify-between text-xs">
                <span className="text-[#6b7280]">Остаток / Мин. запас</span>
                <span className="font-semibold tabular-nums">
                  {item.qty} / {item.minStock} {item.unit}
                </span>
              </div>
            </div>
          </div>

          {/* Теги и QR */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#f9f9ff] border border-[#e5e7eb]">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#141b2b]">QR-метка предмета</div>
              <div className="text-[11px] font-mono text-[#6b7280]">{item.qrCode}</div>
              <div className="flex flex-wrap gap-1">
                {item.tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded-full bg-white border border-[#e5e7eb] text-[11px]">
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <QrCodeBox value={item.qrCode} size={76} />
          </div>
        </div>

        <div className="pt-3 border-t border-[#e5e7eb] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onDeleteItem(item.id);
              onClose();
            }}
            className="h-9 px-3 rounded-lg border border-[#fecdd3] text-[#be123c] hover:bg-[#fff1f2] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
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
