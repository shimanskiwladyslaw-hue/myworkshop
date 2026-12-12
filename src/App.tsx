import { useEffect, useState } from 'react';
import {
  Boxes,
  History,
  Home,
  LayoutDashboard,
  MoreHorizontal,
  QrCode,
  ShoppingCart,
  Users,
  Warehouse,
  Trees,
} from 'lucide-react';
import { INITIAL_STATE } from './data/seed';
import { isSupabaseConfigured } from './lib/supabase';
import { InventoryItem, LocationNode, OperationLog, ShoppingEntry, WorkshopState } from './types/inventory';
import { formatLocationPath, loadState, saveState } from './utils/storage';
import {
  dbDeleteItem,
  dbDeleteShopping,
  dbInsertOperation,
  dbUpsertItem,
  dbUpsertLocation,
  dbUpsertShopping,
  fetchWorkshopStateFromSupabase,
  uploadPhotoToSupabase,
} from './utils/db';
import { Header } from './components/Header';
import { OverviewPage } from './components/OverviewPage';
import { CatalogPage } from './components/CatalogPage';
import { LocationsPage } from './components/LocationsPage';
import { ShoppingPage } from './components/ShoppingPage';
import { HistoryPage } from './components/HistoryPage';
import { QrPage } from './components/QrPage';
import { ItemDrawer } from './components/ItemDrawer';
import { AddItemModal } from './components/AddItemModal';
import { QrScannerModal } from './components/QrScannerModal';
import { BackupModal } from './components/BackupModal';

type NavTab = 'overview' | 'catalog' | 'locations' | 'shopping' | 'history' | 'qr';

