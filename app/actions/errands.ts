"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { errandStatusMeta, getCategoryDetails, isStorePickupCategory } from "@/lib/domain";
import {
  approximateCoordinates,
  estimateErrandPrice,
  matchNearbyDrivers,
  type DriverCandidate,
} from "@/lib/marketplace";
import { createClient } from "@/lib/supabase/server";

async function getAvailableDrivers(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<DriverCandidate[]> {
  const { data } = await supabase
    .from("runner_profiles")
    .select("profile_id, status, rating, current_lat, current_lng, service_radius_miles, profiles(full_name)");

  return (data ?? []).map((runner) => {
    const runnerProfile = Array.isArray(runner.profiles) ? runner.profiles[0] : runner.profiles;

    return {
      id: runner.profile_id,
      name: runnerProfile?.full_name ?? "Runner",
      status: runner.status,
      rating: Number(runner.rating ?? 5),
      lat: runner.current_lat === null ? null : Number(runner.current_lat),
      lng: runner.current_lng === null ? null : Number(runner.current_lng),
      serviceRadiusMiles:
        runner.service_radius_miles === null ? null : Number(runner.service_radius_miles),
      activeErrands: 0,
    };
  });
}

async function getDeclinedRunnerIds(
  supabase: Awaited<ReturnType<typeof createClient>>,
  errandId: string,
) {
  const { data } = await supabase
    .from("errand_events")
    .select("created_by")
    .eq("errand_id", errandId)
    .like("message", "Runner declined%");

  return (data ?? [])
    .map((event) => event.created_by)
    .filter((id): id is string => Boolean(id));
}

async function assignNextRunner(
  supabase: Awaited<ReturnType<typeof createClient>>,
  errandId: string,
  pickupAddress: string,
  actorId: string,
  declinedDriverIds: string[] = [],
) {
  const drivers = await getAvailableDrivers(supabase);
  const nextMatch = matchNearbyDrivers(pickupAddress, drivers, declinedDriverIds)[0] ?? null;

  await supabase
    .from("errands")
    .update({
      runner_id: nextMatch?.id ?? null,
      ...(nextMatch ? { estimated_eta_minutes: nextMatch.etaMinutes } : {}),
    })
    .eq("id", errandId)
    .eq("status", "requested");

  await supabase.from("errand_events").insert({
    errand_id: errandId,
    status: "requested",
    message: nextMatch
      ? `Offered to ${nextMatch.name}, ${nextMatch.distanceMiles} miles from pickup.`
      : "No nearby runner is available, so the request is open to the runner queue.",
    created_by: actorId,
  });

  return nextMatch;
}

export async function createErrandAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const category = String(formData.get("category") ?? "package-delivery");
  const pickup = String(formData.get("pickup_address") ?? "").trim();
  const dropoff = String(formData.get("dropoff_address") ?? "").trim();
  const noteInput = String(formData.get("note") ?? "").trim();
  const itemList = String(formData.get("item_list") ?? "");
  const storeId = String(formData.get("store_id") ?? "").trim();
  const pickupReference = String(formData.get("pickup_reference") ?? "").trim();
  const recipientName = String(formData.get("recipient_name") ?? "").trim();
  const recipientPhone = String(formData.get("recipient_phone") ?? "").trim();
  const declaredValue = Number(formData.get("declared_value") ?? 0);
  const categoryDetails = getCategoryDetails(category);
  const manualItems = itemList
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean);
  const pickupCoordinates = approximateCoordinates(pickup);
  const dropoffCoordinates = approximateCoordinates(dropoff);
  let store:
    | {
        id: string;
        name: string;
        pickup_address: string;
        latitude: number | string | null;
        longitude: number | string | null;
      }
    | null = null;
  const itemSubtotal = Number.isFinite(declaredValue) ? declaredValue : 0;

  if (storeId && isStorePickupCategory(category)) {
    const { data: storeData } = await supabase
      .from("stores")
      .select("id, name, pickup_address, latitude, longitude")
      .eq("id", storeId)
      .maybeSingle();

    store = storeData;
  }

  const normalizedPickup = store?.pickup_address ?? pickup;
  const normalizedPickupLat =
    store?.latitude === null || store?.latitude === undefined
      ? pickupCoordinates.lat
      : Number(store.latitude);
  const normalizedPickupLng =
    store?.longitude === null || store?.longitude === undefined
      ? pickupCoordinates.lng
      : Number(store.longitude);
  const estimate = estimateErrandPrice({
    category,
    pickupAddress: normalizedPickup,
    dropoffAddress: dropoff,
    itemCount: Math.max(manualItems.length, 1),
    pickupCoordinates: {
      lat: normalizedPickupLat,
      lng: normalizedPickupLng,
    },
    dropoffCoordinates,
  });
  const combinedNote = [
    pickupReference ? `${isStorePickupCategory(category) ? "Pickup reference" : "Handoff reference"}: ${pickupReference}` : null,
    recipientName ? `Recipient: ${recipientName}` : null,
    recipientPhone ? `Recipient phone: ${recipientPhone}` : null,
    noteInput ? `Instructions: ${noteInput}` : null,
  ]
    .filter(Boolean)
    .join("\n");
  const drivers = await getAvailableDrivers(supabase);
  const firstMatch = matchNearbyDrivers(normalizedPickup, drivers)[0] ?? null;

  const { data: errand, error } = await supabase
    .from("errands")
    .insert({
      customer_id: user.id,
      runner_id: firstMatch?.id ?? null,
      category,
      title: store ? `${categoryDetails.label} from ${store.name}` : categoryDetails.label,
      store_id: store?.id ?? null,
      store_name: store?.name ?? null,
      store_address: store?.pickup_address ?? null,
      pickup_address: normalizedPickup,
      dropoff_address: dropoff,
      note: combinedNote || null,
      item_subtotal: itemSubtotal,
      estimated_total: estimate.total,
      estimated_eta_minutes: firstMatch?.etaMinutes ?? estimate.etaMinutes,
      distance_miles: estimate.distanceMiles,
      pickup_lat: normalizedPickupLat,
      pickup_lng: normalizedPickupLng,
      dropoff_lat: dropoffCoordinates.lat,
      dropoff_lng: dropoffCoordinates.lng,
      status: "requested",
    })
    .select("id")
    .single();

  if (error || !errand) {
    redirect(`/customer?message=${encodeURIComponent(error?.message ?? "Unable to create errand.")}`);
  }

  const fallbackChecklist = isStorePickupCategory(category)
    ? [
        pickupReference ? `Verify pickup reference ${pickupReference}` : "Verify prepaid pickup details",
        "Collect all prepaid items from pickup counter",
        "Confirm handoff with recipient",
      ]
    : ["Confirm sender handoff", "Secure package for transport", "Confirm recipient handoff"];
  const checklistItems = manualItems.length > 0 ? manualItems : fallbackChecklist;

  if (checklistItems.length > 0) {
    await supabase.from("errand_items").insert(
      checklistItems.map((label, index) => ({
        errand_id: errand.id,
        label,
        sort_order: index,
        quantity: 1,
      })),
    );
  }

  await supabase.from("errand_events").insert({
    errand_id: errand.id,
    status: "requested",
    message: firstMatch
      ? `Customer submitted the ${isStorePickupCategory(category) ? "prepaid pickup" : "customer delivery"}${store ? ` from ${store.name}` : ""}. Offered to ${firstMatch.name}, ${firstMatch.distanceMiles} miles from pickup.`
      : `Customer submitted the ${isStorePickupCategory(category) ? "prepaid pickup" : "customer delivery"}${store ? ` from ${store.name}` : ""}. No nearby runner matched, so it is open to the queue.`,
    created_by: user.id,
  });

  revalidatePath("/customer");
  revalidatePath("/runner");
  redirect("/customer");
}

