import { useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { WorkshopState } from '../types/inventory';
import { exportBackupZip, importBackupFile } from '../utils/storage';

interface BackupModalProps {
  open: boolean;
  state: WorkshopState;
  onClose: () => void;
  onRestore: (newState: WorkshopState) => void;
  onResetDemo: () => void;
}

export function BackupModal({ open, state, onClose, onRestore, onResetDemo }: BackupModalProps) {
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setError('');
      const restored = await importBackupFile(file);
      onRestore(restored);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка импорта');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white border border-[#e1e8fd] p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#191c1e]">Резервная копия (MyWorkshop)</h2>
          <button type="button" onClick={onClose} className="text-[#777587] hover:text-[#141b2b] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-[#464555] leading-relaxed">
          Автономное сохранение всей базы без облачных серверов: {state.items.length} предметов,{' '}
          {state.locations.length} мест хранения, фотографии и история операций.
        </p>

        {error && <div className="p-2.5 rounded-lg bg-[#ffdad6] text-[#93000a] text-xs">{error}</div>}

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => exportBackupZip(state)}
            className="w-full h-10 rounded-lg bg-[#3525cd] hover:bg-[#4f46e5] text-white text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Скачать ZIP-архив с фото</span>
          </button>

          <label className="w-full h-10 rounded-lg border border-[#e1e8fd] hover:bg-[#f9f9ff] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4 text-[#4f46e5]" />
            <span>Восстановить из ZIP / JSON</span>
            <input type="file" accept=".zip,.json" className="hidden" onChange={handleImport} />
          </label>

          {confirmReset ? (
            <div className="p-3 rounded-lg bg-[#ffdad6]/50 border border-[#fecdd3] space-y-2">
              <div className="text-xs font-medium text-[#93000a]">
                Сбросить все локальные данные к демо-базе? Это действие нельзя отменить.
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 h-8 rounded-lg border border-[#e1e8fd] bg-white text-xs font-medium cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="flex-1 h-8 rounded-lg bg-[#93000a] text-white text-xs font-medium cursor-pointer"
                >
                  Да, сбросить
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full h-9 rounded-lg text-xs text-[#777587] hover:text-[#93000a] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Сбросить к демо-данным</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
