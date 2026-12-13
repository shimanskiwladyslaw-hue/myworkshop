import { useState, useRef, useEffect } from 'react';
import { LayoutGrid, Search, Plus, Download, QrCode, ChevronRight, X } from 'lucide-react';
import { CATEGORY_TREE } from '../data/seed';
import { InventoryItem } from '../types/inventory';

interface HeaderProps {
  search: string;
  onSearchChange: (val: string) => void;
  onSelectCategory: (cat: string, sub?: string) => void;
  onOpenAdd: () => void;
  onOpenBackup: () => void;
  onOpenScanner: () => void;
  items: InventoryItem[];
  userName?: string;
}

export function Header({
  search,
  onSearchChange,
  onSelectCategory,
  onOpenAdd,
  onOpenBackup,
  onOpenScanner,
  items,
  userName,
}: HeaderProps) {
  const [megaOpen, setMegaOpen] = useState(false);
  const [activeCat, setActiveCat] = useState(CATEGORY_TREE[0].name);
  const searchRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setMegaOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!megaOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [megaOpen]);

  const activeGroup = CATEGORY_TREE.find((c) => c.name === activeCat) ?? CATEGORY_TREE[0];

  const countForCat = (catName: string) => items.filter((i) => i.category === catName).length;
  const countForSub = (catName: string, subName: string) =>
    items.filter((i) => i.category === catName && i.subcategory === subName).length;

  const userInitial = (userName?.trim()?.[0] || 'M').toUpperCase();

  return (
    <header
      className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#e1e8fd] h-14 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4"
      ref={menuRef}
    >
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center gap-2 lg:hidden">
          <div className="w-8 h-8 rounded-lg bg-[#3525cd] text-white flex items-center justify-center font-bold text-xs shadow-xs">
            MW
          </div>
          <span className="font-semibold text-sm text-[#191c1e] hidden sm:inline tracking-tight">MyWorkshop</span>
        </div>

        {/* Кнопка Каталог + Мегаменю */}
        <button
          type="button"
          onClick={() => setMegaOpen((v) => !v)}
          className={`h-9 px-3 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
            megaOpen
              ? 'bg-[#3525cd] text-white'
              : 'bg-[#f2f3f6] hover:bg-[#e2dfff] text-[#3525cd]'
          }`}
        >
          {megaOpen ? <X className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
          <span className="hidden sm:inline">Категории</span>
        </button>
      </div>

      {/* Единый глобальный поиск */}
      <div className="relative flex-1 max-w-xl min-w-0">
        <Search className="w-4 h-4 text-[#777587] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={searchRef}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          type="text"
          placeholder="Поиск по названию, артикулу, месту..."
          className="w-full h-9 pl-9 pr-16 rounded-lg bg-[#f8f9fc] border border-[#e1e8fd] text-xs sm:text-sm text-[#191c1e] placeholder:text-[#777587] focus:outline-none focus:bg-white focus:border-[#3525cd] focus:ring-2 focus:ring-[#3525cd]/15 transition-colors"
        />
        {search ? (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777587] hover:text-[#191c1e] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-[#e1e8fd] bg-white text-[10px] font-mono text-[#777587] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
            ⌘K
          </kbd>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenScanner}
          title="Сканировать QR-метку"
          className="hidden lg:inline-flex h-9 px-2.5 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] text-[#191c1e] text-xs font-medium items-center gap-1.5 transition-colors cursor-pointer"
        >
          <QrCode className="w-4 h-4 text-[#3525cd]" />
          <span>Сканер</span>
        </button>
        <button
          type="button"
          onClick={onOpenBackup}
          title="Резервная копия ZIP / JSON"
          className="hidden lg:inline-flex h-9 px-2.5 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f2f3f6] text-[#191c1e] text-xs font-medium items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#464555]" />
          <span>Бэкап</span>
        </button>
        <button
          type="button"
          onClick={onOpenAdd}
          className="h-9 px-3.5 rounded-lg bg-[#3525cd] hover:bg-[#1e00a9] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Добавить предмет</span>
        </button>
        <div
          title={userName || 'Пользователь'}
          className="hidden sm:flex w-8 h-8 rounded-full bg-[#3525cd] text-white text-xs font-semibold items-center justify-center shrink-0 select-none"
        >
          {userInitial}
        </div>
      </div>

      {/* Выпадающее Мегаменю */}
      {megaOpen && (
        <div className="absolute left-0 right-0 top-14 bg-white border-b border-[#e1e8fd] shadow-[0_8px_24px_rgba(20,27,43,0.08)] z-50">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#e1e8fd] pb-3 md:pb-0 md:pr-4 space-y-1">
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('');
                  setMegaOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs sm:text-sm font-medium text-[#4f46e5] hover:bg-[#e9edff] flex items-center justify-between cursor-pointer"
              >
                <span>Все позиции каталога</span>
                <span className="text-xs tabular-nums">{items.length}</span>
              </button>
              {CATEGORY_TREE.map((group) => {
                const active = group.name === activeCat;
                return (
                  <button
                    key={group.name}
                    type="button"
                    onMouseEnter={() => setActiveCat(group.name)}
                    onClick={() => {
                      onSelectCategory(group.name);
                      setMegaOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#e9edff] text-[#3525cd] font-semibold'
                        : 'text-[#141b2b] hover:bg-[#f9f9ff]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>{group.icon}</span>
                      <span>{group.name}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-[#777587] tabular-nums">
                      <span>{countForCat(group.name)}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="md:col-span-8">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#777587] mb-3">
                {activeGroup.icon} {activeGroup.name} — подкатегории
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {activeGroup.subcategories.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => {
                      onSelectCategory(activeGroup.name, sub);
                      setMegaOpen(false);
                    }}
                    className="p-3 rounded-lg border border-[#e1e8fd] bg-[#f9f9ff] hover:border-[#4f46e5] hover:bg-white text-left transition-colors cursor-pointer flex items-center justify-between"
                  >
                    <span className="text-xs sm:text-sm font-medium text-[#141b2b]">{sub}</span>
                    <span className="text-xs text-[#777587] tabular-nums">
                      {countForSub(activeGroup.name, sub)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
