import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  Address,
  AddressMember,
  InventoryItem,
  LocationNode,
  OperationLog,
  ShoppingEntry,
  WorkshopState,
} from '../types/inventory';
import { makeSvgThumb } from './thumbnails';

function fallbackThumbForItem(category: string, name: string): string {
  if (category.includes('Крепёж')) return makeSvgThumb('#eef2ff', '#4f46e5', name.slice(0, 10), 'bolt');
  if (category.includes('Авто')) return makeSvgThumb('#fefce8', '#ca8a04', name.slice(0, 10), 'filter');
  if (category.includes('Сад')) return makeSvgThumb('#eff6ff', '#2563eb', name.slice(0, 10), 'pipe');
  if (category.includes('Расходники')) return makeSvgThumb('#fff7ed', '#ea580c', name.slice(0, 10), 'bits');
  return makeSvgThumb('#ecfeff', '#0891b2', name.slice(0, 10), 'drill');
}

export async function ensureUserProfile(user: User): Promise<string> {
  if (!supabase) return user.email ?? 'Пользователь';
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split('@')[0] ||
    'Пользователь';
  await supabase.from('profiles').upsert({
    id: user.id,
    email: user.email ?? '',
    full_name: fullName,
  });
  return fullName;
}

export async function fetchUserAddresses(): Promise<Address[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('addresses')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    streetNote: r.street_note ?? undefined,
    inviteCode: r.invite_code,
    ownerId: r.owner_id,
  }));
}

export async function fetchAddressMembers(addressId: string): Promise<AddressMember[]> {
  if (!supabase) return [];
  const { data: memberRows, error } = await supabase
    .from('address_members')
    .select('address_id, user_id, role')
    .eq('address_id', addressId);
  if (error || !memberRows?.length) return [];

  const userIds = memberRows.map((m) => m.user_id);
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .in('id', userIds);

  const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  return memberRows.map((m) => {
    const p = profMap.get(m.user_id);
    return {
      addressId: m.address_id,
      userId: m.user_id,
      role: m.role as 'owner' | 'member',
      fullName: p?.full_name ?? 'Участник',
      email: p?.email ?? '',
    };
  });
}

export async function createAddressWithSpaces(name: string, streetNote?: string): Promise<string> {
  if (!supabase) throw new Error('Supabase не настроен');
  const { data, error } = await supabase.rpc('create_address_with_spaces', {
    p_name: name,
    p_street_note: streetNote || null,
  });
  if (error) throw new Error(error.message);
  return String(data);
}

export async function joinAddressByCode(code: string): Promise<string> {
  if (!supabase) throw new Error('Supabase не настроен');
  const { data, error } = await supabase.rpc('join_address_by_code', {
    p_code: code,
  });
  if (error) throw new Error(error.message);
  return String(data);
}

export async function fetchWorkshopStateFromSupabase(
  addressId: string
): Promise<Partial<WorkshopState> | null> {
  if (!supabase || !addressId) return null;

  const [locRes, itemRes, opRes, shopRes] = await Promise.all([
    supabase
      .from('locations')
      .select('*')
      .eq('address_id', addressId)
      .order('created_at', { ascending: true }),
    supabase
      .from('items')
      .select('*')
      .eq('address_id', addressId)
      .order('updated_at', { ascending: false }),
    supabase
      .from('operations')
      .select('*')
      .eq('address_id', addressId)
      .order('timestamp', { ascending: false })
      .limit(100),
    supabase
      .from('shopping_list')
      .select('*')
      .eq('address_id', addressId)
      .order('created_at', { ascending: false }),
  ]);

  if (locRes.error || itemRes.error || opRes.error || shopRes.error) {
    throw new Error(
      locRes.error?.message ||
        itemRes.error?.message ||
        opRes.error?.message ||
        shopRes.error?.message ||
        'Ошибка чтения из Supabase'
    );
  }

  const locations: LocationNode[] = (locRes.data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    parentId: r.parent_id,
    qrCode: r.qr_code,
    capacityLimit: r.capacity_limit ?? undefined,
    photoUrl: r.photo_url ?? undefined,
    description: r.description ?? undefined,
    floorPlan: r.floor_plan ?? undefined,
  }));

  const items: InventoryItem[] = (itemRes.data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    sku: r.sku,
    category: r.category,
    subcategory: r.subcategory,
    brand: r.brand,
    locationId: r.location_id ?? '',
    qty: r.qty,
    unit: r.unit,
    minStock: r.min_stock,
    tags: r.tags ?? [],
    specs: r.specs ?? {},
    photos:
      Array.isArray(r.photos) && r.photos.length > 0
        ? r.photos
        : [fallbackThumbForItem(r.category, r.name)],
    loan: r.loan ?? undefined,
    qrCode: r.qr_code,
    updatedAt: r.updated_at,
  }));

  const operations: OperationLog[] = (opRes.data ?? []).map((r) => ({
    id: r.id,
    type: r.type,
    itemId: r.item_id ?? '',
    itemName: r.item_name,
    delta: r.delta ?? undefined,
    unit: r.unit ?? undefined,
    fromLocation: r.from_location ?? undefined,
    toLocation: r.to_location ?? undefined,
    person: r.person ?? undefined,
    user: r.user_name,
    timestamp: r.timestamp,
  }));

  const shoppingList: ShoppingEntry[] = (shopRes.data ?? []).map((r) => ({
    id: r.id,
    itemId: r.item_id ?? undefined,
    name: r.name,
    qtyToBuy: r.qty_to_buy,
    unit: r.unit,
    storeTag: r.store_tag,
    checked: r.checked,
  }));

  return { locations, items, operations, shoppingList };
}

