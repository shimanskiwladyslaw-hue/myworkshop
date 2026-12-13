import { AlertTriangle, ArrowRight, Box, HandHelping, MapPin, PackagePlus } from 'lucide-react';
import { CATEGORY_TREE } from '../data/seed';
import { InventoryItem, LocationNode, OperationLog } from '../types/inventory';
import { formatLocationPath, isLoanOverdue } from '../utils/storage';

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
}: OverviewPageProps) {
  const loanedItems = items.filter((i) => Boolean(i.loan));
  const overdueCount = loanedItems.filter((i) => i.loan && isLoanOverdue(i.loan.dueDate)).length;
  const lowStockItems = items.filter((i) => i.qty < i.minStock);
  const rootSpaceNames = locations
    .filter((l) => l.parentId === null)
    .map((l) => l.name)
    .join(', ');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#141b2b]">Обзор мастерской</h1>
          <p className="text-sm text-[#464555] mt-0.5">
            Быстрая навигация по категориям, контроль остатков и вещей на руках у других
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e9edff] text-[#3525cd] text-xs font-medium">
          <span className={`w-1.5 h-1.5 rounded-full ${syncStatus === 'cloud' ? 'bg-[#10b981]' : 'bg-[#4f46e5]'}`} />
          {syncStatus === 'cloud'
            ? 'Синхронизировано с Supabase'
            : syncStatus === 'loading'
            ? 'Синхронизация...'
            : 'Локальная база'}
        </span>
      </div>

      {/* Быстрые категории в стиле 7745.by */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280] mb-2.5">
          Быстрый переход в каталог
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {CATEGORY_TREE.map((cat) => {
            const count = items.filter((i) => i.category === cat.name).length;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className="p-3.5 rounded-xl bg-white border border-[#e5e7eb] hover:border-[#4f46e5] hover:shadow-sm text-left transition-all cursor-pointer group"
              >
                <div className="text-xl mb-1.5">{cat.icon}</div>
                <div className="text-xs sm:text-sm font-semibold text-[#141b2b] group-hover:text-[#4f46e5] line-clamp-1">
                  {cat.name}
                </div>
                <div className="text-xs text-[#6b7280] tabular-nums mt-0.5">{count} поз.</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 KPI карточки */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white border border-[#e5e7eb]">
          <div className="flex items-center justify-between text-xs text-[#6b7280]">
            <span>Всего позиций</span>
            <Box className="w-4 h-4 text-[#4f46e5]" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2">{items.length}</div>
          <div className="text-xs text-[#4f46e5] mt-1">
            {items.reduce((a, b) => a + b.qty, 0)} ед. всего
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e5e7eb]">
          <div className="flex items-center justify-between text-xs text-[#6b7280]">
            <span>Мест хранения</span>
            <MapPin className="w-4 h-4 text-[#4f46e5]" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2">{locations.length}</div>
          <div className="text-xs text-[#6b7280] mt-1 truncate">{rootSpaceNames || 'Нет пространств'}</div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e5e7eb]">
          <div className="flex items-center justify-between text-xs text-[#6b7280]">
            <span>На руках у других</span>
            <HandHelping className="w-4 h-4 text-[#f59e0b]" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-[#b45309]">
            {loanedItems.length}
          </div>
          <div className="text-xs text-[#b45309] mt-1">
            {overdueCount > 0 ? `${overdueCount} возврат просрочен` : 'Все в срок'}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e5e7eb]">
          <div className="flex items-center justify-between text-xs text-[#6b7280]">
            <span>Нужно докупить</span>
            <AlertTriangle className="w-4 h-4 text-[#f43f5e]" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-[#be123c]">
            {lowStockItems.length}
          </div>
          <div className="text-xs text-[#be123c] mt-1">Ниже минимума</div>
        </div>
      </div>

      {/* На руках у других + Дефицит */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-white border border-[#e5e7eb] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#141b2b]">На руках у других (ГдеЛежит)</h2>
            <button
              type="button"
              onClick={onGoToHistory}
              className="text-xs font-medium text-[#4f46e5] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Все выдачи</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {loanedItems.length === 0 ? (
            <div className="p-4 rounded-lg bg-[#f9f9ff] text-xs text-[#6b7280] text-center">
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
                    className="p-3 rounded-lg bg-[#f9f9ff] border border-[#e5e7eb] hover:border-[#4f46e5] flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#141b2b] truncate">{item.name}</div>
                      <div className="text-xs text-[#464555] mt-0.5">
                        У: <b>{item.loan?.borrower}</b> · до{' '}
                        <span className={overdue ? 'text-[#be123c] font-semibold' : ''}>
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
                      className="px-3 py-1.5 rounded-lg bg-[#4f46e5] hover:bg-[#3525cd] text-white text-xs font-medium shrink-0 cursor-pointer"
                    >
                      Вернуть
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#e5e7eb] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#141b2b]">Требуется пополнение</h2>
            <button
              type="button"
              onClick={onGoToShopping}
              className="text-xs font-medium text-[#4f46e5] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Список покупок</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {lowStockItems.length === 0 ? (
            <div className="p-4 rounded-lg bg-[#ecfdf5] text-xs text-[#047857] text-center">
              Все запасы в норме
            </div>
          ) : (
            <div className="space-y-2">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onOpenItem(item)}
                  className="p-3 rounded-lg bg-[#fff1f2]/60 border border-[#fecdd3] flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#141b2b] truncate">{item.name}</div>
                    <div className="text-xs text-[#6b7280] truncate">
                      {formatLocationPath(item.locationId, locations)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold text-[#be123c] tabular-nums">
                      {item.qty} / мин. {item.minStock} {item.unit}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Последние операции */}
      <div className="p-4 rounded-xl bg-white border border-[#e5e7eb] space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#141b2b]">Последние операции</h2>
          <button
            type="button"
            onClick={onGoToHistory}
            className="text-xs font-medium text-[#4f46e5] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Вся история</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="divide-y divide-[#e5e7eb]">
          {operations.slice(0, 4).map((op) => (
            <div key={op.id} className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <PackagePlus className="w-4 h-4 text-[#4f46e5] shrink-0" />
                <div className="truncate">
                  <span className="font-medium text-[#141b2b]">{op.itemName}</span>
                  <span className="text-[#6b7280] ml-2">
                    {op.person ? `→ ${op.person}` : op.toLocation || op.fromLocation}
                  </span>
                </div>
              </div>
              <div className="text-xs text-[#6b7280] shrink-0 tabular-nums">
                {op.delta ? `${op.delta > 0 ? '+' : ''}${op.delta} ${op.unit ?? ''}` : op.type}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
