export type LocationType = 'space' | 'rack' | 'shelf' | 'organizer' | 'box' | 'cell' | 'wall';

export interface LocationNode {
  id: string;
  name: string;
  type: LocationType;
  parentId: string | null;
  qrCode: string;
  capacityLimit?: number;
  photoUrl?: string;
  description?: string;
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

export interface WorkshopState {
  locations: LocationNode[];
  items: InventoryItem[];
  operations: OperationLog[];
  shoppingList: ShoppingEntry[];
  currentUser: string;
}
