export const errandCategories = [
  { value: "prepaid-pickup", label: "Prepaid store pickup", eta: 18, total: 18.45 },
  { value: "package-delivery", label: "Customer-to-customer delivery", eta: 16, total: 16.9 },
] as const;

export const errandStatusMeta = {
  requested: { label: "Requested", next: "assigned" },
  assigned: { label: "Accepted", next: "at_pickup" },
  at_pickup: { label: "Arrived at pickup", next: "picked_up" },
  picked_up: { label: "Picked up", next: "delivering" },
  shopping: { label: "Picked up", next: "delivering" },
  delivering: { label: "Delivering", next: "completed" },
  completed: { label: "Delivered", next: null },
  cancelled: { label: "Cancelled", next: null },
} as const;

export const customerTimelineStatuses = [
  "requested",
  "assigned",
  "at_pickup",
  "picked_up",
  "delivering",
  "completed",
] as const;

export type ErrandCategory = (typeof errandCategories)[number]["value"];
export type ErrandStatus = keyof typeof errandStatusMeta;

export interface ProfileRecord {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: "customer" | "runner" | "admin";
  home_address?: string | null;
}

export interface RunnerProfileRecord {
  profile_id: string;
  vehicle_type: string | null;
  status: string;
  rating: number;
  lifetime_earnings: number;
  current_lat: number | null;
  current_lng: number | null;
  service_radius_miles: number | null;
  profiles?: {
    full_name: string | null;
  } | null;
}

export interface ErrandItemRecord {
  id: number;
  label: string;
  completed: boolean;
  sort_order: number;
  quantity: number;
  unit_price: number | null;
  line_total: number | null;
  store_item_id: number | null;
}

export interface StoreCatalogItemRecord {
  id: number;
  store_id: string;
  name: string;
  category: string;
  unit_label: string;
  price: number;
  compare_at_price: number | null;
  in_stock: boolean;
  is_featured: boolean;
  aisle: string | null;
  image_hint: string | null;
  sort_order: number;
}

export interface StoreRecord {
  id: string;
  name: string;
  slug: string;
  category: string;
  pickup_address: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  service_notes: string | null;
  is_featured: boolean;
  is_active: boolean;
  store_items?: StoreCatalogItemRecord[];
}

export interface ErrandRecord {
  id: string;
  customer_id: string;
  runner_id: string | null;
  category: string;
  title: string;
  store_id: string | null;
  store_name: string | null;
  store_address: string | null;
  pickup_address: string;
  dropoff_address: string;
  note: string | null;
  item_subtotal: number | null;
  estimated_total: number;
  estimated_eta_minutes: number;
  distance_miles: number;
  pickup_lat: number | null;
  pickup_lng: number | null;
  dropoff_lat: number | null;
  dropoff_lng: number | null;
  status: ErrandStatus;
  created_at: string;
  updated_at: string;
  errand_items?: ErrandItemRecord[];
  assigned_runner?: {
    full_name: string | null;
  } | null;
}

export function getCategoryDetails(category: string) {
  return errandCategories.find((entry) => entry.value === category) ?? errandCategories[0];
}

export function isStorePickupCategory(category: string) {
  return category === "prepaid-pickup";
}

export function normalizeTimelineStatus(status: ErrandStatus): (typeof customerTimelineStatuses)[number] {
  if (status === "shopping") {
    return "picked_up";
  }

  if (status === "cancelled") {
    return "requested";
  }

  return status;
}

export function getErrandPickupLabel(errand: Pick<ErrandRecord, "category" | "store_name">) {
  if (errand.store_name || isStorePickupCategory(errand.category)) {
    return "Store";
  }

  return "Sender";
}

export function getErrandDropoffLabel() {
  return "Recipient";
}

export function getErrandValueLabel(errand: Pick<ErrandRecord, "category" | "store_name">) {
  if (errand.store_name || isStorePickupCategory(errand.category)) {
    return "Order value";
  }

  return "Declared value";
}

export function getErrandSummary(errand: Pick<ErrandRecord, "category" | "store_name">) {
  if (errand.store_name || isStorePickupCategory(errand.category)) {
    return `Prepaid pickup${errand.store_name ? ` from ${errand.store_name}` : ""}`;
  }

  return "Customer-to-customer delivery";
}

export function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

export function formatRelativeEta(minutes: number) {
  if (minutes <= 0) {
    return "Completed";
  }

  return `${minutes} min`;
}





