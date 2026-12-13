import { useMemo, useState } from 'react';
import {
  Filter,
  LayoutGrid,
  List,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CATEGORY_TREE } from '../data/seed';
import { InventoryItem, LocationNode } from '../types/inventory';
import { formatLocationPath, getRootSpace, isLoanOverdue } from '../utils/storage';

interface CatalogPageProps {
  items: InventoryItem[];
  locations: LocationNode[];
  search: string;
  selectedCategory: string;
  selectedSubcategory: string;
  onSelectCategory: (cat: string, sub?: string) => void;
  onAdjustQty: (id: string, delta: number) => void;
  onOpenItem: (item: InventoryItem) => void;
  onAddToShopping: (item: InventoryItem) => void;
}

type StatusFilter = 'all' | 'ok' | 'low' | 'loaned';
type SortMode = 'name' | 'qty_asc' | 'low_first';

export function CatalogPage({
  items,
  locations,
  search,
  selectedCategory,
  selectedSubcategory,
  onSelectCategory,
  onAdjustQty,
  onOpenItem,
  onAddToShopping,
}: CatalogPageProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [spaceFilter, setSpaceFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('name');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allBrands = useMemo(() => Array.from(new Set(items.map((i) => i.brand))).sort(), [items]);
  const allTags = useMemo(() => Array.from(new Set(items.flatMap((i) => i.tags))).sort(), [items]);
  const rootSpaces = useMemo(
    () => Array.from(new Set(locations.filter((l) => l.parentId === null).map((l) => l.name))),
    [locations]
  );
  const activeCatGroup = CATEGORY_TREE.find((c) => c.name === selectedCategory);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (selectedCategory && item.category !== selectedCategory) return false;
      if (selectedSubcategory && item.subcategory !== selectedSubcategory) return false;
      if (spaceFilter && getRootSpace(item.locationId, locations) !== spaceFilter) return false;
      if (statusFilter === 'ok' && (item.qty < item.minStock || item.loan)) return false;
      if (statusFilter === 'low' && item.qty >= item.minStock) return false;
      if (statusFilter === 'loaned' && !item.loan) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(item.brand)) return false;
      if (selectedTag && !item.tags.includes(selectedTag)) return false;
      if (q) {
        const hay = `${item.name} ${item.sku} ${item.brand} ${item.category} ${item.subcategory} ${item.tags.join(
          ' '
        )} ${formatLocationPath(item.locationId, locations)} ${item.loan?.borrower ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'qty_asc') return a.qty - b.qty;
      if (sortMode === 'low_first') {
        const aLow = a.qty < a.minStock ? 0 : 1;
        const bLow = b.qty < b.minStock ? 0 : 1;
        return aLow - bLow || a.name.localeCompare(b.name, 'ru');
      }
      return a.name.localeCompare(b.name, 'ru');
    });
  }, [
    items,
    locations,
    search,
    selectedCategory,
    selectedSubcategory,
    spaceFilter,
    statusFilter,
    selectedBrands,
    selectedTag,
    sortMode,
  ]);

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) => (prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]));
  };

  const resetAll = () => {
    onSelectCategory('');
    setSpaceFilter('');
    setStatusFilter('all');
    setSelectedBrands([]);
    setSelectedTag('');
  };

  const renderStockPill = (item: InventoryItem) => {
    if (item.loan) {
      const overdue = isLoanOverdue(item.loan.dueDate);
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
            overdue ? 'bg-[#ffdad6] text-[#93000a]' : 'bg-[#fffbeb] text-[#b45309]'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${overdue ? 'bg-[#ba1a1a]' : 'bg-[#f59e0b]'}`} />
          Одолжено: {item.loan.borrower}
        </span>
      );
    }
    if (item.qty < item.minStock) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ffdbcc] text-[#7e3000] tabular-nums whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#7e3000]" />
          {item.qty} {item.unit}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#e9edff] text-[#3525cd] tabular-nums whitespace-nowrap">
        {item.qty} {item.unit}
      </span>
    );
  };

  const activeFiltersCount =
    (spaceFilter ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0) +
    selectedBrands.length +
    (selectedTag ? 1 : 0);

  const filterSidebar = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777587] flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5" /> Фильтры
        </span>
        {(activeFiltersCount > 0 || selectedCategory) && (
          <button
            type="button"
            onClick={resetAll}
            className="text-xs font-medium text-[#3525cd] hover:underline cursor-pointer"
          >
            Сбросить
          </button>
        )}
      </div>

      {/* Пространство */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-[#141b2b]">Пространство</div>
        {['', ...rootSpaces].map((sp) => (
          <label key={sp || 'all'} className="flex items-center gap-2 text-xs text-[#464555] cursor-pointer py-0.5">
            <input
              type="radio"
              name="space"
              checked={spaceFilter === sp}
              onChange={() => setSpaceFilter(sp)}
              className="accent-[#3525cd]"
            />
            <span>{sp || 'Все пространства'}</span>
          </label>
        ))}
      </div>

      {/* Статус */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-[#141b2b]">Статус</div>
        {(
          [
            ['all', 'Любой'],
            ['ok', 'В наличии'],
            ['low', 'Ниже минимума'],
            ['loaned', 'На руках у других'],
          ] as const
        ).map(([val, label]) => (
          <label key={val} className="flex items-center gap-2 text-xs text-[#464555] cursor-pointer py-0.5">
            <input
              type="radio"
              name="status"
              checked={statusFilter === val}
              onChange={() => setStatusFilter(val)}
              className="accent-[#3525cd]"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      {/* Бренд */}
      {allBrands.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#141b2b]">Бренд</div>
          <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
            {allBrands.map((brand) => (
              <label key={brand} className="flex items-center gap-2 text-xs text-[#464555] cursor-pointer py-0.5">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(brand)}
                  onChange={() => toggleBrand(brand)}
                  className="accent-[#3525cd] rounded"
                />
                <span className="truncate">{brand}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Теги */}
      {allTags.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#141b2b]">Теги</div>
          <div className="flex flex-wrap gap-1.5">
            {allTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? '' : tag)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#3525cd] text-white'
                      : 'bg-[#f1f3ff] text-[#464555] hover:bg-[#e2dfff] hover:text-[#0f0069]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Заголовок и переключение вида */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#777587] mb-1">
            <button
              type="button"
              onClick={() => onSelectCategory('')}
              className="hover:text-[#3525cd] cursor-pointer"
            >
              Инвентарь
            </button>
            {selectedCategory && (
              <>
                <span>/</span>
                <button
                  type="button"
                  onClick={() => onSelectCategory(selectedCategory)}
                  className="hover:text-[#3525cd] cursor-pointer"
                >
                  {selectedCategory}
                </button>
              </>
            )}
            {selectedSubcategory && (
              <>
                <span>/</span>
                <span className="text-[#141b2b] font-medium">{selectedSubcategory}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-[#141b2b]">
              {selectedSubcategory || selectedCategory || 'Инвентарь'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#e9edff] text-[#3525cd] text-xs font-semibold tabular-nums">
              {filtered.length} позиций
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#464555] mt-0.5">
            Полный каталог инструментов, крепежа, расходников и запчастей по всем зонам хранения
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-9 px-3 rounded-lg border border-[#e1e8fd] bg-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#3525cd]" />
            <span>Фильтры{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}</span>
          </button>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="h-9 px-2.5 rounded-lg border border-[#e1e8fd] bg-white text-xs text-[#141b2b] focus:outline-none focus:border-[#4f46e5]"
          >
            <option value="name">По названию</option>
            <option value="low_first">Сначала дефицит</option>
            <option value="qty_asc">По остатку (возр.)</option>
          </select>

          <div className="inline-flex rounded-lg border border-[#e1e8fd] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-[#3525cd] text-white' : 'text-[#585f6c] hover:text-[#141b2b]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Таблица</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#3525cd] text-white' : 'text-[#585f6c] hover:text-[#141b2b]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Плитка</span>
            </button>
          </div>
        </div>
      </div>

      {/* Панель быстрых категорий (Stitch pill tabs) */}
      <div className="p-3.5 rounded-xl bg-white border border-[#e1e8fd] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelectCategory('')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                !selectedCategory
                  ? 'bg-[#3525cd] text-white'
                  : 'bg-[#f1f3ff] text-[#464555] hover:bg-[#e2dfff] hover:text-[#0f0069]'
              }`}
            >
              Все ({items.length})
            </button>
            {CATEGORY_TREE.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => onSelectCategory(cat.name)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#3525cd] text-white'
                      : 'bg-[#f1f3ff] text-[#464555] hover:bg-[#e2dfff] hover:text-[#0f0069]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-[#777587] tabular-nums">
            Показано: <b className="text-[#141b2b]">{filtered.length}</b> из {items.length}
          </span>
        </div>

        {activeCatGroup && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#e1e8fd]">
            <button
              type="button"
              onClick={() => onSelectCategory(activeCatGroup.name)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                !selectedSubcategory
                  ? 'bg-[#e2dfff] text-[#0f0069] font-semibold'
                  : 'bg-[#f9f9ff] text-[#464555] hover:bg-[#f1f3ff]'
              }`}
            >
              Все в разделе
            </button>
            {activeCatGroup.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => onSelectCategory(activeCatGroup.name, sub)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                  selectedSubcategory === sub
                    ? 'bg-[#e2dfff] text-[#0f0069] font-semibold'
                    : 'bg-[#f9f9ff] text-[#464555] hover:bg-[#f1f3ff]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Левая колонка фасетных фильтров */}
        <aside className="hidden lg:block lg:col-span-3 p-4 rounded-xl bg-white border border-[#e1e8fd] sticky top-20">
          {filterSidebar}
        </aside>

        {/* Выдача */}
        <div className="lg:col-span-9 min-w-0">
          {filtered.length === 0 ? (
            <div className="p-10 rounded-xl bg-white border border-[#e1e8fd] text-center space-y-2">
              <div className="text-sm font-medium text-[#141b2b]">Позиции не найдены</div>
              <p className="text-xs text-[#777587]">
                Попробуйте изменить поисковый запрос или сбросить фильтры.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-2 h-8 px-3.5 rounded-lg bg-[#3525cd] hover:bg-[#4f46e5] text-white text-xs font-medium cursor-pointer"
              >
                Сбросить фильтры
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((item) => {
                const isLow = item.qty < item.minStock;
                return (
                  <div
                    key={item.id}
                    onClick={() => onOpenItem(item)}
                    className="p-4 rounded-xl mw-card hover:border-[#3525cd] hover:bg-[#f8f9fc]/40 transition-all cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <img
                          src={item.photos[0]}
                          alt={item.name}
                          className="w-14 h-14 rounded-lg object-cover border border-[#e1e8fd] bg-[#f2f3f6]"
                        />
                        {renderStockPill(item)}
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-[#191c1e] leading-snug line-clamp-2">
                          {item.name}
                        </h3>
                        <div className="text-[11px] font-mono text-[#777587] mt-0.5">
                          {item.sku} · {item.brand}
                        </div>
                      </div>

                      <div className="flex items-start gap-1.5 text-xs text-[#464555] bg-[#f2f3f6] px-2.5 py-1.5 rounded-lg">
                        <MapPin className="w-3.5 h-3.5 text-[#3525cd] shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{formatLocationPath(item.locationId, locations)}</span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#e1e8fd] flex items-center justify-between gap-2">
                      {isLow ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToShopping(item);
                          }}
                          className="h-8 px-2.5 rounded-lg bg-[#ffdbcc] text-[#7e3000] hover:bg-[#ffb695]/60 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>В список покупок</span>
                        </button>
                      ) : (
                        <div className="text-xs text-[#777587] tabular-nums">
                          Мин. запас: <b className="text-[#191c1e]">{item.minStock} {item.unit}</b>
                        </div>
                      )}

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAdjustQty(item.id, -1);
                          }}
                          className="w-7 h-7 rounded-md border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAdjustQty(item.id, 1);
                          }}
                          className="w-7 h-7 rounded-md border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {selectedIds.length > 0 && (
                <div className="p-2.5 rounded-xl bg-[#e2dfff]/70 border border-[#c3c0ff] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0f0069] tabular-nums">
                    Выбрано позиций: {selectedIds.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        for (const id of selectedIds) {
                          const it = items.find((x) => x.id === id);
                          if (it) onAddToShopping(it);
                        }
                        setSelectedIds([]);
                      }}
                      className="h-7 px-2.5 rounded-md bg-[#3525cd] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" /> В закупки
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="h-7 px-2.5 rounded-md bg-white border border-[#e1e8fd] text-xs text-[#464555] cursor-pointer"
                    >
                      Снять
                    </button>
                  </div>
                </div>
              )}

              {/* Мобильный список карточек (вместо узкой таблицы) */}
              <div className="md:hidden space-y-2.5">
                {filtered.map((item) => {
                  const isLow = item.qty < item.minStock;
                  return (
                    <div
                      key={item.id}
                      onClick={() => onOpenItem(item)}
                      className="p-3.5 rounded-xl mw-card space-y-2.5 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={item.photos[0]}
                            alt={item.name}
                            className="w-11 h-11 rounded-lg object-cover border border-[#e1e8fd] bg-[#f2f3f6] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#191c1e] truncate">{item.name}</div>
                            <div className="text-[11px] font-mono text-[#777587]">{item.sku}</div>
                          </div>
                        </div>
                        {renderStockPill(item)}
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e1e8fd]">
                        <div className="flex items-center gap-1 text-xs text-[#464555] truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#3525cd] shrink-0" />
                          <span className="truncate">{formatLocationPath(item.locationId, locations)}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {isLow && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAddToShopping(item);
                              }}
                              className="w-7 h-7 rounded-md bg-[#ffdbcc] text-[#7e3000] flex items-center justify-center cursor-pointer"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAdjustQty(item.id, -1);
                            }}
                            className="w-7 h-7 rounded-md border border-[#e1e8fd] bg-white flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAdjustQty(item.id, 1);
                            }}
                            className="w-7 h-7 rounded-md border border-[#e1e8fd] bg-white flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Десктопная таблица */}
              <div className="hidden md:block rounded-xl mw-card overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#f2f3f6] border-b border-[#e1e8fd] text-[10px] font-semibold uppercase tracking-wider text-[#464555]">
                    <tr>
                      <th className="py-2.5 pl-3 pr-1 w-8">
                        <input
                          type="checkbox"
                          checked={filtered.length > 0 && selectedIds.length === filtered.length}
                          onChange={() =>
                            setSelectedIds(
                              selectedIds.length === filtered.length ? [] : filtered.map((i) => i.id)
                            )
                          }
                          className="w-3.5 h-3.5 accent-[#3525cd] rounded cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3">Название и артикул</th>
                      <th className="py-2.5 px-3">Категория</th>
                      <th className="py-2.5 px-3">Место хранения</th>
                      <th className="py-2.5 px-3">Остаток</th>
                      <th className="py-2.5 px-3">Мин. запас</th>
                      <th className="py-2.5 px-3 text-right">Действия</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e1e8fd]">
                    {filtered.map((item) => {
                      const isLow = item.qty < item.minStock;
                      const isChecked = selectedIds.includes(item.id);
                      return (
                        <tr
                          key={item.id}
                          onClick={() => onOpenItem(item)}
                          className={`transition-colors cursor-pointer ${
                            isChecked ? 'bg-[#e2dfff]/35' : 'hover:bg-[#f8f9fc]'
                          }`}
                        >
                          <td className="py-2.5 pl-3 pr-1" onClick={(e) => toggleSelect(item.id, e)}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="w-3.5 h-3.5 accent-[#3525cd] rounded cursor-pointer"
                            />
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={item.photos[0]}
                                alt={item.name}
                                className="w-9 h-9 rounded-lg object-cover border border-[#e1e8fd] bg-[#f2f3f6] shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-medium text-[#191c1e] truncate max-w-[220px]">
                                  {item.name}
                                </div>
                                <div className="text-[11px] font-mono text-[#777587]">{item.sku}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#f2f3f6] text-[#464555] text-[11px] font-medium">
                              {item.category}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-[#464555] max-w-[200px]">
                            <div className="flex items-center gap-1.5 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#3525cd] shrink-0" />
                              <span className="truncate">{formatLocationPath(item.locationId, locations)}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">{renderStockPill(item)}</td>
                          <td className="py-2.5 px-3 text-xs text-[#777587] tabular-nums">
                            {item.minStock} {item.unit}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex justify-end items-center gap-1">
                              {isLow && (
                                <button
                                  type="button"
                                  title="В список покупок"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onAddToShopping(item);
                                  }}
                                  className="w-7 h-7 rounded-md bg-[#ffdbcc] text-[#7e3000] hover:bg-[#ffb695]/70 flex items-center justify-center cursor-pointer"
                                >
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAdjustQty(item.id, -1);
                                }}
                                className="w-7 h-7 rounded-md border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] flex items-center justify-center cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onAdjustQty(item.id, 1);
                                }}
                                className="w-7 h-7 rounded-md border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] flex items-center justify-center cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Мобильный Drawer фильтров */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-start lg:hidden">
          <div className="w-72 bg-white h-full p-4 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#e1e8fd] pb-2">
              <span className="font-semibold text-sm text-[#141b2b]">Фильтры</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-[#464555]" />
              </button>
            </div>
            {filterSidebar}
          </div>
        </div>
      )}
    </div>
  );
}
