import { redirect } from "next/navigation";

import type {
  ErrandItemRecord,
  ErrandRecord,
  ProfileRecord,
  RunnerProfileRecord,
  StoreCatalogItemRecord,
  StoreRecord,
} from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";

function toNumber(value: unknown) {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function mapErrandItem(item: Record<string, unknown>): ErrandItemRecord {
  return {
    id: Number(item.id),
    label: String(item.label ?? "Item"),
    completed: Boolean(item.completed),
    sort_order: Number(item.sort_order ?? 0),
    quantity: Number(item.quantity ?? 1),
    unit_price: toNumber(item.unit_price),
    line_total: toNumber(item.line_total),
    store_item_id: toNumber(item.store_item_id),
  };
}

function mapErrandRecord(errand: Record<string, unknown>): ErrandRecord {
  const errandItems = Array.isArray(errand.errand_items)
    ? errand.errand_items.map((item) => mapErrandItem(item as Record<string, unknown>))
    : [];
  const assignedRunner = Array.isArray(errand.assigned_runner)
    ? (errand.assigned_runner[0] as { full_name: string | null } | undefined) ?? null
    : ((errand.assigned_runner as { full_name: string | null } | null | undefined) ?? null);

  return {
    id: String(errand.id),
    customer_id: String(errand.customer_id),
    runner_id: errand.runner_id ? String(errand.runner_id) : null,
    category: String(errand.category),
    title: String(errand.title),
    store_id: errand.store_id ? String(errand.store_id) : null,
    store_name: errand.store_name ? String(errand.store_name) : null,
    store_address: errand.store_address ? String(errand.store_address) : null,
    pickup_address: String(errand.pickup_address),
    dropoff_address: String(errand.dropoff_address),
    note: errand.note ? String(errand.note) : null,
    item_subtotal: toNumber(errand.item_subtotal),
    estimated_total: Number(errand.estimated_total ?? 0),
    estimated_eta_minutes: Number(errand.estimated_eta_minutes ?? 0),
    distance_miles: Number(errand.distance_miles ?? 0),
    pickup_lat: toNumber(errand.pickup_lat),
    pickup_lng: toNumber(errand.pickup_lng),
    dropoff_lat: toNumber(errand.dropoff_lat),
    dropoff_lng: toNumber(errand.dropoff_lng),
    status: String(errand.status) as ErrandRecord["status"],
    created_at: String(errand.created_at),
    updated_at: String(errand.updated_at),
    errand_items: errandItems,
    assigned_runner: assignedRunner,
  };
}

function mapStoreItem(item: Record<string, unknown>): StoreCatalogItemRecord {
  return {
    id: Number(item.id),
    store_id: String(item.store_id),
    name: String(item.name),
    category: String(item.category),
    unit_label: String(item.unit_label ?? "each"),
    price: Number(item.price ?? 0),
    compare_at_price: toNumber(item.compare_at_price),
    in_stock: Boolean(item.in_stock),
    is_featured: Boolean(item.is_featured),
    aisle: item.aisle ? String(item.aisle) : null,
    image_hint: item.image_hint ? String(item.image_hint) : null,
    sort_order: Number(item.sort_order ?? 0),
  };
}

function mapStoreRecord(store: Record<string, unknown>): StoreRecord {
  return {
    id: String(store.id),
    name: String(store.name),
    slug: String(store.slug),
    category: String(store.category),
    pickup_address: String(store.pickup_address),
    city: String(store.city ?? ""),
    state: String(store.state ?? ""),
    latitude: toNumber(store.latitude),
    longitude: toNumber(store.longitude),
    service_notes: store.service_notes ? String(store.service_notes) : null,
    is_featured: Boolean(store.is_featured),
    is_active: Boolean(store.is_active),
  };
}

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}

export async function getProfileForCurrentUser() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  return getProfile(user.id);
}

