import { useMemo, useState } from 'react';
import { ArrowLeftRight, BarChart3, Download, History as HistoryIcon, Search } from 'lucide-react';
import { OperationLog, OperationType } from '../types/inventory';

interface HistoryPageProps {
  operations: OperationLog[];
}

const OP_LABELS: Record<OperationType, { label: string; dot: string; cls: string }> = {
  income: { label: 'Приход', dot: 'bg-[#3525cd]', cls: 'bg-[#e2dfff]/70 text-[#3525cd]' },
  expense: { label: 'Расход', dot: 'bg-[#7e3000]', cls: 'bg-[#ffdbcc] text-[#7e3000]' },
  move: { label: 'Перемещение', dot: 'bg-[#585f6c]', cls: 'bg-[#f2f3f6] text-[#464555]' },
  loan: { label: 'Выдано', dot: 'bg-[#b45309]', cls: 'bg-[#fffbeb] text-[#b45309]' },
  return: { label: 'Возврат', dot: 'bg-[#047857]', cls: 'bg-[#ecfdf5] text-[#047857]' },
};

export function HistoryPage({ operations }: HistoryPageProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | OperationType>('all');
  const [userFilter, setUserFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const users = useMemo(
    () => Array.from(new Set(operations.map((o) => o.user).filter(Boolean))),
    [operations]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return operations.filter((op) => {
      if (typeFilter !== 'all' && op.type !== typeFilter) return false;
      if (userFilter !== 'all' && op.user !== userFilter) return false;
      if (q) {
        const hay = `${op.itemName} ${op.person ?? ''} ${op.fromLocation ?? ''} ${op.toLocation ?? ''} ${op.user}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [operations, typeFilter, userFilter, query]);

  const summary = useMemo(() => {
    let incomeCount = 0;
    let expenseCount = 0;
    let moveCount = 0;
    for (const op of operations) {
      if (op.type === 'income' || op.type === 'return') incomeCount += 1;
      else if (op.type === 'expense' || op.type === 'loan') expenseCount += 1;
      else if (op.type === 'move') moveCount += 1;
    }

    const now = new Date();
    const days: { key: string; short: string; count: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const short = d.toLocaleDateString('ru-RU', { weekday: 'short' }).slice(0, 2);
      days.push({
        key,
        short,
        count: operations.filter((o) => o.timestamp.slice(0, 10) === key).length,
      });
    }
    const maxDay = Math.max(1, ...days.map((d) => d.count));

    return { incomeCount, expenseCount, moveCount, days, maxDay };
  }, [operations]);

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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#3525cd]">
            Журнал аудита
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#191c1e]">История операций</h1>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="h-9 px-3.5 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] text-xs font-medium text-[#191c1e] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#464555]" />
          <span>Экспорт CSV</span>
        </button>
      </div>

      {/* 3 KPI карточки аудита */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl mw-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#464555]">Всего операций</span>
            <span className="w-8 h-8 rounded-lg bg-[#e2dfff]/60 text-[#3525cd] flex items-center justify-center">
              <HistoryIcon className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums text-[#191c1e]">
              {operations.length}
            </span>
            <span className="text-xs text-[#777587]">в журнале</span>
          </div>
        </div>

        <div className="p-4 rounded-xl mw-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#464555]">Приход / Расход</span>
            <span className="w-8 h-8 rounded-lg bg-[#f2f3f6] text-[#464555] flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-xl font-semibold text-[#3525cd]">+{summary.incomeCount}</span>
              <span className="text-[#c7c4d8]">/</span>
              <span className="text-xl font-semibold text-[#7e3000]">-{summary.expenseCount}</span>
            </div>
            <span className="text-xs text-[#777587] tabular-nums">{summary.moveCount} перемещ.</span>
          </div>
        </div>

        <div className="p-4 rounded-xl mw-card flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#464555] flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-[#3525cd]" />
              <span>Активность за 7 дней</span>
            </div>
            <div className="text-sm font-semibold text-[#191c1e] mt-1.5">
              {users.length} {users.length === 1 ? 'участник' : 'участника'}
            </div>
            <div className="text-xs text-[#777587] truncate">
              {users.join(', ') || 'Локальный профиль'}
            </div>
          </div>
          <div className="flex items-end gap-1.5 shrink-0">
            {summary.days.map((d, idx) => {
              const hPct = d.count === 0 ? 18 : Math.max(24, Math.round((d.count / summary.maxDay) * 100));
              const isToday = idx === summary.days.length - 1;
              return (
                <div key={d.key} className="flex flex-col items-center gap-1">
                  <div className="h-10 flex items-end">
                    <div
                      title={`${d.key}: ${d.count}`}
                      style={{ height: `${hPct}%` }}
                      className={`w-2.5 rounded-t-sm transition-all ${
                        isToday
                          ? 'bg-[#3525cd]'
                          : d.count > 0
                          ? 'bg-[#c3c0ff]'
                          : 'bg-[#edeef1]'
                      }`}
                    />
                  </div>
                  <span className="text-[9px] text-[#777587] uppercase">{d.short}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Фильтры и поиск */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-white border border-[#e1e8fd]">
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
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                typeFilter === key
                  ? 'bg-[#e2dfff] text-[#0f0069] font-semibold'
                  : 'text-[#464555] hover:bg-[#f2f3f6]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#777587] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по предмету или контакту..."
              className="h-9 pl-8 pr-3 rounded-lg bg-white border border-[#e1e8fd] text-xs text-[#191c1e] placeholder:text-[#777587] focus:outline-none focus:border-[#3525cd] w-56"
            />
          </div>

          {users.length > 1 && (
            <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-white border border-[#e1e8fd]">
              <button
                type="button"
                onClick={() => setUserFilter('all')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  userFilter === 'all' ? 'bg-[#e2dfff] text-[#0f0069] font-semibold' : 'text-[#464555]'
                }`}
              >
                Все
              </button>
              {users.map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUserFilter(u)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    userFilter === u ? 'bg-[#e2dfff] text-[#0f0069] font-semibold' : 'text-[#464555]'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Мобильный таймлайн */}
      <div className="md:hidden rounded-xl mw-card divide-y divide-[#e1e8fd]">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#777587]">Записей по выбранным фильтрам нет</div>
        ) : (
          filtered.map((op) => {
            const badge = OP_LABELS[op.type];
            return (
              <div key={op.id} className="p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                    {badge.label}
                  </span>
                  <span className="text-[11px] text-[#777587] tabular-nums">
                    {op.timestamp.replace('T', ' ').slice(5, 16)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#191c1e] truncate">{op.itemName}</span>
                  <span
                    className={`text-xs font-semibold tabular-nums shrink-0 ${
                      op.delta && op.delta > 0
                        ? 'text-[#3525cd]'
                        : op.delta && op.delta < 0
                        ? 'text-[#7e3000]'
                        : 'text-[#191c1e]'
                    }`}
                  >
                    {op.delta !== undefined
                      ? `${op.delta > 0 ? '+' : ''}${op.delta} ${op.unit ?? ''}`
                      : '1 шт'}
                  </span>
                </div>
                <div className="text-xs text-[#464555] flex items-center justify-between gap-2">
                  <span className="truncate">
                    {op.person
                      ? `Контакт: ${op.person}`
                      : op.fromLocation && op.toLocation
                      ? `${op.fromLocation} → ${op.toLocation}`
                      : op.toLocation || op.fromLocation || '—'}
                  </span>
                  <span className="text-[11px] text-[#777587] shrink-0">{op.user}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Десктопная таблица операций */}
      <div className="hidden md:block rounded-xl mw-card overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-[#f2f3f6] border-b border-[#e1e8fd] text-[10px] font-semibold uppercase tracking-wider text-[#464555]">
            <tr>
              <th className="py-2.5 px-3.5">Дата и время</th>
              <th className="py-2.5 px-3.5">Операция</th>
              <th className="py-2.5 px-3.5">Предмет</th>
              <th className="py-2.5 px-3.5">Количество</th>
              <th className="py-2.5 px-3.5">Откуда / Куда</th>
              <th className="py-2.5 px-3.5">Пользователь</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e1e8fd]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-[#777587]">
                  Записей по выбранным фильтрам нет
                </td>
              </tr>
            ) : (
              filtered.map((op) => {
                const badge = OP_LABELS[op.type];
                const initial = (op.user?.trim()?.[0] || 'U').toUpperCase();
                return (
                  <tr key={op.id} className="hover:bg-[#f8f9fc] transition-colors">
                    <td className="py-3 px-3.5 text-xs text-[#777587] whitespace-nowrap tabular-nums">
                      {op.timestamp.replace('T', ' ').slice(0, 16)}
                    </td>
                    <td className="py-3 px-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badge.cls}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 font-medium text-[#191c1e]">{op.itemName}</td>
                    <td
                      className={`py-3 px-3.5 font-semibold tabular-nums whitespace-nowrap ${
                        op.delta && op.delta > 0
                          ? 'text-[#3525cd]'
                          : op.delta && op.delta < 0
                          ? 'text-[#7e3000]'
                          : 'text-[#191c1e]'
                      }`}
                    >
                      {op.delta !== undefined
                        ? `${op.delta > 0 ? '+' : ''}${op.delta} ${op.unit ?? ''}`
                        : '1 шт'}
                    </td>
                    <td className="py-3 px-3.5 text-xs text-[#464555]">
                      {op.person
                        ? `Контакт: ${op.person}`
                        : op.fromLocation && op.toLocation
                        ? `${op.fromLocation} → ${op.toLocation}`
                        : op.toLocation || op.fromLocation || '—'}
                    </td>
                    <td className="py-3 px-3.5 text-xs text-[#464555]">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-[#3525cd] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                          {initial}
                        </span>
                        <span>{op.user}</span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <div className="px-3.5 py-2.5 bg-[#f8f9fc] border-t border-[#e1e8fd] text-xs text-[#777587] tabular-nums">
          Показано {filtered.length} из {operations.length} записей
        </div>
      </div>
    </div>
  );
}
