import { useState } from 'react';
import { Camera, ChevronDown, ChevronRight, Download, FolderPlus, Map as MapIcon, Minus, Package, Plus, Printer, X } from 'lucide-react';
import { FloorPlanData, InventoryItem, LocationNode, LocationType } from '../types/inventory';
import { fileToCompressedDataUrl, formatLocationPath, getDescendantIds, getLocationItemsCount, getLocationPath } from '../utils/storage';
import { downloadQrLabelPng, QrCodeBox } from './QrCodeBox';
import { FloorPlanEditor } from './FloorPlanEditor';

interface LocationsPageProps {
  locations: LocationNode[];
  items: InventoryItem[];
  selectedLocationId: string;
  onSelectLocation: (id: string) => void;
  onAddLocation: (loc: Omit<LocationNode, 'id' | 'qrCode'>) => LocationNode;
  onUpdateLocationPhoto: (locId: string, photoUrl: string) => void;
  onSaveFloorPlan: (spaceId: string, plan: FloorPlanData) => void;
  onAdjustQty: (itemId: string, delta: number) => void;
  onOpenItem: (item: InventoryItem) => void;
  onAddItemHere: (locId: string) => void;
}

export function LocationsPage({
  locations,
  items,
  selectedLocationId,
  onSelectLocation,
  onAddLocation,
  onUpdateLocationPhoto,
  onSaveFloorPlan,
  onAdjustQty,
  onOpenItem,
  onAddItemHere,
}: LocationsPageProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const l of locations) {
      if (l.parentId === null) init[l.id] = true;
    }
    return init;
  });
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<LocationType>('room');
  const [newDesc, setNewDesc] = useState('');
  const [newParent, setNewParent] = useState(selectedLocationId);
  const [createdQrLoc, setCreatedQrLoc] = useState<LocationNode | null>(null);
  const [panelTab, setPanelTab] = useState<'details' | 'plan'>('details');
  const [treeQuery, setTreeQuery] = useState('');

  const selectedLoc = locations.find((l) => l.id === selectedLocationId) ?? locations[0];
  if (!selectedLoc) {
    return (
      <div className="p-8 rounded-xl bg-white border border-[#e1e8fd] text-center space-y-3">
        <div className="text-sm font-medium text-[#141b2b]">Места хранения ещё не созданы</div>
        <button
          type="button"
          onClick={() => {
            setNewParent('');
            setNewType('space');
            setNewModalOpen(true);
          }}
          className="h-9 px-4 rounded-lg bg-[#3525cd] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FolderPlus className="w-4 h-4" /> Создать первое пространство
        </button>
      </div>
    );
  }
  const childLocations = locations.filter((l) => l.parentId === selectedLoc.id);
  const directItems = items.filter((i) => i.locationId === selectedLoc.id);
  const { totalQty } = getLocationItemsCount(selectedLoc.id, locations, items);
  const capacityPct = selectedLoc.capacityLimit
    ? Math.min(100, Math.round((totalQty / selectedLoc.capacityLimit) * 100))
    : null;
  const breadcrumbs = getLocationPath(selectedLoc.id, locations);
  const rootSpace = breadcrumbs[0] ?? selectedLoc;
  const spaceChildIds = new Set(getDescendantIds(rootSpace.id, locations));
  const spaceChildren = locations.filter((l) => spaceChildIds.has(l.id) && l.id !== rootSpace.id);

  const toggleExpand = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await fileToCompressedDataUrl(file);
    onUpdateLocationPhoto(selectedLoc.id, url);
  };

  const renderTree = (parentId: string | null, depth = 0) => {
    const tq = treeQuery.trim().toLowerCase();
    if (tq && depth === 0) {
      return locations
        .filter((l) => l.name.toLowerCase().includes(tq) || l.qrCode.toLowerCase().includes(tq))
        .map((node) => {
          const isSelected = node.id === selectedLoc.id;
          const stats = getLocationItemsCount(node.id, locations, items);
          return (
            <div
              key={node.id}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                isSelected ? 'bg-[#e2dfff] text-[#3525cd] font-semibold' : 'text-[#464555] hover:bg-[#f2f3f6]'
              }`}
              onClick={() => onSelectLocation(node.id)}
            >
              <span className="truncate">{formatLocationPath(node.id, locations)}</span>
              <span className="text-[11px] text-[#777587] tabular-nums ml-2">{stats.itemsCount}</span>
            </div>
          );
        });
    }
    const nodes = locations.filter((l) => l.parentId === parentId);
    return nodes.map((node) => {
      const hasChildren = locations.some((l) => l.parentId === node.id);
      const isOpen = expanded[node.id] ?? false;
      const isSelected = node.id === selectedLoc.id;
      const stats = getLocationItemsCount(node.id, locations, items);

      return (
        <div key={node.id}>
          <div
            style={{ paddingLeft: `${8 + depth * 14}px` }}
            className={`flex items-center justify-between pr-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
              isSelected
                ? 'bg-[#e2dfff] text-[#3525cd] font-semibold'
                : 'text-[#464555] hover:bg-[#f1f3ff]'
            }`}
            onClick={() => onSelectLocation(node.id)}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(node.id);
                  }}
                  className="p-0.5 hover:bg-black/5 rounded cursor-pointer"
                >
                  {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
              ) : (
                <span className="w-4 inline-block" />
              )}
              <span className="truncate">{node.name}</span>
            </div>
            <span className="text-[11px] text-[#777587] tabular-nums ml-2">{stats.itemsCount}</span>
          </div>
          {hasChildren && isOpen && <div>{renderTree(node.id, depth + 1)}</div>}
        </div>
      );
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#4f46e5]">
            Каталог пространств · Матрёшка
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#141b2b]">Места хранения</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setNewParent(selectedLoc.id);
            setNewModalOpen(true);
          }}
          className="h-9 px-3.5 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f9f9ff] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FolderPlus className="w-4 h-4 text-[#4f46e5]" />
          <span>Новое место</span>
        </button>
      </div>

      {/* Мобильный переключатель пространств (как в myworkshop_mobile_3) */}
      <div className="flex lg:hidden gap-2 overflow-x-auto pb-1">
        {locations
          .filter((l) => l.parentId === null)
          .map((sp) => {
            const active = breadcrumbs[0]?.id === sp.id;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => onSelectLocation(sp.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#3525cd] text-white border-[#4f46e5]'
                    : 'bg-white text-[#464555] border-[#e1e8fd]'
                }`}
              >
                {sp.name}
              </button>
            );
          })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Левое дерево локаций (на мобилке ниже деталей, чтобы сразу видеть содержимое) */}
        <aside className="order-2 lg:order-1 lg:col-span-4 p-3.5 rounded-xl mw-card space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#777587]">
              Иерархия локаций
            </span>
            <span className="text-[11px] text-[#777587] tabular-nums">{locations.length} узлов</span>
          </div>
          <input
            value={treeQuery}
            onChange={(e) => setTreeQuery(e.target.value)}
            placeholder="Найти полку, коробку, QR..."
            className="w-full h-8 px-2.5 rounded-lg bg-[#f8f9fc] border border-[#e1e8fd] text-xs text-[#191c1e] placeholder:text-[#777587] focus:outline-none focus:border-[#3525cd]"
          />
          <div className="space-y-0.5 max-h-[520px] overflow-y-auto pt-1">{renderTree(null)}</div>
        </aside>

        {/* Правая панель выбранного контейнера / ячейки */}
        <div className="order-1 lg:order-2 lg:col-span-8 space-y-4">
          <div className="p-4 rounded-xl bg-white border border-[#e1e8fd] space-y-3">
            <div className="flex flex-wrap items-center gap-1 text-xs text-[#777587]">
              {breadcrumbs.map((b, idx) => (
                <span key={b.id} className="inline-flex items-center gap-1">
                  {idx > 0 && <span>›</span>}
                  <button
                    type="button"
                    onClick={() => onSelectLocation(b.id)}
                    className={`hover:text-[#4f46e5] cursor-pointer ${
                      b.id === selectedLoc.id ? 'text-[#141b2b] font-semibold' : ''
                    }`}
                  >
                    {b.name}
                  </button>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-[#141b2b]">{selectedLoc.name}</h2>
                {selectedLoc.description && (
                  <p className="text-xs text-[#777587] mt-0.5">{selectedLoc.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPanelTab(panelTab === 'plan' ? 'details' : 'plan')}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer ${
                    panelTab === 'plan'
                      ? 'bg-[#3525cd] text-white border-[#4f46e5]'
                      : 'bg-white text-[#3525cd] border-[#c7c4d8] hover:border-[#4f46e5]'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>{panelTab === 'plan' ? 'К содержимому' : 'Схема помещения'}</span>
                </button>
                <span className="px-2.5 py-1 rounded-lg bg-[#f1f3ff] text-[#3525cd] text-xs font-mono">
                  {selectedLoc.qrCode}
                </span>
              </div>
            </div>

            {panelTab === 'plan' && (
              <div className="pt-2 border-t border-[#e1e8fd]">
                <div className="text-xs text-[#777587] mb-2">
                  План пространства: <b className="text-[#141b2b]">{rootSpace.name}</b>
                </div>
                <FloorPlanEditor
                  space={rootSpace}
                  childLocations={spaceChildren}
                  highlightedLocationId={selectedLoc.id !== rootSpace.id ? selectedLoc.id : undefined}
                  onSavePlan={onSaveFloorPlan}
                  onSelectLocation={(locId) => onSelectLocation(locId)}
                  onQuickCreateLocation={(draft) =>
                    onAddLocation({
                      name: draft.name,
                      type: draft.type,
                      parentId: draft.parentId,
                      capacityLimit: 50,
                    })
                  }
                />
              </div>
            )}

            {/* Фото места хранения + QR + Заполненность */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
              <div className="sm:col-span-5 p-3 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd] flex items-center gap-3">
                <QrCodeBox value={selectedLoc.qrCode} size={68} />
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-[#141b2b]">QR-этикетка</div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="h-7 px-2.5 rounded-md bg-[#3525cd] hover:bg-[#4f46e5] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3 h-3" /> Печать
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void downloadQrLabelPng(
                          selectedLoc.qrCode,
                          selectedLoc.name,
                          formatLocationPath(selectedLoc.id, locations)
                        )
                      }
                      className="h-7 px-2 rounded-md border border-[#e1e8fd] bg-white hover:bg-[#f1f3ff] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-[#3525cd]" /> PNG
                    </button>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-7 p-3 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd] flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#464555] font-medium">Заполненность</span>
                  <span className="font-semibold text-[#141b2b] tabular-nums">
                    {totalQty} ед.{capacityPct !== null ? ` · ${capacityPct}% объёма` : ''}
                  </span>
                </div>
                {capacityPct !== null && (
                  <div className="h-2 rounded-full bg-[#e1e8fd] overflow-hidden">
                    <div className="h-full bg-[#3525cd] rounded-full" style={{ width: `${capacityPct}%` }} />
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-1">
                  {selectedLoc.photoUrl ? (
                    <img
                      src={selectedLoc.photoUrl}
                      alt={selectedLoc.name}
                      className="h-12 w-24 rounded-lg object-cover border border-[#e1e8fd]"
                    />
                  ) : (
                    <span className="text-[11px] text-[#777587]">Фото зоны не прикреплено</span>
                  )}
                  <div className="flex items-center gap-1.5">
                    <label className="h-7 px-2.5 rounded-md border border-[#4f46e5] bg-[#e9edff] hover:bg-[#e2dfff] text-[11px] font-medium text-[#3525cd] inline-flex items-center gap-1 cursor-pointer">
                      <Camera className="w-3 h-3" />
                      <span>Снять</span>
                      <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoUpload} />
                    </label>
                    <label className="h-7 px-2 rounded-md border border-[#e1e8fd] bg-white hover:bg-[#f1f3ff] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer">
                      <span>Файл</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Витрина вложенных контейнеров (Матрёшка) */}
          {childLocations.length > 0 && (
            <div className="p-4 rounded-xl bg-white border border-[#e1e8fd] space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#777587]">
                Вложенные контейнеры ({childLocations.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {childLocations.map((child) => {
                  const st = getLocationItemsCount(child.id, locations, items);
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => onSelectLocation(child.id)}
                      className="p-3 rounded-xl bg-[#f9f9ff] border border-[#e1e8fd] hover:border-[#4f46e5] text-left transition-colors cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#141b2b] truncate">{child.name}</span>
                        <Package className="w-4 h-4 text-[#4f46e5] shrink-0" />
                      </div>
                      <div className="text-xs text-[#777587] tabular-nums">
                        {st.itemsCount} поз. · {st.totalQty} ед.
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Содержимое выбранного места */}
          <div className="p-4 rounded-xl bg-white border border-[#e1e8fd] space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-[#141b2b]">
                Предметы в этом месте ({directItems.length})
              </div>
              <button
                type="button"
                onClick={() => onAddItemHere(selectedLoc.id)}
                className="h-8 px-3 rounded-lg bg-[#3525cd] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Положить сюда
              </button>
            </div>

            {directItems.length === 0 ? (
              <div className="p-6 rounded-lg bg-[#f9f9ff] text-xs text-[#777587] text-center">
                Непосредственно в этом узле предметов нет — они могут быть во вложенных контейнерах выше.
              </div>
            ) : (
              <div className="divide-y divide-[#e1e8fd]">
                {directItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onOpenItem(item)}
                    className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#f9f9ff] px-2 rounded-lg"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img src={item.photos[0]} alt="" className="w-9 h-9 rounded-md border border-[#e1e8fd] object-cover" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#141b2b] truncate">{item.name}</div>
                        <div className="text-[11px] font-mono text-[#777587]">{item.sku}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-semibold tabular-nums">
                        {item.qty} {item.unit}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAdjustQty(item.id, -1);
                        }}
                        className="w-7 h-7 rounded border border-[#e1e8fd] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAdjustQty(item.id, 1);
                        }}
                        className="w-7 h-7 rounded border border-[#e1e8fd] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Модалка создания нового места */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setNewModalOpen(false)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white border border-[#e1e8fd] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Новое место хранения</h3>
              <button type="button" onClick={() => setNewModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Название (например, Коробка 04)"
              className="w-full h-9 px-3 rounded-lg border border-[#e1e8fd] text-sm"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as LocationType)}
              className="w-full h-9 px-2.5 rounded-lg border border-[#e1e8fd] text-sm bg-white"
            >
              <option value="room">Комната / Зона (Спальня, Кладовая...)</option>
              <option value="wardrobe">Шкаф</option>
              <option value="workbench">Верстак / Стол</option>
              <option value="attic">Антресоль / Чердак</option>
              <option value="rack">Стеллаж</option>
              <option value="shelf">Полка</option>
              <option value="organizer">Органайзер</option>
              <option value="box">Коробка / Ящик</option>
              <option value="cell">Ячейка</option>
              <option value="wall">Стена / Перфопанель</option>
              <option value="space">Пространство (Дом, Гараж...)</option>
            </select>
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Расположение / ориентир (напр. 2-й этаж, у окна)"
              className="w-full h-9 px-3 rounded-lg border border-[#e1e8fd] text-xs"
            />
            <select
              value={newParent}
              onChange={(e) => setNewParent(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-[#e1e8fd] text-sm bg-white"
            >
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  Внутри: {formatLocationPath(l.id, locations)}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!newName.trim()}
              onClick={() => {
                const created = onAddLocation({
                  name: newName.trim(),
                  type: newType,
                  parentId: newParent || null,
                  description: newDesc.trim() || undefined,
                  capacityLimit: 50,
                });
                setNewName('');
                setNewDesc('');
                setNewModalOpen(false);
                setCreatedQrLoc(created);
              }}
              className="w-full h-9 rounded-lg bg-[#3525cd] disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              Создать и получить QR
            </button>
          </div>
        </div>
      )}

      {/* Модалка готового QR-кода сразу после создания места/коробки */}
      {createdQrLoc && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setCreatedQrLoc(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-white border border-[#e1e8fd] p-5 space-y-4 text-center"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#141b2b]">QR-код создан!</h3>
              <button type="button" onClick={() => setCreatedQrLoc(null)} className="cursor-pointer">
                <X className="w-4 h-4 text-[#777587]" />
              </button>
            </div>
            <div className="flex justify-center py-3 bg-[#f9f9ff] rounded-xl border border-[#e1e8fd]">
              <QrCodeBox value={createdQrLoc.qrCode} size={148} />
            </div>
            <div className="space-y-0.5">
              <div className="text-base font-semibold text-[#141b2b]">{createdQrLoc.name}</div>
              <div className="text-xs font-mono text-[#3525cd]">{createdQrLoc.qrCode}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  void downloadQrLabelPng(
                    createdQrLoc.qrCode,
                    createdQrLoc.name,
                    formatLocationPath(createdQrLoc.id, locations)
                  )
                }
                className="h-9 rounded-lg border border-[#e1e8fd] bg-white hover:bg-[#f1f3ff] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#4f46e5]" /> Скачать PNG
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 rounded-lg bg-[#3525cd] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Печать
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
