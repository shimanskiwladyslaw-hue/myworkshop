import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, ImagePlus, Minus, Plus, QrCode, RefreshCw, X } from 'lucide-react';
import { InventoryItem, LocationNode } from '../types/inventory';
import { formatLocationPath } from '../utils/storage';

interface QrScannerModalProps {
  open: boolean;
  locations: LocationNode[];
  items: InventoryItem[];
  onClose: () => void;
  onAdjustQty: (itemId: string, delta: number) => void;
  onAddItemInLocation: (locId: string) => void;
  onOpenItem?: (item: InventoryItem) => void;
}

const READER_ID = 'myworkshop-qr-reader';

export function QrScannerModal({
  open,
  locations,
  items,
  onClose,
  onAdjustQty,
  onAddItemInLocation,
  onOpenItem,
}: QrScannerModalProps) {
  const [code, setCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const stopCamera = async () => {
    const s = scannerRef.current;
    if (!s) return;
    try {
      if (s.isScanning) {
        await s.stop();
      }
      s.clear();
    } catch {
      // Ignore cleanup errors
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    await stopCamera();
    try {
      const scanner = new Html5Qrcode(READER_ID);
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          setCode(decodedText.trim());
          void stopCamera();
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        err instanceof Error
          ? 'Не удалось открыть камеру. Проверьте разрешение камеры или загрузите фото QR.'
          : 'Камера недоступна'
      );
    }
  };

  useEffect(() => {
    if (!open) {
      void stopCamera();
      setCode('');
      setCameraError('');
      return;
    }
    const timer = setTimeout(() => {
      void startCamera();
    }, 150);
    return () => {
      clearTimeout(timer);
      void stopCamera();
    };
  }, [open]);

  const handleScanFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError('');
    try {
      await stopCamera();
      const scanner = new Html5Qrcode(READER_ID);
      const result = await scanner.scanFile(file, true);
      setCode(result.trim());
      scanner.clear();
    } catch {
      setCameraError('На фото не удалось распознать QR-код. Попробуйте другое фото или введите код вручную.');
    }
  };

  if (!open) return null;

  const q = code.trim().toLowerCase();
  const matchedLoc = q ? locations.find((l) => l.qrCode.toLowerCase() === q) : undefined;
  const matchedItem = q
    ? items.find((i) => i.qrCode.toLowerCase() === q || i.sku.toLowerCase() === q)
    : undefined;
  const locItems = matchedLoc ? items.filter((i) => i.locationId === matchedLoc.id) : [];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-[#e1e8fd] overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
      >
        {/* Камера и ввод кода */}
        <div className="bg-[#141b2b] text-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#c3c0ff]" /> Сканер QR-меток
            </span>
            <button type="button" onClick={onClose} className="text-white/70 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            id={READER_ID}
            className="w-full rounded-xl overflow-hidden bg-black/40 min-h-[200px] flex items-center justify-center text-xs text-white/60"
          />

          {cameraError && (
            <div className="p-2.5 rounded-lg bg-[#93000a]/25 border border-[#fb7185]/40 text-xs text-[#fecdd3]">
              {cameraError}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void startCamera()}
              className="flex-1 h-9 rounded-lg bg-[#3525cd] hover:bg-[#4f46e5] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {cameraActive ? <RefreshCw className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
              <span>{cameraActive ? 'Перезапустить' : 'Включить камеру'}</span>
            </button>

            <label className="flex-1 h-9 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Фото QR</span>
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleScanFile} />
            </label>
          </div>

          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Или введите код вручную (напр. LOC-...)"
            className="w-full h-9 px-3 rounded-lg bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#c3c0ff]"
          />
        </div>

        {/* Результат сканирования */}
        <div className="p-4 space-y-3 overflow-y-auto">
          {matchedLoc ? (
            <>
              <div>
                <div className="text-xs text-[#777587]">{formatLocationPath(matchedLoc.id, locations)}</div>
                <h3 className="text-base font-semibold text-[#141b2b]">{matchedLoc.name}</h3>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {locItems.length === 0 ? (
                  <div className="text-xs text-[#777587] py-3 text-center">Ячейка пуста</div>
                ) : (
                  locItems.map((it) => (
                    <div
                      key={it.id}
                      className="p-2.5 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-medium text-[#141b2b] truncate">{it.name}</div>
                        <div className="text-[11px] text-[#777587] tabular-nums">
                          {it.qty} {it.unit}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onAdjustQty(it.id, -1)}
                          className="w-7 h-7 rounded-md bg-white border border-[#e1e8fd] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustQty(it.id, 1)}
                          className="w-7 h-7 rounded-md bg-white border border-[#e1e8fd] flex items-center justify-center cursor-pointer"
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
                className="w-full h-9 rounded-lg bg-[#3525cd] text-white text-xs font-medium cursor-pointer"
              >
                + Положить в эту ячейку
              </button>
            </>
          ) : matchedItem ? (
            <div className="p-3.5 rounded-xl bg-[#f8f9fc] border border-[#e1e8fd] space-y-3">
              <div>
                <div className="text-sm font-semibold text-[#191c1e]">{matchedItem.name}</div>
                <div className="text-xs text-[#777587] mt-0.5">
                  Место: {formatLocationPath(matchedItem.locationId, locations)}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold tabular-nums text-[#3525cd]">
                  Остаток: {matchedItem.qty} {matchedItem.unit}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAdjustQty(matchedItem.id, -1)}
                    className="w-8 h-8 rounded-md bg-white border border-[#e1e8fd] flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdjustQty(matchedItem.id, 1)}
                    className="w-8 h-8 rounded-md bg-white border border-[#e1e8fd] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {onOpenItem && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenItem(matchedItem);
                  }}
                  className="w-full h-9 rounded-lg bg-[#3525cd] hover:bg-[#1e00a9] text-white text-xs font-medium cursor-pointer"
                >
                  Открыть карточку предмета
                </button>
              )}
            </div>
          ) : q ? (
            <div className="py-4 text-center text-xs text-[#777587]">
              Код <b className="font-mono">{code}</b> не найден в текущем адресе.
            </div>
          ) : (
            <div className="py-2 text-center text-xs text-[#777587]">
              Наведите камеру на QR-код коробки, полки или предмета.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