export async function acceptErrandAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const errandId = String(formData.get("errand_id"));

  const { error } = await supabase
    .from("errands")
    .update({
      runner_id: user.id,
      status: "assigned",
    })
    .eq("id", errandId)
    .eq("status", "requested")
    .or(`runner_id.is.null,runner_id.eq.${user.id}`);

  if (!error) {
    await supabase.from("errand_events").insert({
      errand_id: errandId,
      status: "assigned",
      message: "Runner accepted the request.",
      created_by: user.id,
    });
  }

  revalidatePath("/runner");
  revalidatePath("/customer");
}

export async function declineErrandAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const errandId = String(formData.get("errand_id"));
  const pickupAddress = String(formData.get("pickup_address"));

  await supabase.from("errand_events").insert({
    errand_id: errandId,
    status: "requested",
    message: "Runner declined the offer.",
    created_by: user.id,
  });

  const declinedRunnerIds = await getDeclinedRunnerIds(supabase, errandId);
  await assignNextRunner(supabase, errandId, pickupAddress, user.id, declinedRunnerIds);

  revalidatePath("/runner");
  revalidatePath("/customer");
}

export async function advanceErrandStatusAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const errandId = String(formData.get("errand_id"));
  const currentStatus = String(formData.get("current_status")) as keyof typeof errandStatusMeta;
  const nextStatus = errandStatusMeta[currentStatus]?.next;

  if (!nextStatus) {
    revalidatePath("/runner");
    return;
  }

  await supabase
    .from("errands")
    .update({
      status: nextStatus,
    })
    .eq("id", errandId)
    .eq("runner_id", user.id);

  await supabase.from("errand_events").insert({
    errand_id: errandId,
    status: nextStatus,
    message: `Runner moved the errand to ${errandStatusMeta[nextStatus].label.toLowerCase()}.`,
    created_by: user.id,
  });

  revalidatePath("/runner");
  revalidatePath("/customer");
}

export async function toggleErrandItemCompletionAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const itemId = Number(formData.get("item_id"));
  const errandId = String(formData.get("errand_id"));
  const completed = String(formData.get("completed")) === "true";
  const itemLabel = String(formData.get("item_label") ?? "Checklist item");
  const status = String(formData.get("status") ?? "assigned");

  if (!Number.isFinite(itemId)) {
    revalidatePath("/runner");
    return;
  }

  await supabase
    .from("errand_items")
    .update({
      completed,
    })
    .eq("id", itemId);

  await supabase.from("errand_events").insert({
    errand_id: errandId,
    status,
    message: `${itemLabel} marked ${completed ? "complete" : "incomplete"}.`,
    created_by: user.id,
  });

  revalidatePath("/runner");
  revalidatePath("/customer");
}
