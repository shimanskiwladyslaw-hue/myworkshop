import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Box,
  HandHelping,
  Layers,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingCart,
} from 'lucide-react';
import { CATEGORY_TREE } from '../data/seed';
import { InventoryItem, LocationNode, OperationLog } from '../types/inventory';
import { isLoanOverdue } from '../utils/storage';

interface OverviewPageProps {
  items: InventoryItem[];
  locations: LocationNode[];
  operations: OperationLog[];
  syncStatus?: 'loading' | 'cloud' | 'local';
  onSelectCategory: (cat: string) => void;
  onGoToShopping: () => void;
  onGoToHistory: () => void;
  onOpenItem: (item: InventoryItem) => void;
  onReturnLoan: (itemId: string) => void;
  onAddToShopping?: (item: InventoryItem) => void;
  onOpenAdd?: () => void;
  onOpenScanner?: () => void;
}

export function OverviewPage({
  items,
  locations,
  operations,
  syncStatus = 'local',
  onSelectCategory,
  onGoToShopping,
  onGoToHistory,
  onOpenItem,
  onReturnLoan,
  onAddToShopping,
  onOpenAdd,
  onOpenScanner,
}: OverviewPageProps) {
  const loanedItems = items.filter((i) => Boolean(i.loan));
  const overdueCount = loanedItems.filter((i) => i.loan && isLoanOverdue(i.loan.dueDate)).length;
  const lowStockItems = items.filter((i) => i.qty < i.minStock);
  const totalUnits = items.reduce((a, b) => a + b.qty, 0);
  const rootSpaceNames = locations
    .filter((l) => l.parentId === null)
    .map((l) => l.name)
    .join(', ');

  const featuredDeficit = lowStockItems[0] ?? null;
  const secondaryDeficit = lowStockItems.slice(1, 4);

  const renderOpIcon = (type: OperationLog['type']) => {
    if (type === 'income' || type === 'return') {
      return (
        <span className="w-7 h-7 rounded-full bg-[#e9edff] text-[#3525cd] flex items-center justify-center shrink-0">
          <Plus className="w-3.5 h-3.5" />
        </span>
      );
    }
    if (type === 'expense' || type === 'loan') {
      return (
        <span className="w-7 h-7 rounded-full bg-[#ffdbcc] text-[#7e3000] flex items-center justify-center shrink-0">
          <Minus className="w-3.5 h-3.5" />
        </span>
      );
    }
    return (
      <span className="w-7 h-7 rounded-full bg-[#f1f3ff] text-[#464555] flex items-center justify-center shrink-0">
        <ArrowLeftRight className="w-3.5 h-3.5" />
      </span>
    );
  };

  const renderOpDeltaPill = (op: OperationLog) => {
    if (op.type === 'move') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#f1f3ff] text-[#464555] text-[11px] font-medium">
          Перемещение
        </span>
      );
    }
    if (op.type === 'expense') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#ffdbcc]/70 text-[#7e3000] text-[11px] font-semibold tabular-nums">
          {op.delta ? `${op.delta} ${op.unit ?? ''}` : 'Списание'}
        </span>
      );
    }
    if (op.type === 'loan') {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#fffbeb] text-[#b45309] text-[11px] font-semibold">
          Выдано
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#e9edff] text-[#3525cd] text-[11px] font-semibold tabular-nums">
        {op.delta ? `+${Math.abs(op.delta)} ${op.unit ?? ''}` : 'Возврат'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Заголовок */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#191c1e]">Обзор</h1>
          <p className="text-sm text-[#464555] mt-0.5">
            Всё, что происходит с твоим инвентарём и мастерской
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#e2dfff]/60 text-[#3525cd] text-xs font-medium">
            <span
              className={`w-2 h-2 rounded-full ${
                syncStatus === 'cloud' ? 'bg-[#10b981]' : 'bg-[#3525cd]'
              }`}
            />
            {syncStatus === 'cloud'
              ? 'Синхронизировано'
              : syncStatus === 'loading'
              ? 'Синхронизация...'
              : 'Локальная база'}
          </span>
          {onOpenScanner && (
            <button
              type="button"
              onClick={onOpenScanner}
              className="h-9 px-3 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] text-xs font-medium text-[#191c1e] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-[#3525cd]" />
              <span className="hidden sm:inline">Сканер QR</span>
            </button>
          )}
          {onOpenAdd && (
            <button
              type="button"
              onClick={onOpenAdd}
              className="h-9 px-3.5 rounded-lg bg-[#3525cd] hover:bg-[#1e00a9] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Добавить</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 KPI карточки */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl mw-card flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#464555]">Всего позиций</span>
            <span className="w-8 h-8 rounded-lg bg-[#e2dfff]/60 text-[#3525cd] flex items-center justify-center shrink-0">
              <Box className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#191c1e]">
                {items.length}
              </div>
              <div className="text-xs font-medium text-[#3525cd] mt-0.5 tabular-nums">
                {totalUnits} ед. всего
              </div>
            </div>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#f2f3f6] text-[#464555] tabular-nums">
              {items.length - lowStockItems.length} в норме
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e1e8fd] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#464555]">Мест хранения</span>
            <span className="w-8 h-8 rounded-lg bg-[#e9edff] text-[#3525cd] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#141b2b]">
              {locations.length}
            </div>
            <div className="text-xs text-[#464555] mt-0.5 truncate">
              {rootSpaceNames || 'Нет пространств'}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e1e8fd] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#464555]">На руках у других</span>
            <span className="w-8 h-8 rounded-lg bg-[#fffbeb] text-[#b45309] flex items-center justify-center shrink-0">
              <HandHelping className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#141b2b]">
              {loanedItems.length}
            </div>
            <div className={`text-xs mt-0.5 font-medium ${overdueCount > 0 ? 'text-[#ba1a1a]' : 'text-[#b45309]'}`}>
              {overdueCount > 0 ? `${overdueCount} возврат просрочен` : 'Все выдачи в срок'}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e1e8fd] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#464555]">Нужно пополнить</span>
            <span className="w-8 h-8 rounded-lg bg-[#ffdbcc] text-[#7e3000] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-semibold tracking-tight tabular-nums text-[#7e3000]">
              {lowStockItems.length}
            </div>
            <div className="text-xs text-[#7e3000] mt-0.5 flex items-center gap-1.5 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7e3000]" />
              <span>{lowStockItems.length > 0 ? 'Ниже минимума' : 'Запасы в норме'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Основная 12-колоночная сетка */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Левая колонка: Последние операции + Выдано */}
        <div className="lg:col-span-7 space-y-5">
          <div className="p-5 rounded-xl bg-white border border-[#e1e8fd] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight text-[#141b2b]">
                Последние операции
              </h2>
              <button
                type="button"
                onClick={onGoToHistory}
                className="text-xs font-medium text-[#3525cd] hover:text-[#4f46e5] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Все операции</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {operations.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#f8f9fc] text-xs text-[#464555] text-center">
                Операций пока нет
              </div>
            ) : (
              <>
                <div className="md:hidden divide-y divide-[#e1e8fd]">
                  {operations.slice(0, 5).map((op) => (
                    <div key={op.id} className="py-2.5 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderOpIcon(op.type)}
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#191c1e] truncate">{op.itemName}</div>
                          <div className="text-[11px] text-[#777587] truncate">
                            {op.person ? `Контакт: ${op.person}` : op.toLocation || op.fromLocation || '—'} ·{' '}
                            {op.timestamp.replace('T', ' ').slice(5, 16)}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0">{renderOpDeltaPill(op)}</div>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#f2f3f6] text-[10px] font-semibold uppercase tracking-wider text-[#464555]">
                        <th className="py-2 px-3 rounded-l-lg">Операция</th>
                        <th className="py-2 px-3">Место / Контакт</th>
                        <th className="py-2 px-3">Время</th>
                        <th className="py-2 px-3 rounded-r-lg text-right">Изменение</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e1e8fd]/70">
                      {operations.slice(0, 5).map((op) => (
                        <tr key={op.id} className="hover:bg-[#f8f9fc] transition-colors">
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {renderOpIcon(op.type)}
                              <span className="font-medium text-[#191c1e] truncate max-w-[200px]">
                                {op.itemName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs text-[#464555] truncate max-w-[170px]">
                            {op.person
                              ? `Контакт: ${op.person}`
                              : op.toLocation || op.fromLocation || '—'}
                          </td>
                          <td className="py-3 px-3 text-xs text-[#777587] whitespace-nowrap tabular-nums">
                            {op.timestamp.replace('T', ' ').slice(5, 16)}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            {renderOpDeltaPill(op)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* На руках у других */}
          <div className="p-5 rounded-xl bg-white border border-[#e1e8fd] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold tracking-tight text-[#141b2b]">
                  На руках у других
                </h2>
                {loanedItems.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#fffbeb] text-[#b45309] text-[11px] font-semibold tabular-nums">
                    {loanedItems.length}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onGoToHistory}
                className="text-xs font-medium text-[#3525cd] hover:text-[#4f46e5] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Журнал выдач</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {loanedItems.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#f1f3ff]/60 text-xs text-[#464555] text-center">
                Весь инструмент на своих местах
              </div>
            ) : (
              <div className="space-y-2">
                {loanedItems.map((item) => {
                  const overdue = item.loan ? isLoanOverdue(item.loan.dueDate) : false;
                  return (
                    <div
                      key={item.id}
                      onClick={() => onOpenItem(item)}
                      className="p-3 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd] hover:border-[#4f46e5] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#141b2b] truncate">{item.name}</div>
                        <div className="text-xs text-[#464555] mt-0.5">
                          У: <b>{item.loan?.borrower}</b> · до{' '}
                          <span className={overdue ? 'text-[#ba1a1a] font-semibold' : ''}>
                            {item.loan?.dueDate} {overdue ? '(просрочено)' : ''}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReturnLoan(item.id);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#3525cd] hover:bg-[#4f46e5] text-white text-xs font-medium shrink-0 transition-colors cursor-pointer"
                      >
                        Вернуть
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Правая колонка: Требуется внимание */}
        <div className="lg:col-span-5 p-5 rounded-xl bg-white border border-[#e1e8fd] space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold tracking-tight text-[#141b2b]">
              Требуется внимание
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-[#ffdbcc] text-[#7e3000] text-xs font-semibold tabular-nums">
              {lowStockItems.length}
            </span>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#ecfdf5] text-xs font-medium text-[#047857] text-center">
              Все запасы выше минимального порога
            </div>
          ) : (
            <div className="space-y-2.5">
              {featuredDeficit && (
                <div
                  onClick={() => onOpenItem(featuredDeficit)}
                  className="p-4 rounded-xl bg-[#fff3ed] border border-[#ffdbcc] space-y-3 cursor-pointer hover:border-[#a44100]/40 transition-colors"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-[#7e3000] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#141b2b] leading-snug">
                        {featuredDeficit.name}
                      </div>
                      <div className="text-xs text-[#7e3000] mt-0.5 tabular-nums">
                        Осталось {featuredDeficit.qty} {featuredDeficit.unit} при минимуме{' '}
                        {featuredDeficit.minStock}. Нужно пополнить запас.
                      </div>
                    </div>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-[#ffdbcc] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#7e3000]"
                      style={{
                        width: `${Math.max(
                          8,
                          Math.min(100, Math.round((featuredDeficit.qty / Math.max(1, featuredDeficit.minStock)) * 100))
                        )}%`,
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onAddToShopping) {
                        onAddToShopping(featuredDeficit);
                      } else {
                        onGoToShopping();
                      }
                    }}
                    className="w-full h-9 rounded-lg bg-[#3525cd] hover:bg-[#4f46e5] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>В список покупок</span>
                  </button>
                </div>
              )}

              {secondaryDeficit.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onOpenItem(item)}
                  className="p-3 rounded-xl bg-[#f1f3ff]/70 hover:bg-[#e9edff] border border-transparent hover:border-[#e1e8fd] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#141b2b] truncate">{item.name}</div>
                    <div className="text-xs text-[#464555] tabular-nums mt-0.5">
                      Осталось {item.qty} {item.unit} · мин. {item.minStock}
                    </div>
                  </div>
                  <button
                    type="button"
                    title="Добавить в список покупок"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onAddToShopping) {
                        onAddToShopping(item);
                      } else {
                        onGoToShopping();
                      }
                    }}
                    className="w-8 h-8 rounded-lg bg-white border border-[#e1e8fd] hover:border-[#3525cd] text-[#141b2b] hover:text-[#3525cd] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={onGoToShopping}
                className="w-full pt-1 text-xs font-medium text-[#3525cd] hover:text-[#4f46e5] inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Открыть весь список покупок</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Быстрые категории */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#777587] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>Категории каталога</span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {CATEGORY_TREE.map((cat) => {
            const count = items.filter((i) => i.category === cat.name).length;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className="p-3.5 rounded-xl bg-white border border-[#e1e8fd] hover:border-[#3525cd] hover:bg-[#f1f3ff]/50 text-left transition-all cursor-pointer group flex items-center gap-3"
              >
                <span className="w-9 h-9 rounded-lg bg-[#f1f3ff] group-hover:bg-[#e2dfff] flex items-center justify-center text-lg shrink-0 transition-colors">
                  {cat.icon}
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-[#141b2b] group-hover:text-[#3525cd] truncate">
                    {cat.name}
                  </div>
                  <div className="text-xs text-[#777587] tabular-nums mt-0.5">{count} поз.</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
