import { useState } from 'react';
import { Download } from 'lucide-react';
import { OperationLog, OperationType } from '../types/inventory';

interface HistoryPageProps {
  operations: OperationLog[];
}

const OP_LABELS: Record<OperationType, { label: string; cls: string }> = {
  income: { label: 'Приход', cls: 'bg-[#eef2ff] text-[#3525cd]' },
  expense: { label: 'Расход', cls: 'bg-[#fff1f2] text-[#be123c]' },
  move: { label: 'Перемещение', cls: 'bg-[#f3f4f6] text-[#464555]' },
  loan: { label: 'Выдано', cls: 'bg-[#fffbeb] text-[#b45309]' },
  return: { label: 'Возврат', cls: 'bg-[#ecfdf5] text-[#047857]' },
};

export function HistoryPage({ operations }: HistoryPageProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | OperationType>('all');

  const filtered = operations.filter((op) => (typeFilter === 'all' ? true : op.type === typeFilter));

  const exportCsv = () => {
    const header = 'Время,Операция,Предмет,Изменение,Откуда,Куда,Кому,Пользователь\n';
    const rows = filtered
      .map((o) =>
        [
          o.timestamp,
          OP_LABELS[o.type].label,
          `"${o.itemName}"`,
          o.delta ?? '',
          `"${o.fromLocation ?? ''}"`,
          `"${o.toLocation ?? ''}"`,
          `"${o.person ?? ''}"`,
          o.user,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `myworkshop-history-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
            Журнал аудита · Локальная база
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#141b2b]">История операций и выдачи</h1>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="h-9 px-3.5 rounded-lg border border-[#e5e7eb] bg-white hover:bg-[#f9fafb] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#6b7280]" />
          <span>Экспорт CSV</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['all', 'Все'],
            ['income', 'Приход'],
            ['expense', 'Расход'],
            ['move', 'Перемещение'],
            ['loan', 'Выдано'],
            ['return', 'Возврат'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTypeFilter(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              typeFilter === key
                ? 'bg-[#4f46e5] text-white border-[#4f46e5]'
                : 'bg-white text-[#464555] border-[#e5e7eb] hover:border-[#4f46e5]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-white border border-[#e5e7eb] overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#f3f4f6] border-b border-[#e5e7eb] text-[11px] uppercase tracking-wider text-[#6b7280]">
            <tr>
              <th className="py-2.5 px-3">Дата и время</th>
              <th className="py-2.5 px-3">Операция</th>
              <th className="py-2.5 px-3">Предмет</th>
              <th className="py-2.5 px-3">Количество</th>
              <th className="py-2.5 px-3">Откуда / Куда / Кому</th>
              <th className="py-2.5 px-3">Пользователь</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb]">
            {filtered.map((op) => {
              const badge = OP_LABELS[op.type];
              return (
                <tr key={op.id} className="hover:bg-[#f9fafb]">
                  <td className="py-2.5 px-3 text-xs text-[#6b7280] whitespace-nowrap tabular-nums">
                    {op.timestamp.replace('T', ' ').slice(0, 16)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#141b2b]">{op.itemName}</td>
                  <td className="py-2.5 px-3 font-semibold tabular-nums">
                    {op.delta !== undefined ? `${op.delta > 0 ? '+' : ''}${op.delta} ${op.unit ?? ''}` : '1 шт'}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#464555]">
                    {op.person
                      ? `Контакт: ${op.person}`
                      : op.fromLocation && op.toLocation
                      ? `${op.fromLocation} → ${op.toLocation}`
                      : op.toLocation || op.fromLocation || '—'}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#464555]">{op.user}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
