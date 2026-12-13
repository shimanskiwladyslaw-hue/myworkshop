import { useMemo, useState } from 'react';
import { Filter, LayoutGrid, List, MapPin, Minus, Plus, ShoppingCart, SlidersHorizontal, X } from 'lucide-react';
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
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [spaceFilter, setSpaceFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('name');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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
        const hay = `${item.name} ${item.sku} ${item.brand} ${item.category} ${item.subcategory} ${item.tags.join(' ')} ${formatLocationPath(
          item.locationId,
          locations
        )} ${item.loan?.borrower ?? ''}`.toLowerCase();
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
  }, [items, locations, search, selectedCategory, selectedSubcategory, spaceFilter, statusFilter, selectedBrands, selectedTag, sortMode]);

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

  const renderStatusBadge = (item: InventoryItem) => {
    if (item.loan) {
      const overdue = isLoanOverdue(item.loan.dueDate);
      return (
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
            overdue ? 'bg-[#fff1f2] text-[#be123c]' : 'bg-[#fffbeb] text-[#b45309]'
          }`}
        >
          Одолжено: {item.loan.borrower}
        </span>
      );
    }
    if (item.qty < item.minStock) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#fff1f2] text-[#be123c]">
          {item.qty} {item.unit} · Мало
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#ecfdf5] text-[#047857]">
        {item.qty} {item.unit} · В наличии
      </span>
    );
  };

  const filterSidebar = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6b7280] flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5" /> Фильтры
        </span>
        <button type="button" onClick={resetAll} className="text-xs font-medium text-[#4f46e5] hover:underline cursor-pointer">
          Сбросить
        </button>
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
              className="accent-[#4f46e5]"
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
            ['all', 'Все'],
            ['ok', 'В наличии'],
            ['low', 'Мало / Купить'],
            ['loaned', 'Одолжено (на руках)'],
          ] as const
        ).map(([val, label]) => (
          <label key={val} className="flex items-center gap-2 text-xs text-[#464555] cursor-pointer py-0.5">
            <input
              type="radio"
              name="status"
              checked={statusFilter === val}
              onChange={() => setStatusFilter(val)}
              className="accent-[#4f46e5]"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      {/* Бренд */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold text-[#141b2b]">Бренд</div>
        <div className="space-y-1 max-h-36 overflow-y-auto">
          {allBrands.map((brand) => (
            <label key={brand} className="flex items-center gap-2 text-xs text-[#464555] cursor-pointer py-0.5">
              <input
                type="checkbox"
                checked={selectedBrands.includes(brand)}
                onChange={() => toggleBrand(brand)}
                className="accent-[#4f46e5] rounded"
              />
              <span>{brand}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Теги ГдеЛежит */}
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
                className={`px-2 py-0.5 rounded-full text-[11px] border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4f46e5] text-white border-[#4f46e5]'
                    : 'bg-[#f9f9ff] text-[#464555] border-[#e5e7eb] hover:border-[#4f46e5]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Хлебные крошки и заголовок */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-[#6b7280] mb-1">
            <button type="button" onClick={() => onSelectCategory('')} className="hover:text-[#4f46e5] cursor-pointer">
              Каталог
            </button>
            {selectedCategory && (
              <>
                <span>/</span>
                <button
                  type="button"
                  onClick={() => onSelectCategory(selectedCategory)}
                  className="hover:text-[#4f46e5] cursor-pointer"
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
              {selectedSubcategory || selectedCategory || 'Весь инвентарь'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#e9edff] text-[#3525cd] text-xs font-semibold tabular-nums">
              {filtered.length} поз.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-9 px-3 rounded-lg border border-[#e5e7eb] bg-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Фильтры</span>
          </button>

          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="h-9 px-2.5 rounded-lg border border-[#e5e7eb] bg-white text-xs text-[#141b2b] focus:outline-none focus:border-[#4f46e5]"
          >
            <option value="name">По названию</option>
            <option value="low_first">Сначала дефицит</option>
            <option value="qty_asc">По остатку (возр.)</option>
          </select>

          <div className="inline-flex rounded-lg border border-[#e5e7eb] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#4f46e5] text-white' : 'text-[#6b7280] hover:text-[#141b2b]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Плитка</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`h-8 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'table' ? 'bg-[#4f46e5] text-white' : 'text-[#6b7280] hover:text-[#141b2b]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Таблица</span>
            </button>
          </div>
        </div>
      </div>

      {/* Подкатегории выбранного раздела (как на 7745.by) */}
      {activeCatGroup && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSelectCategory(activeCatGroup.name)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              !selectedSubcategory
                ? 'bg-[#4f46e5] text-white border-[#4f46e5]'
                : 'bg-white text-[#464555] border-[#e5e7eb] hover:border-[#4f46e5]'
            }`}
          >
            Все в разделе
          </button>
          {activeCatGroup.subcategories.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => onSelectCategory(activeCatGroup.name, sub)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                selectedSubcategory === sub
                  ? 'bg-[#4f46e5] text-white border-[#4f46e5]'
                  : 'bg-white text-[#464555] border-[#e5e7eb] hover:border-[#4f46e5]'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Левая колонка фасетных фильтров */}
        <aside className="hidden lg:block lg:col-span-3 p-4 rounded-xl bg-white border border-[#e5e7eb] sticky top-20">
          {filterSidebar}
        </aside>

        {/* Выдача */}
        <div className="lg:col-span-9 min-w-0">
          {filtered.length === 0 ? (
            <div className="p-10 rounded-xl bg-white border border-[#e5e7eb] text-center space-y-2">
              <div className="text-sm font-medium text-[#141b2b]">Позиции не найдены</div>
              <p className="text-xs text-[#6b7280]">Попробуйте изменить поисковый запрос или сбросить фильтры.</p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-2 h-8 px-3 rounded-lg bg-[#4f46e5] text-white text-xs font-medium cursor-pointer"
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
                    className="p-4 rounded-xl bg-white border border-[#e5e7eb] hover:border-[#4f46e5] hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <img
                          src={item.photos[0]}
                          alt={item.name}
                          className="w-16 h-14 rounded-lg object-cover border border-[#e5e7eb] bg-[#f9f9ff]"
                        />
                        {renderStatusBadge(item)}
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-[#141b2b] leading-snug line-clamp-2">{item.name}</h3>
                        <div className="text-[11px] font-mono text-[#6b7280] mt-0.5">
                          {item.sku} · {item.brand}
                        </div>
                      </div>

                      <div className="flex items-start gap-1.5 text-xs text-[#464555] bg-[#f9f9ff] px-2.5 py-1.5 rounded-lg border border-[#e5e7eb]">
                        <MapPin className="w-3.5 h-3.5 text-[#4f46e5] shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{formatLocationPath(item.locationId, locations)}</span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#e5e7eb] flex items-center justify-between gap-2">
                      {isLow ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToShopping(item);
                          }}
                          className="h-8 px-2.5 rounded-lg bg-[#fff1f2] text-[#be123c] hover:bg-[#ffe4e6] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>В список покупок</span>
                        </button>
                      ) : (
                        <div className="text-sm font-semibold tabular-nums text-[#141b2b]">
                          {item.qty} <span className="text-xs font-normal text-[#6b7280]">{item.unit}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAdjustQty(item.id, -1);
                          }}
                          className="w-7 h-7 rounded-md border border-[#e5e7eb] hover:bg-[#f3f4f6] flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAdjustQty(item.id, 1);
                          }}
                          className="w-7 h-7 rounded-md border border-[#e5e7eb] hover:bg-[#f3f4f6] flex items-center justify-center cursor-pointer"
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
            <div className="rounded-xl bg-white border border-[#e5e7eb] overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#f3f4f6] border-b border-[#e5e7eb] text-[11px] uppercase tracking-wider text-[#6b7280]">
                  <tr>
                    <th className="py-2.5 px-3">Название и артикул</th>
                    <th className="py-2.5 px-3">Место хранения</th>
                    <th className="py-2.5 px-3">Статус</th>
                    <th className="py-2.5 px-3">Остаток</th>
                    <th className="py-2.5 px-3 text-right">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e7eb]">
                  {filtered.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => onOpenItem(item)}
                      className="hover:bg-[#f9fafb] cursor-pointer"
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={item.photos[0]}
                            alt={item.name}
                            className="w-9 h-9 rounded-md object-cover border border-[#e5e7eb] shrink-0"
                          />
                          <div>
                            <div className="font-medium text-[#141b2b]">{item.name}</div>
                            <div className="text-[11px] font-mono text-[#6b7280]">{item.sku}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#464555]">
                        {formatLocationPath(item.locationId, locations)}
                      </td>
                      <td className="py-2.5 px-3">{renderStatusBadge(item)}</td>
                      <td className="py-2.5 px-3 font-semibold tabular-nums">
                        {item.qty} {item.unit}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAdjustQty(item.id, -1);
                            }}
                            className="w-7 h-7 rounded border border-[#e5e7eb] hover:bg-[#f3f4f6] flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAdjustQty(item.id, 1);
                            }}
                            className="w-7 h-7 rounded border border-[#e5e7eb] hover:bg-[#f3f4f6] flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Мобильный Drawer фильтров */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-start lg:hidden">
          <div className="w-72 bg-white h-full p-4 overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[#e5e7eb] pb-2">
              <span className="font-semibold text-sm">Фильтры</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterSidebar}
          </div>
        </div>
      )}
    </div>
  );
}
