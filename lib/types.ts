export type CategoryId =
  | "groceries"
  | "pharmacy"
  | "returns"
  | "dry-cleaning"
  | "other";

export type StatusKey =
  | "confirmed"
  | "assigned"
  | "shopping"
  | "delivering"
  | "complete";

export interface Category {
  id: CategoryId;
  label: string;
  icon: string;
  accent: string;
  price: number;
  eta: number;
}

export interface StatusStage {
  key: StatusKey;
  label: string;
}

export interface Task {
  id: number;
  title: string;
  pickup: string;
  dropoff: string;
  eta: number;
  payout: number;
  tip: string;
  category: CategoryId;
  assignedDriverId?: string | null;
  assignedDriverName?: string | null;
  distance?: number;
  total?: number;
  declinedDriverIds?: string[];
}

export interface CurrentOrder {
  title: string;
  pickup: string;
  dropoff: string;
  payout: number;
  tip: string;
  eta: number;
  distance: number;
  statusIndex: number;
  items: string[];
  note: string;
}

export interface AppState {
  activeCategory: CategoryId;
  customerName: string;
  driverName: string;
  driverId: string;
  driverEarnings: number;
  completedTasks: number;
  currentOrder: CurrentOrder;
  availableTasks: Task[];
}
