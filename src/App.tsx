import { useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  Boxes,
  ChevronDown,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  MoreHorizontal,
  QrCode,
  ShoppingCart,
  Users,
  Warehouse,
} from 'lucide-react';
import { INITIAL_STATE } from './data/seed';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  Address,
  AddressMember,
  FloorPlanData,
  InventoryItem,
  LocationNode,
  OperationLog,
  ShoppingEntry,
  WorkshopState,
} from './types/inventory';
import { formatLocationPath, loadState, saveState } from './utils/storage';
import {
  createAddressWithSpaces,
  dbDeleteItem,
  dbDeleteShopping,
  dbInsertOperation,
  dbUpsertItem,
  dbUpsertLocation,
  dbUpsertShopping,
  ensureUserProfile,
  fetchAddressMembers,
  fetchUserAddresses,
  fetchWorkshopStateFromSupabase,
  joinAddressByCode,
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
import { AuthScreen } from './components/AuthScreen';
import { AddressModal } from './components/AddressModal';

type NavTab = 'overview' | 'catalog' | 'locations' | 'shopping' | 'history' | 'qr';

export function App() {
  const [state, setState] = useState<WorkshopState>(() => loadState());
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [demoMode, setDemoMode] = useState(false);
  const [pendingJoinCode, setPendingJoinCode] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('join')?.toUpperCase() || '';
  });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [activeAddressId, setActiveAddressId] = useState<string>('');
  const [members, setMembers] = useState<AddressMember[]>([]);
  const [addressModalOpen, setAddressModalOpen] = useState(false);

  const [tab, setTab] = useState<NavTab>('overview');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('loc-gar');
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
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadAddressData = async (addrId: string) => {
    setSyncStatus('loading');
    try {
      const [remote, addrMembers] = await Promise.all([
        fetchWorkshopStateFromSupabase(addrId),
        fetchAddressMembers(addrId),
      ]);
      setMembers(addrMembers);
      if (remote) {
        setState((prev) => ({
          ...prev,
          locations: remote.locations ?? [],
          items: remote.items ?? [],
          operations: remote.operations ?? [],
          shoppingList: remote.shoppingList ?? [],
        }));
        if (remote.locations?.length) {
          setSelectedLocationId(remote.locations[0].id);
        }
      }
      setSyncStatus('cloud');
    } catch {
      setSyncStatus('local');
    }
  };

  useEffect(() => {
    if (!session?.user || demoMode) return;
    let active = true;

    (async () => {
      try {
        const displayName = await ensureUserProfile(session.user);
        if (!active) return;
        setState((prev) => ({ ...prev, currentUser: displayName }));

        if (pendingJoinCode) {
          try {
            const joinedId = await joinAddressByCode(pendingJoinCode);
            setPendingJoinCode('');
            window.history.replaceState({}, '', window.location.pathname);
            const list = await fetchUserAddresses();
            if (!active) return;
            setAddresses(list);
            setActiveAddressId(joinedId);
            notify('Вы подключились к семейному адресу!');
            return;
          } catch {
            // Fall through to normal address load
          }
        }

        let list = await fetchUserAddresses();
        if (list.length === 0) {
          const createdId = await createAddressWithSpaces('Основной адрес', 'Дом и гараж');
          list = await fetchUserAddresses();
          if (!active) return;
          setAddresses(list);
          setActiveAddressId(createdId);
        } else {
          if (!active) return;
          setAddresses(list);
          setActiveAddressId((cur) => (cur && list.some((a) => a.id === cur) ? cur : list[0].id));
        }
      } catch (err) {
        if (active) {
          setSyncStatus('local');
          notify(
            `Ошибка Supabase: ${err instanceof Error ? err.message : 'не удалось загрузить адрес'}`
          );
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [session?.user?.id, demoMode]);

  useEffect(() => {
    const sb = supabase;
    if (!activeAddressId || demoMode || !session || !sb) return;
    void loadAddressData(activeAddressId);

    const channel = sb
      .channel(`addr-${activeAddressId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'items', filter: `address_id=eq.${activeAddressId}` },
        () => void loadAddressData(activeAddressId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'locations', filter: `address_id=eq.${activeAddressId}` },
        () => void loadAddressData(activeAddressId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'operations', filter: `address_id=eq.${activeAddressId}` },
        () => void loadAddressData(activeAddressId)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shopping_list', filter: `address_id=eq.${activeAddressId}` },
        () => void loadAddressData(activeAddressId)
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  }, [activeAddressId, demoMode, session]);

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
      void dbUpsertItem(updatedItem, activeAddressId);
      void dbInsertOperation(newOp, activeAddressId, session?.user.id);

      return {
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? updatedItem : i)),
        operations: [newOp, ...prev.operations],
      };
    });
  };

  const handleCreateItem = async (draft: Omit<InventoryItem, 'id' | 'updatedAt' | 'qrCode'>) => {
    const id = `item-${Date.now()}`;
    const uniq = Math.random().toString(36).slice(2, 6).toUpperCase();
    const uploadedPhotos = await Promise.all(
      draft.photos.map((p) => (p.startsWith('data:image/jpeg') || p.startsWith('data:image/png') ? uploadPhotoToSupabase(p, `items/${id}`) : Promise.resolve(p)))
    );
    const newItem: InventoryItem = {
      ...draft,
      photos: uploadedPhotos,
      id,
      qrCode: `ITM-${draft.sku.toUpperCase()}-${uniq}`,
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
    setState((prev) => ({
      ...prev,
      items: [newItem, ...prev.items],
      operations: [newOp, ...prev.operations],
    }));
    if (!demoMode && isSupabaseConfigured) {
      const res = await dbUpsertItem(newItem, activeAddressId);
      if (!res.ok) {
        notify(`Ошибка Supabase: ${res.error}`);
        return;
      }
      void dbInsertOperation(newOp, activeAddressId, session?.user.id);
      notify(`Сохранено в Supabase: ${newItem.name}`);
    } else {
      notify(`Добавлено локально: ${newItem.name}`);
    }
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
      void dbUpsertItem(updatedItem, activeAddressId);
      void dbInsertOperation(newOp, activeAddressId, session?.user.id);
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
      void dbUpsertItem(updatedItem, activeAddressId);
      void dbInsertOperation(newOp, activeAddressId, session?.user.id);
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
      void dbUpsertItem(updatedItem, activeAddressId);
      void dbInsertOperation(newOp, activeAddressId, session?.user.id);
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
      void dbUpsertItem(updatedItem, activeAddressId);
      return {
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? updatedItem : i)),
      };
    });
    notify('Фото прикреплено');
  };

  const handleUpdateItem = (itemId: string, patch: Partial<InventoryItem>) => {
    setState((prev) => {
      const target = prev.items.find((i) => i.id === itemId);
      if (!target) return prev;
      const updatedItem: InventoryItem = {
        ...target,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      void dbUpsertItem(updatedItem, activeAddressId);
      return {
        ...prev,
        items: prev.items.map((i) => (i.id === itemId ? updatedItem : i)),
      };
    });
    notify('Карточка обновлена');
  };

  const handleDeleteItem = (itemId: string) => {
    void dbDeleteItem(itemId);
    setState((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
    }));
    notify('Позиция удалена');
  };

  const handleAddLocation = (draft: Omit<LocationNode, 'id' | 'qrCode'>): LocationNode => {
    const id = `loc-${Date.now()}`;
    const qrCode = `LOC-${Date.now().toString().slice(-6)}`;
    const newLoc: LocationNode = { ...draft, id, qrCode };
    void dbUpsertLocation(newLoc, activeAddressId);
    setState((prev) => ({
      ...prev,
      locations: [...prev.locations, newLoc],
    }));
    setSelectedLocationId(id);
    notify(`Создано место: ${draft.name}`);
    return newLoc;
  };

  const handleUpdateLocationPhoto = async (locId: string, photoUrl: string) => {
    const publicUrl = await uploadPhotoToSupabase(photoUrl, `locations/${locId}`);
    setState((prev) => {
      const target = prev.locations.find((l) => l.id === locId);
      if (!target) return prev;
      const updated = { ...target, photoUrl: publicUrl };
      void dbUpsertLocation(updated, activeAddressId);
      return {
        ...prev,
        locations: prev.locations.map((l) => (l.id === locId ? updated : l)),
      };
    });
    notify('Фото зоны обновлено');
  };

  const handleSaveFloorPlan = (spaceId: string, plan: FloorPlanData) => {
    setState((prev) => {
      const target = prev.locations.find((l) => l.id === spaceId);
      if (!target) return prev;
      const updated = { ...target, floorPlan: plan };
      void dbUpsertLocation(updated, activeAddressId);
      return {
        ...prev,
        locations: prev.locations.map((l) => (l.id === spaceId ? updated : l)),
      };
    });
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
      void dbUpsertShopping(entry, activeAddressId);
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
            void dbUpsertItem(updated, activeAddressId);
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
            void dbInsertOperation(newOp, activeAddressId, session?.user.id);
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

  const activeAddress = addresses.find((a) => a.id === activeAddressId) ?? null;

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f9f9ff] flex items-center justify-center text-sm text-[#464555]">
        Загрузка MyWorkshop...
      </div>
    );
  }

  if (isSupabaseConfigured && !demoMode && !session) {
    return <AuthScreen pendingJoinCode={pendingJoinCode} onDemoMode={() => setDemoMode(true)} />;
  }

  return (
    <div className="min-h-screen flex bg-[#f8f9fc] text-[#191c1e]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex w-60 shrink-0 flex-col justify-between bg-white border-r border-[#e1e8fd] fixed inset-y-0 left-0 z-40">
        <div className="p-4 space-y-5 overflow-y-auto">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-[#3525cd] text-white text-xs font-bold flex items-center justify-center">
                  MW
                </span>
                <span className="text-base font-semibold tracking-tight text-[#191c1e]">MyWorkshop</span>
              </div>
              <button
                type="button"
                title="Нажмите, чтобы обновить данные из Supabase"
                onClick={() => activeAddressId && void loadAddressData(activeAddressId)}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#f2f3f6] hover:bg-[#e2dfff] text-[10px] font-semibold text-[#3525cd] transition-colors cursor-pointer"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${syncStatus === 'cloud' ? 'bg-[#10b981]' : 'bg-[#3525cd]'}`} />
                {syncStatus === 'cloud' ? 'Cloud ↻' : syncStatus === 'loading' ? 'Синхр...' : 'Локально'}
              </button>
            </div>
            <div className="text-[11px] text-[#464555] mt-1">Учёт инструментов и хранения</div>

            {/* Переключатель Адреса */}
            {!demoMode && isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => setAddressModalOpen(true)}
                className="mt-3 w-full px-2.5 py-2 rounded-xl bg-white border border-[#e1e8fd] hover:border-[#4f46e5] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-[#777587] font-semibold">
                    Адрес
                  </div>
                  <div className="text-xs font-semibold text-[#141b2b] truncate">
                    {activeAddress?.name || 'Выбрать адрес'}
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-[#777587] shrink-0" />
              </button>
            )}
          </div>

          <nav className="space-y-1">
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#777587]">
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
                  className={`w-full h-9 px-2.5 rounded-lg text-[13px] font-medium flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#e2dfff] text-[#0f0069] font-semibold'
                      : 'text-[#464555] hover:bg-[#e1e8fd]/70 hover:text-[#141b2b]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#3525cd]' : 'text-[#585f6c]'}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums font-semibold ${
                        active ? 'bg-white text-[#3525cd]' : 'bg-[#e9edff] text-[#464555]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="space-y-1">
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#777587]">
              Места
            </div>
            {state.locations
              .filter((l) => l.parentId === null)
              .map((sp) => {
                const isLocActive = tab === 'locations' && selectedLocationId === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      setSelectedLocationId(sp.id);
                      setTab('locations');
                    }}
                    className={`w-full h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                      isLocActive
                        ? 'bg-[#e2dfff] text-[#0f0069] font-semibold'
                        : 'text-[#464555] hover:bg-[#e1e8fd]/70 hover:text-[#141b2b]'
                    }`}
                  >
                    <MapPin className={`w-3.5 h-3.5 ${isLocActive ? 'text-[#3525cd]' : 'text-[#585f6c]'}`} />
                    <span className="truncate">{sp.name}</span>
                  </button>
                );
              })}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-[#e1e8fd] flex items-center justify-between gap-2 text-xs text-[#464555]">
          <button
            type="button"
            onClick={() => !demoMode && setAddressModalOpen(true)}
            className="flex items-center gap-2 min-w-0 hover:text-[#141b2b] cursor-pointer"
          >
            <Users className="w-4 h-4 shrink-0 text-[#585f6c]" />
            <span className="truncate">
              {state.currentUser} {members.length > 1 ? `· Семья (${members.length})` : ''}
            </span>
          </button>
          {session && (
            <button
              type="button"
              title="Выйти"
              onClick={() => void supabase?.auth.signOut()}
              className="p-1.5 rounded-lg hover:bg-[#e1e8fd] text-[#585f6c] hover:text-[#ba1a1a] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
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
          userName={state.currentUser}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {tab === 'overview' && (
            <OverviewPage
              items={state.items}
              locations={state.locations}
              operations={state.operations}
              syncStatus={syncStatus}
              onSelectCategory={(cat) => handleSelectCategory(cat)}
              onGoToShopping={() => setTab('shopping')}
              onGoToHistory={() => setTab('history')}
              onOpenItem={(item) => setDrawerItemId(item.id)}
              onReturnLoan={handleReturnLoan}
              onAddToShopping={handleAddToShopping}
              onOpenAdd={() => {
                setAddDefaultLoc(undefined);
                setAddModalOpen(true);
              }}
              onOpenScanner={() => setScannerOpen(true)}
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
              onSaveFloorPlan={handleSaveFloorPlan}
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
                  if (updated) void dbUpsertShopping(updated, activeAddressId);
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
                void dbUpsertShopping(entry, activeAddressId);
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
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#e1e8fd] pb-safe">
        <div className="h-16 px-2 flex items-center justify-around">
        <button
          type="button"
          onClick={() => setTab('overview')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            tab === 'overview' ? 'text-[#3525cd] font-semibold' : 'text-[#585f6c]'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Обзор</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            tab === 'catalog' ? 'text-[#3525cd] font-semibold' : 'text-[#585f6c]'
          }`}
        >
          <Boxes className="w-5 h-5" />
          <span>Инвентарь</span>
        </button>
        <button
          type="button"
          onClick={() => setScannerOpen(true)}
          className="-mt-6 w-12 h-12 rounded-full bg-[#3525cd] hover:bg-[#4f46e5] text-white shadow-[0_6px_16px_rgba(53,37,205,0.35)] ring-4 ring-[#f9f9ff] flex items-center justify-center transition-transform active:scale-95"
        >
          <QrCode className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={() => setTab('locations')}
          className={`flex flex-col items-center gap-0.5 text-[10px] ${
            tab === 'locations' ? 'text-[#3525cd] font-semibold' : 'text-[#585f6c]'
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
              ? 'text-[#3525cd] font-semibold'
              : 'text-[#585f6c]'
          }`}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span>Ещё</span>
        </button>
        </div>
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
            {!demoMode && isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setAddressModalOpen(true);
                }}
                className="w-full p-3 rounded-xl bg-[#eef2ff] flex items-center justify-between text-sm font-medium text-[#3525cd]"
              >
                <span className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4" /> Адреса и семья
                </span>
                <span className="text-xs truncate max-w-[140px]">{activeAddress?.name}</span>
              </button>
            )}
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
            {session && (
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  void supabase?.auth.signOut();
                }}
                className="w-full p-3 rounded-xl bg-[#fff1f2] flex items-center gap-2.5 text-sm font-medium text-[#be123c]"
              >
                <LogOut className="w-4 h-4" /> Выйти ({state.currentUser})
              </button>
            )}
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
        onUpdateItem={handleUpdateItem}
        onLoanItem={handleLoanItem}
        onReturnLoan={handleReturnLoan}
        onAddPhoto={handleAddPhoto}
        onDeleteItem={handleDeleteItem}
        onAdjustQty={handleAdjustQty}
      />

      <AddItemModal
        open={addModalOpen}
        locations={state.locations}
        existingItems={state.items}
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
        onOpenItem={(item) => setDrawerItemId(item.id)}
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

      <AddressModal
        open={addressModalOpen}
        addresses={addresses}
        activeAddress={activeAddress}
        members={members}
        onClose={() => setAddressModalOpen(false)}
        onSelectAddress={(id) => setActiveAddressId(id)}
        onCreateAddress={async (name, note) => {
          const newId = await createAddressWithSpaces(name, note);
          const list = await fetchUserAddresses();
          setAddresses(list);
          setActiveAddressId(newId);
          notify(`Создан адрес: ${name}`);
        }}
        onJoinByCode={async (code) => {
          try {
            const joinedId = await joinAddressByCode(code);
            const list = await fetchUserAddresses();
            setAddresses(list);
            setActiveAddressId(joinedId);
            notify('Вы подключились к адресу семьи!');
          } catch (err) {
            notify(err instanceof Error ? err.message : 'Код не найден');
          }
        }}
        onNotify={notify}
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