export function getHomePathForRole(role: ProfileRecord["role"] | null | undefined) {
  if (role === "runner") {
    return "/runner";
  }

  if (role === "customer") {
    return "/customer";
  }

  return "/setup";
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/auth");
  }

  return user;
}

export async function getProfile(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, home_address")
    .eq("id", userId)
    .maybeSingle();

  return (data as ProfileRecord | null) ?? null;
}

export async function getRunnerProfile(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("runner_profiles")
    .select("profile_id, vehicle_type, status, rating, lifetime_earnings")
    .eq("profile_id", userId)
    .maybeSingle();

  if (!data) {
    return null;
  }

  return {
    profile_id: String(data.profile_id),
    vehicle_type: data.vehicle_type,
    status: String(data.status ?? "offline"),
    rating: Number(data.rating ?? 5),
    lifetime_earnings: Number(data.lifetime_earnings ?? 0),
    current_lat: null,
    current_lng: null,
    service_radius_miles: null,
  } satisfies RunnerProfileRecord;
}

export async function getStoresWithItems() {
  const supabase = await createClient();
  const { data: storesData } = await supabase
    .from("stores")
    .select(
      "id, name, slug, category, pickup_address, city, state, latitude, longitude, service_notes, is_featured, is_active",
    )
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("name", { ascending: true });

  const stores = (storesData ?? []).map((store) => mapStoreRecord(store));

  if (stores.length === 0) {
    return [];
  }

  const { data: itemData } = await supabase
    .from("store_items")
    .select(
      "id, store_id, name, category, unit_label, price, compare_at_price, in_stock, is_featured, aisle, image_hint, sort_order",
    )
    .in(
      "store_id",
      stores.map((store) => store.id),
    )
    .eq("in_stock", true)
    .order("is_featured", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  const itemsByStore = new Map<string, StoreCatalogItemRecord[]>();

  for (const item of itemData ?? []) {
    const normalized = mapStoreItem(item);
    const collection = itemsByStore.get(normalized.store_id) ?? [];
    collection.push(normalized);
    itemsByStore.set(normalized.store_id, collection);
  }

  return stores.map((store) => ({
    ...store,
    store_items: itemsByStore.get(store.id) ?? [],
  }));
}

export async function getCustomerErrands(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("errands")
    .select(
      "id, customer_id, runner_id, category, title, store_id, store_name, store_address, pickup_address, dropoff_address, note, item_subtotal, estimated_total, estimated_eta_minutes, distance_miles, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, status, created_at, updated_at, assigned_runner:profiles!errands_runner_id_fkey(full_name), errand_items(id, label, completed, sort_order, quantity, unit_price, line_total, store_item_id)",
    )
    .eq("customer_id", userId)
    .order("created_at", { ascending: false });

  return (data ?? []).map((errand) => mapErrandRecord(errand));
}

export async function getRunnerAvailableErrands(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("errands")
    .select(
      "id, customer_id, runner_id, category, title, store_id, store_name, store_address, pickup_address, dropoff_address, note, item_subtotal, estimated_total, estimated_eta_minutes, distance_miles, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, status, created_at, updated_at, errand_items(id, label, completed, sort_order, quantity, unit_price, line_total, store_item_id)",
    )
    .eq("status", "requested")
    .or(`runner_id.is.null,runner_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  return (data ?? []).map((errand) => mapErrandRecord(errand));
}

export async function getRunnerAssignedErrands(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("errands")
    .select(
      "id, customer_id, runner_id, category, title, store_id, store_name, store_address, pickup_address, dropoff_address, note, item_subtotal, estimated_total, estimated_eta_minutes, distance_miles, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, status, created_at, updated_at, errand_items(id, label, completed, sort_order, quantity, unit_price, line_total, store_item_id)",
    )
    .eq("runner_id", userId)
    .neq("status", "requested")
    .order("updated_at", { ascending: false });

  return (data ?? []).map((errand) => mapErrandRecord(errand));
}