export async function uploadPhotoToSupabase(dataUrl: string, prefix: string): Promise<string> {
  if (!supabase || !dataUrl.startsWith('data:')) return dataUrl;
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const path = `${prefix}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
    const { error } = await supabase.storage
      .from('workshop-photos')
      .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
    if (error) return dataUrl;
    const { data } = supabase.storage.from('workshop-photos').getPublicUrl(path);
    return data.publicUrl || dataUrl;
  } catch {
    return dataUrl;
  }
}

export async function dbUpsertItem(
  item: InventoryItem,
  addressId?: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !addressId) {
    return { ok: false, error: 'Не выбран адрес или нет подключения к Supabase' };
  }
  const { error } = await supabase.from('items').upsert({
    id: item.id,
    address_id: addressId,
    name: item.name,
    sku: item.sku,
    category: item.category,
    subcategory: item.subcategory,
    brand: item.brand,
    location_id: item.locationId || null,
    qty: item.qty,
    unit: item.unit,
    min_stock: item.minStock,
    tags: item.tags,
    specs: item.specs,
    photos: item.photos,
    loan: item.loan ?? null,
    qr_code: item.qrCode,
    updated_at: item.updatedAt,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function dbDeleteItem(itemId: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('items').delete().eq('id', itemId);
}

export async function dbInsertOperation(
  op: OperationLog,
  addressId?: string,
  userId?: string
): Promise<void> {
  if (!supabase || !addressId) return;
  await supabase.from('operations').insert({
    id: op.id,
    address_id: addressId,
    user_id: userId ?? null,
    type: op.type,
    item_id: op.itemId || null,
    item_name: op.itemName,
    delta: op.delta ?? null,
    unit: op.unit ?? null,
    from_location: op.fromLocation ?? null,
    to_location: op.toLocation ?? null,
    person: op.person ?? null,
    user_name: op.user,
    timestamp: op.timestamp,
  });
}

export async function dbUpsertLocation(loc: LocationNode, addressId?: string): Promise<void> {
  if (!supabase || !addressId) return;
  await supabase.from('locations').upsert({
    id: loc.id,
    address_id: addressId,
    name: loc.name,
    type: loc.type,
    parent_id: loc.parentId,
    qr_code: loc.qrCode,
    capacity_limit: loc.capacityLimit ?? null,
    photo_url: loc.photoUrl ?? null,
    description: loc.description ?? null,
    ...(loc.floorPlan ? { floor_plan: loc.floorPlan } : {}),
  });
}

export async function dbUpsertShopping(entry: ShoppingEntry, addressId?: string): Promise<void> {
  if (!supabase || !addressId) return;
  await supabase.from('shopping_list').upsert({
    id: entry.id,
    address_id: addressId,
    item_id: entry.itemId ?? null,
    name: entry.name,
    qty_to_buy: entry.qtyToBuy,
    unit: entry.unit,
    store_tag: entry.storeTag,
    checked: entry.checked,
  });
}

export async function dbDeleteShopping(id: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('shopping_list').delete().eq('id', id);
}
