"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getHomeUrlForRole, getLoginUrlForHost } from "@/lib/app-domains";
import { createClient } from "@/lib/supabase/server";

export async function saveProfileAction(formData: FormData) {
  const supabase = await createClient();
  const headerStore = await headers();
  const host = headerStore.get("host");
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(getLoginUrlForHost(host));
  }

  const role = String(formData.get("role") ?? "customer");
  const fullName = String(formData.get("full_name") ?? "");
  const phone = String(formData.get("phone") ?? "");
  const homeAddress = String(formData.get("home_address") ?? "");
  const vehicleType = String(formData.get("vehicle_type") ?? "");

  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: fullName,
    phone,
    role,
    home_address: homeAddress,
  });

  if (error) {
    redirect(`/setup?message=${encodeURIComponent(error.message)}`);
  }

  if (role === "runner") {
    await supabase.from("runner_profiles").upsert({
      profile_id: user.id,
      vehicle_type: vehicleType || "car",
      status: "online",
    });
  }

  revalidatePath("/setup");
  redirect(getHomeUrlForRole(host, role === "runner" ? "runner" : "customer"));
}

export async function updateRunnerStatusAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const status = String(formData.get("status") ?? "offline") === "online" ? "online" : "offline";
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name, home_address")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "runner") {
    redirect("/setup?message=Switch%20your%20account%20to%20runner%20mode%20before%20going%20online.");
  }

  const { error } = await supabase.from("runner_profiles").upsert(
    {
      profile_id: user.id,
      status,
      vehicle_type: "car",
    },
    {
      onConflict: "profile_id",
    },
  );

  if (error) {
    redirect(`/runner?message=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/runner");
  redirect(`/runner?message=${encodeURIComponent(status === "online" ? "You are now online." : "You are now offline.")}`);
}
