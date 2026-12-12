export type LocationType =
  | 'space'
  | 'room'
  | 'wardrobe'
  | 'workbench'
  | 'attic'
  | 'rack'
  | 'shelf'
  | 'organizer'
  | 'box'
  | 'cell'
  | 'wall';

export interface PlanRoom {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
}

export interface PlanMarker {
  locationId: string;
  x: number;
  y: number;
}

export interface FloorPlanData {
  backgroundUrl?: string;
  rooms: PlanRoom[];
  markers: PlanMarker[];
}

export interface LocationNode {
  id: string;
  name: string;
  type: LocationType;
  parentId: string | null;
  qrCode: string;
  capacityLimit?: number;
  photoUrl?: string;
  description?: string;
  floorPlan?: FloorPlanData;
}

export interface ItemLoan {
  borrower: string;
  lentAt: string;
  dueDate: string;
  note?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  subcategory: string;
  brand: string;
  locationId: string;
  qty: number;
  unit: string;
  minStock: number;
  tags: string[];
  specs: Record<string, string>;
  photos: string[];
  loan?: ItemLoan;
  qrCode: string;
  updatedAt: string;
}

export type OperationType = 'income' | 'expense' | 'move' | 'loan' | 'return';

export interface OperationLog {
  id: string;
  type: OperationType;
  itemId: string;
  itemName: string;
  delta?: number;
  unit?: string;
  fromLocation?: string;
  toLocation?: string;
  person?: string;
  user: string;
  timestamp: string;
}

export interface ShoppingEntry {
  id: string;
  itemId?: string;
  name: string;
  qtyToBuy: number;
  unit: string;
  storeTag: string;
  checked: boolean;
}

export interface CategoryGroup {
  name: string;
  icon: string;
  subcategories: string[];
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
}

export interface Address {
  id: string;
  name: string;
  streetNote?: string;
  inviteCode: string;
  ownerId: string;
}

export interface AddressMember {
  addressId: string;
  userId: string;
  role: 'owner' | 'member';
  fullName: string;
  email: string;
}

export interface WorkshopState {
  locations: LocationNode[];
  items: InventoryItem[];
  operations: OperationLog[];
  shoppingList: ShoppingEntry[];
  currentUser: string;
}
