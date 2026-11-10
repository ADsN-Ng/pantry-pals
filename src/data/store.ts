import type {
  ActivityEvent,
  GroceryItem,
  GroceryList,
  ListChangeEvent,
  ListMember,
  UserProfile,
  Category,
} from '../types/models';

export type CreateItemInput = {
  name: string;
  quantity?: string;
  note?: string;
  category?: Category;
  /** Restore an item as already ticked, e.g. when undoing a delete. */
  checked?: boolean;
};

export type UpdateItemInput = Partial<{
  name: string;
  quantity: string;
  note: string;
  category: Category;
  checked: boolean;
}>;

export type SyncStatus = {
  online: boolean;
  /** Changes made offline that have not reached the server yet. */
  pending: number;
  syncing: boolean;
  lastError: string | null;
};

export type SyncController = {
  getStatus(): SyncStatus;
  onStatusChange(callback: (status: SyncStatus) => void): () => void;
  flush(): Promise<void>;
};

export class ActivityUnavailableError extends Error {
  constructor() {
    super('The activity feed needs the 0002_activity.sql migration on the server.');
    this.name = 'ActivityUnavailableError';
  }
}

export type GroceryStore = {
  mode: 'demo' | 'supabase';
  /** Present when the store queues writes while offline. */
  sync?: SyncController;
  getCurrentUser(): Promise<UserProfile | null>;
  signInWithMagicLink(email: string): Promise<{ message: string }>;
  signInDemo(displayName?: string): Promise<UserProfile>;
  signOut(): Promise<void>;
  onAuthChange(callback: (user: UserProfile | null) => void): () => void;

  listLists(): Promise<GroceryList[]>;
  createList(name: string): Promise<GroceryList>;
  renameList(listId: string, name: string): Promise<GroceryList>;
  deleteList(listId: string): Promise<void>;
  getList(listId: string): Promise<GroceryList | null>;

  listMembers(listId: string): Promise<ListMember[]>;
  joinListByInvite(listId: string, token: string): Promise<GroceryList>;

  listItems(listId: string): Promise<GroceryItem[]>;
  addItem(listId: string, input: CreateItemInput): Promise<GroceryItem>;
  updateItem(itemId: string, input: UpdateItemInput): Promise<GroceryItem>;
  deleteItem(itemId: string): Promise<void>;

  /** Who added, ticked or removed what, newest first. */
  listActivity(listId: string, limit?: number): Promise<ActivityEvent[]>;

  subscribe(callback: (event: ListChangeEvent) => void): () => void;
};