export function App() {
  const [state, setState] = useState<WorkshopState>(() => loadState());
  const [tab, setTab] = useState<NavTab>('catalog');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('loc-gar-c05');
  const [drawerItemId, setDrawerItemId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addDefaultLoc, setAddDefaultLoc] = useState<string | undefined>(undefined);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'loading' | 'cloud' | 'local'>(
    isSupabaseConfigured ? 'loading' : 'local'
  );
  const [toast, setToast] = useState('');

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    fetchWorkshopStateFromSupabase()
      .then((remote) => {
        if (!active || !remote) return;
        setState((prev) => ({
          ...prev,
          locations: remote.locations?.length ? remote.locations : prev.locations,
          items: remote.items?.length ? remote.items : prev.items,
          operations: remote.operations?.length ? remote.operations : prev.operations,
          shoppingList: remote.shoppingList ?? prev.shoppingList,
        }));
        setSyncStatus('cloud');
      })
      .catch(() => {
        if (active) setSyncStatus('local');
      });
    return () => {
      active = false;
    };
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2600);
  };

  const handleSelectCategory = (cat: string, sub = '') => {
    setSelectedCategory(cat);
    setSelectedSubcategory(sub);
    setTab('catalog');
  };

  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (val.trim() && tab !== 'catalog') {
      setTab('catalog');
    }
  };

  const handleAdjustQty = (itemId: string, delta: number) => {
    setState((prev) => {
      const target = prev.items.find((i) => i.id === itemId);
      if (!target) return prev;
      const nextQty = Math.max(0, target.qty + delta);
      const actualDelta = nextQty - target.qty;
      if (actualDelta === 0) return prev;

      const updatedItem: InventoryItem = {
        ...target,
        qty: nextQty,
        updatedAt: new Date().toISOString(),
      };
      const newOp: OperationLog = {
        id: `op-${Date.now()}`,
        type: actualDelta > 0 ? 'income' : 'expense',
        itemId: target.id,
        itemName: target.name,
        delta: actualDelta,
        unit: target.unit,
        toLocation: actualDelta > 0 ? formatLocationPath(target.locationId, prev.locations) : undefined,
        fromLocation: actualDelta < 0 ? formatLocationPath(target.locationId, prev.locations) : undefined,
        user: prev.currentUser,
        timestamp: new Date().toISOString(),
      };
      void dbUpsertItem(updatedItem);
      void dbInsertOperation(newOp);

      return {
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? updatedItem : i)),
        operations: [newOp, ...prev.operations],
      };
    });
  };

  const handleCreateItem = async (draft: Omit<InventoryItem, 'id' | 'updatedAt' | 'qrCode'>) => {
    const id = `item-${Date.now()}`;
    const uploadedPhotos = await Promise.all(
      draft.photos.map((p) => (p.startsWith('data:image/jpeg') || p.startsWith('data:image/png') ? uploadPhotoToSupabase(p, `items/${id}`) : Promise.resolve(p)))
    );
    const newItem: InventoryItem = {
      ...draft,
      photos: uploadedPhotos,
      id,
      qrCode: `ITM-${draft.sku.toUpperCase()}`,
      updatedAt: new Date().toISOString(),
    };
    const newOp: OperationLog = {
      id: `op-${Date.now()}`,
      type: 'income',
      itemId: id,
      itemName: newItem.name,
      delta: newItem.qty,
      unit: newItem.unit,
      toLocation: formatLocationPath(newItem.locationId, state.locations),
      user: state.currentUser,
      timestamp: new Date().toISOString(),
    };
    void dbUpsertItem(newItem);
    void dbInsertOperation(newOp);
    setState((prev) => ({
      ...prev,
      items: [newItem, ...prev.items],
      operations: [newOp, ...prev.operations],
    }));
    notify(`Добавлено: ${newItem.name}`);
  };

  const handleMoveItem = (itemId: string, newLocationId: string) => {
    setState((prev) => {
      const target = prev.items.find((i) => i.id === itemId);
      if (!target || target.locationId === newLocationId) return prev;
      const updatedItem: InventoryItem = {
        ...target,
        locationId: newLocationId,
        updatedAt: new Date().toISOString(),
      };
      const newOp: OperationLog = {
        id: `op-${Date.now()}`,
        type: 'move',
        itemId: target.id,
        itemName: target.name,
        fromLocation: formatLocationPath(target.locationId, prev.locations),
        toLocation: formatLocationPath(newLocationId, prev.locations),
        user: prev.currentUser,
        timestamp: new Date().toISOString(),
      };
      void dbUpsertItem(updatedItem);
      void dbInsertOperation(newOp);
      return {
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? updatedItem : i)),
        operations: [newOp, ...prev.operations],
      };
    });
    notify('Предмет перемещён');
  };

  const handleLoanItem = (itemId: string, borrower: string, dueDate: string, note: string) => {
    setState((prev) => {
      const target = prev.items.find((i) => i.id === itemId);
      if (!target) return prev;
      const updatedItem: InventoryItem = {
        ...target,
        loan: {
          borrower,
          lentAt: new Date().toISOString().slice(0, 10),
          dueDate,
          note: note || undefined,
        },
        updatedAt: new Date().toISOString(),
      };
      const newOp: OperationLog = {
        id: `op-${Date.now()}`,
        type: 'loan',
        itemId: target.id,
        itemName: target.name,
        person: `${borrower} (до ${dueDate})`,
        fromLocation: formatLocationPath(target.locationId, prev.locations),
        user: prev.currentUser,
        timestamp: new Date().toISOString(),
      };
      void dbUpsertItem(updatedItem);
      void dbInsertOperation(newOp);
      return {
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? updatedItem : i)),
        operations: [newOp, ...prev.operations],
      };
    });
    notify(`Выдано: ${borrower}`);
  };

  const handleReturnLoan = (itemId: string) => {
    setState((prev) => {
      const target = prev.items.find((i) => i.id === itemId);
      if (!target || !target.loan) return prev;
      const borrower = target.loan.borrower;
      const updatedItem: InventoryItem = {
        ...target,
        loan: undefined,
        updatedAt: new Date().toISOString(),
      };
      const newOp: OperationLog = {
        id: `op-${Date.now()}`,
        type: 'return',
        itemId: target.id,
        itemName: target.name,
        person: borrower,
        toLocation: formatLocationPath(target.locationId, prev.locations),
        user: prev.currentUser,
        timestamp: new Date().toISOString(),
      };
      void dbUpsertItem(updatedItem);
      void dbInsertOperation(newOp);
      return {
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? updatedItem : i)),
        operations: [newOp, ...prev.operations],
      };
    });
    notify('Предмет возвращён на место');
  };

  const handleAddPhoto = async (itemId: string, dataUrl: string) => {
    const publicUrl = await uploadPhotoToSupabase(dataUrl, `items/${itemId}`);
    setState((prev) => {
      const target = prev.items.find((i) => i.id === itemId);
      if (!target) return prev;
      const updatedItem = { ...target, photos: [...target.photos, publicUrl] };
      void dbUpsertItem(updatedItem);
      return {
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? updatedItem : i)),
      };
    });
    notify('Фото прикреплено');
  };

  const handleDeleteItem = (itemId: string) => {
    void dbDeleteItem(itemId);
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
    }));
    notify('Позиция удалена');
  };

  const handleAddLocation = (draft: Omit<LocationNode, 'id' | 'qrCode'>) => {
    const id = `loc-${Date.now()}`;
    const qrCode = `LOC-${Date.now().toString().slice(-6)}`;
    const newLoc: LocationNode = { ...draft, id, qrCode };
    void dbUpsertLocation(newLoc);
    setState((prev) => ({
      ...prev,
      locations: [...prev.locations, newLoc],
    }));
    setSelectedLocationId(id);
    notify(`Создано место: ${draft.name}`);
  };

  const handleUpdateLocationPhoto = async (locId: string, photoUrl: string) => {
    const publicUrl = await uploadPhotoToSupabase(photoUrl, `locations/${locId}`);
    setState((prev) => {
      const target = prev.locations.find((l) => l.id === locId);
      if (!target) return prev;
      const updated = { ...target, photoUrl: publicUrl };
      void dbUpsertLocation(updated);
      return {
        ...prev,
        locations: prev.locations.map((l) => (l.id === locId ? updated : l)),
      };
    });
    notify('Фото зоны обновлено');
  };

  const handleAddToShopping = (item: InventoryItem) => {
    setState((prev) => {
      if (prev.shoppingList.some((s) => s.itemId === item.id)) return prev;
      const need = Math.max(1, item.minStock - item.qty);
      const entry: ShoppingEntry = {
        id: `shop-${Date.now()}`,
        itemId: item.id,
        name: item.name,
        qtyToBuy: need,
        unit: item.unit,
        storeTag: '7745.by',
        checked: false,
      };
      void dbUpsertShopping(entry);
      return {
        ...prev,
        shoppingList: [entry, ...prev.shoppingList],
      };
    });
    notify(`Добавлено в закупки: ${item.name}`);
  };

  const handleReceiveChecked = () => {
    setState((prev) => {
      const checkedEntries = prev.shoppingList.filter((s) => s.checked);
      if (checkedEntries.length === 0) return prev;

      let nextItems = [...prev.items];
      const nextOps = [...prev.operations];

      for (const entry of checkedEntries) {
        void dbDeleteShopping(entry.id);
        if (entry.itemId) {
          nextItems = nextItems.map((it) => {
            if (it.id !== entry.itemId) return it;
            const updated = { ...it, qty: it.qty + entry.qtyToBuy, updatedAt: new Date().toISOString() };
            void dbUpsertItem(updated);
            return updated;
          });
          const itemObj = nextItems.find((i) => i.id === entry.itemId);
          if (itemObj) {
            const newOp: OperationLog = {
              id: `op-${Date.now()}-${entry.id}`,
              type: 'income',
              itemId: itemObj.id,
              itemName: itemObj.name,
              delta: entry.qtyToBuy,
              unit: entry.unit,
              toLocation: formatLocationPath(itemObj.locationId, prev.locations),
              user: prev.currentUser,
              timestamp: new Date().toISOString(),
            };
            void dbInsertOperation(newOp);
            nextOps.unshift(newOp);
          }
        }
      }

      return {
        ...prev,
        items: nextItems,
        operations: nextOps,
        shoppingList: prev.shoppingList.filter((s) => !s.checked),
      };
    });
    notify('Купленные позиции оприходованы');
  };

  const drawerItem = state.items.find((i) => i.id === drawerItemId) ?? null;

  const navItems: { id: NavTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Обзор', icon: LayoutDashboard },
    { id: 'catalog', label: 'Каталог', icon: Boxes, badge: state.items.length },
    { id: 'locations', label: 'Места (Матрёшка)', icon: Warehouse },
    { id: 'shopping', label: 'Закупки', icon: ShoppingCart, badge: state.shoppingList.length },
    { id: 'history', label: 'История и долги', icon: History },
    { id: 'qr', label: 'QR-коды', icon: QrCode },
  ];

  return (
    <div className="min-h-screen flex bg-[#f9f9ff] text-[#141b2b]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex w-60 shrink-0 flex-col justify-between bg-[#f1f3ff] border-r border-[#c7c4d8] fixed inset-y-0 left-0 z-40">
        <div className="p-4 space-y-5 overflow-y-auto">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-base font-semibold text-[#141b2b]">MyWorkshop</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e1e8fd] text-[10px] font-semibold text-[#464555]">
                <span className={`w-1.5 h-1.5 rounded-full ${syncStatus === 'cloud' ? 'bg-[#10b981]' : 'bg-[#3525cd]'}`} />
                {syncStatus === 'cloud' ? 'Supabase' : syncStatus === 'loading' ? 'Синхронизация...' : 'Локально'}
              </span>
            </div>
            <div className="text-xs text-[#464555] mt-0.5">Personal inventory system</div>
          </div>

          <nav className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
              Рабочее пространство
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full h-9 px-2.5 rounded-lg text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#e2dfff] text-[#0f0069] font-semibold'
                      : 'text-[#464555] hover:bg-[#e1e8fd] hover:text-[#141b2b]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-white text-[10px] tabular-nums text-[#3525cd]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#6b7280]">
              Быстрые места
            </div>
            {[
              { id: 'loc-gar', label: 'Гараж', icon: Warehouse },
              { id: 'loc-dom', label: 'Дом', icon: Home },
              { id: 'loc-ter', label: 'Территория', icon: Trees },
            ].map((sp) => {
              const Icon = sp.icon;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setSelectedLocationId(sp.id);
                    setTab('locations');
                  }}
                  className="w-full h-8 px-2.5 rounded-lg text-xs font-medium text-[#464555] hover:bg-[#e1e8fd] hover:text-[#141b2b] flex items-center gap-2.5 cursor-pointer"
                >
                  <Icon className="w-4 h-4" />
                  <span>{sp.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-[#c7c4d8] flex items-center gap-2 text-xs text-[#464555]">
          <Users className="w-4 h-4" />
          <span>Семья · Алексей и Мария</span>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0 pb-20 lg:pb-8">
        <Header
          search={search}
          onSearchChange={handleSearchChange}
          onSelectCategory={handleSelectCategory}
          onOpenAdd={() => {
            setAddDefaultLoc(undefined);
            setAddModalOpen(true);
          }}
          onOpenBackup={() => setBackupOpen(true)}
          onOpenScanner={() => setScannerOpen(true)}
          items={state.items}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {tab === 'overview' && (
            <OverviewPage
              items={state.items}
              locations={state.locations}
              operations={state.operations}
              onSelectCategory={(cat) => handleSelectCategory(cat)}
              onGoToShopping={() => setTab('shopping')}
              onGoToHistory={() => setTab('history')}
              onOpenItem={(item) => setDrawerItemId(item.id)}
              onReturnLoan={handleReturnLoan}
            />
          )}

          {tab === 'catalog' && (
            <CatalogPage
              items={state.items}
              locations={state.locations}
              search={search}
              selectedCategory={selectedCategory}
              selectedSubcategory={selectedSubcategory}
              onSelectCategory={handleSelectCategory}
              onAdjustQty={handleAdjustQty}
              onOpenItem={(item) => setDrawerItemId(item.id)}
              onAddToShopping={handleAddToShopping}
            />
          )}

          {tab === 'locations' && (
            <LocationsPage
              locations={state.locations}
              items={state.items}
              selectedLocationId={selectedLocationId}
              onSelectLocation={setSelectedLocationId}
              onAddLocation={handleAddLocation}
              onUpdateLocationPhoto={handleUpdateLocationPhoto}
              onAdjustQty={handleAdjustQty}
              onOpenItem={(item) => setDrawerItemId(item.id)}
              onAddItemHere={(locId) => {
                setAddDefaultLoc(locId);
                setAddModalOpen(true);
              }}
            />
          )}

          {tab === 'shopping' && (
            <ShoppingPage
              entries={state.shoppingList}
              onToggle={(id) =>
                setState((prev) => {
                  const next = prev.shoppingList.map((e) =>
                    e.id === id ? { ...e, checked: !e.checked } : e
                  );
                  const updated = next.find((e) => e.id === id);
                  if (updated) void dbUpsertShopping(updated);
                  return { ...prev, shoppingList: next };
                })
              }
              onRemove={(id) => {
                void dbDeleteShopping(id);
                setState((prev) => ({
                  ...prev,
                  shoppingList: prev.shoppingList.filter((e) => e.id !== id),
                }));
              }}
              onAddManual={(name, qtyToBuy, unit, storeTag) => {
                const entry: ShoppingEntry = {
                  id: `shop-${Date.now()}`,
                  name,
                  qtyToBuy,
                  unit,
                  storeTag,
                  checked: false,
                };
                void dbUpsertShopping(entry);
                setState((prev) => ({
                  ...prev,
                  shoppingList: [entry, ...prev.shoppingList],
                }));
              }}
              onReceiveChecked={handleReceiveChecked}
            />
          )}

          {tab === 'history' && <HistoryPage operations={state.operations} />}

          {tab === 'qr' && (
            <QrPage
              locations={state.locations}
              items={state.items}
              onOpenScanner={() => setScannerOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#e5e7eb] h-16 px-2 flex items-center justify-around">
        <button
          type="button"
          onClick={() => setTab('overview')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            tab === 'overview' ? 'text-[#4f46e5] font-semibold' : 'text-[#6b7280]'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Обзор</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            tab === 'catalog' ? 'text-[#4f46e5] font-semibold' : 'text-[#6b7280]'
          }`}
        >
          <Boxes className="w-5 h-5" />
          <span>Каталог</span>
        </button>
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="-mt-5 w-12 h-12 rounded-full bg-[#4f46e5] text-white shadow-lg flex items-center justify-center"
        >
          <QrCode className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={() => setTab('locations')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            tab === 'locations' ? 'text-[#4f46e5] font-semibold' : 'text-[#6b7280]'
          }`}
        >
          <Warehouse className="w-5 h-5" />
          <span>Места</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            tab === 'shopping' || tab === 'history' || tab === 'qr'
              ? 'text-[#4f46e5] font-semibold'
              : 'text-[#6b7280]'
          }`}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span>Ещё</span>
        </button>
      </nav>

      {/* Mobile "Ещё" Bottom Sheet */}
      {mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/40 flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-2xl bg-white p-4 pb-6 space-y-2 border-t border-[#e5e7eb]"
          >
            <div className="w-10 h-1 rounded-full bg-[#e5e7eb] mx-auto mb-2" />
            <button
              type="button"
              onClick={() => {
                setTab('shopping');
                setMobileMoreOpen(false);
              }}
              className="w-full p-3 rounded-xl bg-[#f9f9ff] flex items-center justify-between text-sm font-medium"
            >
              <span className="flex items-center gap-2.5">
                <ShoppingCart className="w-4 h-4 text-[#4f46e5]" /> Список покупок
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#e2dfff] text-[#3525cd]">
                {state.shoppingList.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('history');
                setMobileMoreOpen(false);
              }}
              className="w-full p-3 rounded-xl bg-[#f9f9ff] flex items-center gap-2.5 text-sm font-medium"
            >
              <History className="w-4 h-4 text-[#4f46e5]" /> История операций и долги
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('qr');
                setMobileMoreOpen(false);
              }}
              className="w-full p-3 rounded-xl bg-[#f9f9ff] flex items-center gap-2.5 text-sm font-medium"
            >
              <QrCode className="w-4 h-4 text-[#4f46e5]" /> Печать QR-этикеток
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false);
                setBackupOpen(true);
              }}
              className="w-full p-3 rounded-xl bg-[#f9f9ff] flex items-center gap-2.5 text-sm font-medium"
            >
              <Users className="w-4 h-4 text-[#4f46e5]" /> Резервная копия (ZIP)
            </button>
          </div>
        </div>
      )}

      {/* Modals & Drawers */}
      <ItemDrawer
        item={drawerItem}
        locations={state.locations}
        onClose={() => setDrawerItemId(null)}
        onJumpToLocation={(locId) => {
          setSelectedLocationId(locId);
          setTab('locations');
        }}
        onMoveItem={handleMoveItem}
        onLoanItem={handleLoanItem}
        onReturnLoan={handleReturnLoan}
        onAddPhoto={handleAddPhoto}
        onDeleteItem={handleDeleteItem}
      />

      <AddItemModal
        open={addModalOpen}
        locations={state.locations}
        defaultLocationId={addDefaultLoc}
        onClose={() => setAddModalOpen(false)}
        onCreate={handleCreateItem}
      />

      <QrScannerModal
        open={scannerOpen}
        locations={state.locations}
        items={state.items}
        onClose={() => setScannerOpen(false)}
        onAdjustQty={handleAdjustQty}
        onAddItemInLocation={(locId) => {
          setAddDefaultLoc(locId);
          setAddModalOpen(true);
        }}
      />

      <BackupModal
        open={backupOpen}
        state={state}
        onClose={() => setBackupOpen(false)}
        onRestore={(restored) => {
          setState(restored);
          notify('База восстановлена из резервной копии');
        }}
        onResetDemo={() => {
          setState(INITIAL_STATE);
          notify('Сброшено к демо-данным');
        }}
      />

      {toast && (
        <div className="no-print fixed bottom-20 lg:bottom-5 right-4 z-50 px-4 py-2.5 rounded-xl bg-[#141b2b] text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
